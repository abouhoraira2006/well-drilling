<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { alignBySnapBottom, loadGlbByManifestId } from "../services/equipmentModelLoader";
import { createBopStackOnly, createChokeManifoldMesh } from "../three/models/bopStack";
import { createRigMaterials, disposeObject3D } from "../three/models/shared";
import { useRender3DMode } from "../stores/renderModeStore";
import type { EquipmentModelController } from "../types/equipmentManifest";

const props = defineProps<{
  bopClosed: boolean;
  chokeOpen: boolean;
  chokeOpeningPct: number;
  kickActive: boolean;
  pressureRatio: number;
}>();

const { t } = useI18n();
const { render3DMode, setRender3DMode } = useRender3DMode();
const hostRef = ref<HTMLElement | null>(null);
const activeSource = ref<"glb" | "procedural">("procedural");

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let controls: OrbitControls | null = null;
let pmrem: THREE.PMREMGenerator | null = null;
let envRT: THREE.WebGLRenderTarget | null = null;
let resizeObs: ResizeObserver | null = null;
let activeGroup: THREE.Group | null = null;
let bopController: EquipmentModelController | null = null;
let chokeController: EquipmentModelController | null = null;
let loadToken = 0;
let animId: number | null = null;
let disposed = false;

function requestRender() {
  if (disposed || !renderer || !scene || !camera || animId !== null) return;
  animId = requestAnimationFrame(() => {
    animId = null;
    if (disposed || !renderer || !scene || !camera) return;
    const moved = controls?.update() ?? false;
    renderer.render(scene, camera);
    if (moved) requestRender();
  });
}

function clearModels() {
  bopController?.dispose();
  bopController = null;
  chokeController?.dispose();
  chokeController = null;
  if (activeGroup && scene) {
    scene.remove(activeGroup);
    if (activeSource.value === "procedural") disposeObject3D(activeGroup);
    activeGroup = null;
  }
}

function applyState() {
  const closed = props.bopClosed ? 1 : 0;
  const chokeFrac = props.chokeOpen ? Math.max(0, Math.min(1, props.chokeOpeningPct / 100)) : 0;
  const stress = Math.max(props.pressureRatio, props.kickActive ? 0.85 : 0.2);

  bopController?.setMechanicalState({
    bopLowerRamClosed: closed,
    bopUpperRamClosed: closed,
  });
  bopController?.applyStressRatio(stress);
  chokeController?.setMechanicalState({ chokeOpeningFrac: chokeFrac });
  chokeController?.applyStressRatio(props.chokeOpen ? stress * 0.9 : 0.15);
  requestRender();
}

async function rebuildModels() {
  if (!scene || disposed) return;
  const token = ++loadToken;
  clearModels();

  if (render3DMode.value === "glb") {
    const [bop, choke] = await Promise.all([
      loadGlbByManifestId("bop_stack"),
      loadGlbByManifestId("choke_manifold"),
    ]);
    if (disposed || token !== loadToken) {
      bop?.controller.dispose();
      choke?.controller.dispose();
      return;
    }
    if (bop && choke) {
      const root = new THREE.Group();
      const bBox = new THREE.Box3().setFromObject(bop.group).getSize(new THREE.Vector3());
      bop.group.scale.setScalar(2.4 / Math.max(bBox.y, 0.1));
      alignBySnapBottom(bop.group, new THREE.Vector3(-1.35, -1.2, 0));
      bopController = bop.controller;
      root.add(bop.group);

      const cBox = new THREE.Box3().setFromObject(choke.group).getSize(new THREE.Vector3());
      choke.group.scale.setScalar(1.3 / Math.max(cBox.y, 0.1));
      alignBySnapBottom(choke.group, new THREE.Vector3(1.55, -1.2, 0));
      chokeController = choke.controller;
      root.add(choke.group);

      activeSource.value = "glb";
      activeGroup = root;
      scene.add(root);
      applyState();
      return;
    }
  }

  const mats = createRigMaterials();
  const root = new THREE.Group();
  const bopMesh = createBopStackOnly(mats).group;
  bopMesh.scale.setScalar(0.8);
  bopMesh.position.set(-1.35, -1.2, 0);
  const chokeMesh = createChokeManifoldMesh(mats);
  chokeMesh.scale.setScalar(0.8);
  chokeMesh.position.set(1.55, -1.2, 0);
  root.add(bopMesh, chokeMesh);
  activeSource.value = "procedural";
  activeGroup = root;
  scene.add(root);
  applyState();
}

