import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Formation } from "../types/physics";
import { disposeObject3D } from "./models/shared";
import { createRigModels, type RigModelRefs } from "./RigModels";
import { RigGlbOverlay } from "./rigGlbIntegration";
import type { Render3DMode } from "../stores/renderModeStore";
import {
  createSubsurfaceWellbore,
  depthToWellboreY,
  WELLBORE_CUBE_H,
  type SubsurfaceWellboreRefs,
  type WellboreLabel2D,
} from "./SubsurfaceWellbore";

export type CameraPreset = "overview" | "rig_floor" | "bop" | "bit" | "returns";

export interface RigSceneStateInput {
  isRunning: boolean;
  rpm: number;
  spm: number;
  flowOutLpm: number;
  vaMinusVs: number;
  blockNormalizedY: number;
  slipsSet: boolean;
  roughneckExtended: boolean;
  standInTransitProgress: number;
  bopClosed: boolean;
  pitGainM3: number;
  lostCirculationActive: boolean;
  isBlowout: boolean;
  bitDepthM: number;
  holeDepthM: number;
  lastCasingShoeM: number;
  cementProgress: number;
  cementShoeM: number;
  isCasingOrCementing: boolean;
  flowRateLpm: number;
  kickActive: boolean;
  influxVolumeM3: number;
  saltCreepActive: boolean;
  formationName: string;
}

export class RigScene {
  private renderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private rigModels: RigModelRefs;
  private glbOverlay: RigGlbOverlay;
  private wellbore: SubsurfaceWellboreRefs;
  private container: HTMLElement;
  private resizeObs: ResizeObserver;
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();

  private targetCamPos: THREE.Vector3 | null = null;
  private targetLookAt: THREE.Vector3 | null = null;
  private animId: number | null = null;
  private lastTs = 0;
  private needsRender = true;
  private isTicking = false;
  private disposed = false;

  private getState: () => RigSceneStateInput;
  private onSelectEquipment: (id: string) => void;
  private onLabelsUpdate: (labels: WellboreLabel2D[]) => void;
  private onDepthChange: ((depthM: number) => void) | null = null;
  private lastReportedDepthM = -1;