function handleWheel(e: WheelEvent) {
  e.stopPropagation();
}

onMounted(() => {
  const el = hostRef.value;
  if (!el) return;
  const w = el.clientWidth || 420;
  const h = el.clientHeight || 210;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1120);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 40);
  camera.position.set(0.4, 1.4, 5.4);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.domElement.style.touchAction = "none";
  el.appendChild(renderer.domElement);
  el.addEventListener("wheel", handleWheel, { passive: true, capture: true });

  pmrem = new THREE.PMREMGenerator(renderer);
  envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;

  scene.add(
    new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 1.0),
    Object.assign(new THREE.DirectionalLight(0xfffbeb, 1.8), {
      position: new THREE.Vector3(5, 8, 6),
    }),
    Object.assign(new THREE.DirectionalLight(0x38bdf8, 0.9), {
      position: new THREE.Vector3(-5, 3, -4),
    })
  );

  const grid = new THREE.GridHelper(10, 12, 0x334155, 0x1e293b);
  grid.position.y = -1.2;
  scene.add(grid);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0.1, 0, 0);
  controls.addEventListener("change", requestRender);

  resizeObs = new ResizeObserver(() => {
    if (!el || !camera || !renderer) return;
    const nw = el.clientWidth;
    const nh = el.clientHeight;
    if (nw > 0 && nh > 0) {
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      renderer.render(scene!, camera);
    }
  });
  resizeObs.observe(el);

  void rebuildModels();
});

watch(render3DMode, () => {
  void rebuildModels();
});

watch(
  () => [props.bopClosed, props.chokeOpen, props.chokeOpeningPct, props.kickActive, props.pressureRatio],
  () => applyState()
);

onBeforeUnmount(() => {
  disposed = true;
  loadToken++;
  if (animId !== null) cancelAnimationFrame(animId);
  resizeObs?.disconnect();
  hostRef.value?.removeEventListener("wheel", handleWheel, true);
  clearModels();
  controls?.dispose();
  envRT?.dispose();
  pmrem?.dispose();
  renderer?.dispose();
  if (renderer?.domElement.parentNode) {
    renderer.domElement.parentNode.removeChild(renderer.domElement);
  }
});
</script>

<template>
  <div class="wc-3d-wrap">
    <div class="wc-3d-bar">
      <span class="wc-3d-title">BOP &amp; Choke Manifold 3D</span>
      <div class="wc-3d-toggle" role="group">
        <button
          type="button"
          class="wc-btn"
          :class="{ active: render3DMode === 'glb' }"
          @click="setRender3DMode('glb')"
        >
          {{ t("equipmentLib.sourceGlb") }}
        </button>
        <button
          type="button"
          class="wc-btn"
          :class="{ active: render3DMode === 'procedural' }"
          @click="setRender3DMode('procedural')"
        >
          {{ t("equipmentLib.sourceProcedural") }}
        </button>
      </div>
    </div>
    <div ref="hostRef" class="wc-3d-canvas" />
  </div>
</template>

<style scoped>
.wc-3d-wrap {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  overflow: hidden;
  background: #0b1120;
  min-height: 240px;
}

.wc-3d-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
}

.wc-3d-title {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--text-primary);
}

.wc-3d-toggle {
  display: inline-flex;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.wc-btn {
  border: none;
  background: var(--bg-app);
  color: var(--text-secondary);
  font-size: 0.66rem;
  font-weight: 700;
  padding: 2px 8px;
  cursor: pointer;
}

.wc-btn.active {
  background: rgba(6, 182, 212, 0.16);
  color: var(--accent-cyan, #06b6d4);
}

.wc-3d-canvas {
  flex: 1 1 200px;
  min-height: 200px;
  width: 100%;
}
</style>