  constructor(
    container: HTMLElement,
    formations: Formation[],
    getState: () => RigSceneStateInput,
    onSelectEquipment: (id: string) => void,
    onLabelsUpdate: (labels: WellboreLabel2D[]) => void
  ) {
    this.container = container;
    this.getState = getState;
    this.onSelectEquipment = onSelectEquipment;
    this.onLabelsUpdate = onLabelsUpdate;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 500;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    // Procedural Studio Environment Map for crisp metallic reflections
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1120);
    this.scene.environment = this.envRT.texture;
    this.scene.fog = new THREE.FogExp2(0x0b1120, 0.01);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 160);
    this.camera.position.set(24, 9.5, 28);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0, -3.0, 0);
    this.controls.maxDistance = 62;
    this.controls.minDistance = 4;

    // Balanced 3-Point Studio Lighting (prevents silver drill-collar glare)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(18, 28, 20);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.92);
    rimLight.position.set(-20, 14, -18);
    this.scene.add(rimLight);

    const rigFloorLight = new THREE.PointLight(0xfef3c7, 1.4, 14);
    rigFloorLight.position.set(0, 7.2, 1.5);
    this.scene.add(rigFloorLight);

    const cellarLight = new THREE.PointLight(0xe2e8f0, 1.15, 9);
    cellarLight.position.set(0, 2.2, 2.5);
    this.scene.add(cellarLight);

    this.rigModels = createRigModels();
    this.scene.add(this.rigModels.root);

    this.glbOverlay = new RigGlbOverlay(() => {
      const usingGlb = this.glbOverlay.hasActiveGlb();
      this.rigModels.setProceduralSurfaceVisible({
        bop: !usingGlb,
        mudPump: !usingGlb,
        shaker: !usingGlb,
        mudPits: !usingGlb,
      });
      this.requestRender();
    });
    this.scene.add(this.glbOverlay.group);

    this.wellbore = createSubsurfaceWellbore(formations);
    this.scene.add(this.wellbore.root);

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);
    window.addEventListener("resize", this.handleResize);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.controls.addEventListener("change", this.requestRender);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.handlePointerUp);

    this.requestRender();
  }

  private isHidden(): boolean {
    return (
      this.disposed ||
      document.hidden ||
      this.container.clientWidth === 0 ||
      this.container.clientHeight === 0
    );
  }

  public requestRender = () => {
    if (this.disposed) return;
    if (!this.isTicking) {
      this.needsRender = true;
    }
    if (this.animId === null && !this.isHidden()) {
      this.animId = requestAnimationFrame(this.tick);
    }
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      if (this.animId !== null) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      this.lastTs = 0;
    } else {
      this.requestRender();
    }
  };

  public setCameraPreset(preset: CameraPreset) {
    const st = this.getState();
    const bitY = depthToWellboreY(st.bitDepthM);

    switch (preset) {
      case "overview":
        this.targetCamPos = new THREE.Vector3(24, 9.5, 28);
        this.targetLookAt = new THREE.Vector3(0, -3.0, 0);
        break;
      case "rig_floor":
        this.targetCamPos = new THREE.Vector3(6.8, 7.8, 7.6);
        this.targetLookAt = new THREE.Vector3(0, 5.0, 0);
        break;
      case "bop":
        this.targetCamPos = new THREE.Vector3(4.2, 2.3, 4.8);
        this.targetLookAt = new THREE.Vector3(0, 1.6, 0);
        break;
      case "bit": {
        const camY = Math.min(-0.85, bitY + 0.15);
        this.targetCamPos = new THREE.Vector3(2.6, camY, 2.9);
        this.targetLookAt = new THREE.Vector3(0, bitY - 0.1, 0);
        break;
      }
      case "returns":
        this.targetCamPos = new THREE.Vector3(-11.5, 5.4, 9.5);
        this.targetLookAt = new THREE.Vector3(-6.4, 1.4, 0.8);
        break;
    }
    this.requestRender();
  }

  public setRenderMode(mode: Render3DMode): void {
    this.glbOverlay.setMode(mode);
    this.wellbore.setRenderMode(mode, () => this.requestRender());
    if (mode === "procedural") {
      this.rigModels.setProceduralSurfaceVisible({
        bop: true,
        mudPump: true,
        shaker: true,
        mudPits: true,
      });
    }
    this.requestRender();
  }

  public setBitType(type: "pdc" | "tricone"): void {
    this.wellbore.setBitType(type, () => this.requestRender());
    this.requestRender();
  }

  public isZoomedIn(): boolean {
    return this.camera.position.distanceTo(this.controls.target) < 21;
  }

  public setOnDepthChange(cb: ((depthM: number) => void) | null): void {
    this.onDepthChange = cb;
  }

  public getCurrentFocusDepth(): number {
    const raw = (-this.controls.target.y / WELLBORE_CUBE_H) * 3500;
    return Math.round(Math.min(3500, Math.max(0, raw)));
  }

  private notifyDepthChange(): void {
    if (!this.onDepthChange) return;
    const d = this.getCurrentFocusDepth();
    if (d !== this.lastReportedDepthM) {
      this.lastReportedDepthM = d;
      this.onDepthChange(d);
    }
  }

  public focusDepth(depthM: number, immediate = false): void {
    const clamped = Math.min(3500, Math.max(0, depthM));
    const targetY = depthToWellboreY(clamped);
    const offset = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    if (offset.length() > 14) {
      offset.setLength(10.5);
    }
    const toTarget = new THREE.Vector3(0, targetY, 0);
    const toPos = new THREE.Vector3(offset.x, targetY + offset.y, offset.z);

    if (immediate) {
      this.targetCamPos = null;
      this.targetLookAt = null;
      this.controls.target.copy(toTarget);
      this.camera.position.copy(toPos);
      this.controls.update();
      this.notifyDepthChange();
      this.requestRender();
      return;
    }

    this.targetCamPos = toPos;
    this.targetLookAt = toTarget;
    this.requestRender();
  }

  public zoom(factor: number) {
    const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    dir.multiplyScalar(factor);
    if (dir.length() >= 4 && dir.length() <= 62) {
      this.camera.position.copy(this.controls.target).add(dir);
      this.requestRender();
    }
  }

  public toggleAutoRotate(): boolean {
    this.controls.autoRotate = !this.controls.autoRotate;
    this.controls.autoRotateSpeed = 1.2;
    this.requestRender();
    return this.controls.autoRotate;
  }

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(w, h);
      this.renderer.render(this.scene, this.camera);
      this.requestRender();
    } else if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
      this.lastTs = 0;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.targetCamPos = null;
    this.targetLookAt = null;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 5) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    for (const hit of hits) {
      const id = hit.object.userData?.equipmentId;
      if (id) {
        this.onSelectEquipment(id);
        break;
      }
    }
  };

  private tick = (ts: number) => {
    if (this.isHidden()) {
      this.animId = null;
      this.lastTs = 0;
      return;
    }

    this.isTicking = true;
    this.needsRender = false;
    if (!this.lastTs) this.lastTs = ts;
    const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    if (this.targetCamPos && this.targetLookAt) {
      this.camera.position.lerp(this.targetCamPos, Math.min(1, rawDt * 4.5));
      this.controls.target.lerp(this.targetLookAt, Math.min(1, rawDt * 4.5));
      if (this.camera.position.distanceTo(this.targetCamPos) < 0.08) {
        this.targetCamPos = null;
        this.targetLookAt = null;
      }
    }

    const st = this.getState();
    const dt = st.isRunning ? rawDt : 0; // Global Pause Freeze

    this.rigModels.update({
      dt,
      rpm: st.isCasingOrCementing ? 0 : st.rpm,
      spm: st.spm,
      flowOutLpm: st.flowOutLpm,
      blockNormalizedY: st.blockNormalizedY,
      slipsSet: st.slipsSet,
      roughneckExtended: st.roughneckExtended,
      standInTransitProgress: st.standInTransitProgress,
      bopClosed: st.bopClosed,
      pitGainM3: st.pitGainM3,
      lostCirculationActive: st.lostCirculationActive,
      isBlowout: st.isBlowout,
    });

    this.glbOverlay.update({
      dt,
      rpm: st.isCasingOrCementing ? 0 : st.rpm,
      spm: st.spm,
      flowOutLpm: st.flowOutLpm,
      bopClosed: st.bopClosed,
      pitGainM3: st.pitGainM3,
      lostCirculationActive: st.lostCirculationActive,
      kickActive: st.kickActive,
      isBlowout: st.isBlowout,
    });

    this.wellbore.update({
      dt,
      bitDepthM: st.bitDepthM,
      holeDepthM: st.holeDepthM,
      lastCasingShoeM: st.lastCasingShoeM,
      cementProgress: st.cementProgress,
      cementShoeM: st.cementShoeM,
      isCasingOrCementing: st.isCasingOrCementing,
      rpm: st.rpm,
      spm: st.spm,
      flowRateLpm: st.flowRateLpm,
      vaMinusVs: st.vaMinusVs,
      kickActive: st.kickActive,
      influxVolumeM3: st.influxVolumeM3,
      saltCreepActive: st.saltCreepActive,
    });

    const controlsMoved = this.controls.update();
    if (controlsMoved || this.targetCamPos !== null) {
      this.notifyDepthChange();
    }
    this.renderer.render(this.scene, this.camera);

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.onLabelsUpdate(
        this.wellbore.getLabels2D(this.camera, w, h, st.formationName, st.bitDepthM)
      );
    }

    this.isTicking = false;
    const shouldContinue =
      !this.isHidden() &&
      (st.isRunning ||
        this.targetCamPos !== null ||
        this.controls.autoRotate ||
        controlsMoved ||
        this.needsRender);

    if (shouldContinue) {
      this.animId = requestAnimationFrame(this.tick);
    } else {
      this.animId = null;
      this.lastTs = 0;
    }
  };

  public dispose() {
    this.disposed = true;
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.animId = null;
    this.resizeObs.disconnect();
    window.removeEventListener("resize", this.handleResize);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.controls.removeEventListener("change", this.requestRender);
    this.renderer.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.removeEventListener("pointerup", this.handlePointerUp);
    this.controls.dispose();
    this.glbOverlay.dispose();
    this.wellbore.dispose();
    disposeObject3D(this.scene);
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
