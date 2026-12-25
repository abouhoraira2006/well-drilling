import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createPdcBitMesh, type PdcBitAssembly } from "./models/drillBit";
import { createHydraulicJetPlumes, type HydraulicJetPlumes } from "./bitJetPlumes";
import { disposeObject3D } from "./models/shared";
import { alignBySnapBottom, loadGlbByManifestId } from "../services/equipmentModelLoader";
import type { EquipmentModelController } from "../types/equipmentManifest";
import type { Render3DMode } from "../stores/renderModeStore";

export class BitCamScene {
  private renderer: THREE.WebGLRenderer;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pdcBit: PdcBitAssembly;
  private glbJets: HydraulicJetPlumes;
  private glbBitGroup: THREE.Group | null = null;
  private glbBitController: EquipmentModelController | null = null;
  private renderMode: Render3DMode = "glb";
  private bitType: "pdc" | "tricone" = "pdc";
  private loadToken = 0;
  private rockBase: THREE.Mesh;
  private cuttings: THREE.Mesh[] = [];
  private mudDrops: THREE.Mesh[] = [];
  private mudRing: THREE.Mesh;
  private animId: number | null = null;
  private lastTs = 0;
  private phase = 0;
  private needsRender = true;
  private disposed = false;
  private container: HTMLElement;
  private resizeObs: ResizeObserver;
  private getState: () => {
    isRunning: boolean;
    isCasingOrCementing: boolean;
    rpm: number;
    spm: number;
    wobTons: number;
    formationColor: string;
  };

  constructor(
    container: HTMLElement,
    getState: () => {
      isRunning: boolean;
      isCasingOrCementing: boolean;
      rpm: number;
      spm: number;
      wobTons: number;
      formationColor: string;
    }
  ) {
    this.container = container;
    this.getState = getState;
    const w = container.clientWidth || 184;
    const h = container.clientHeight || 132;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070c17);

    // Crisp 3/4 lower-side close-up focused on active bit face & cutters/cones
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 30);
    this.camera.position.set(1.55, 0.25, 1.9);
    this.camera.lookAt(0, -0.34, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
    const dir = new THREE.DirectionalLight(0xfffbeb, 1.35);
    dir.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-3, 1.5, -3);
    this.scene.add(hemi, dir, rim);

    // Textured Rock Formation Face
    this.rockBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 0.75, 24),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.92, metalness: 0.05 })
    );
    this.rockBase.position.set(0, -1.16, 0);
    this.scene.add(this.rockBase);

    // Shared Procedural 3-Cone Bit (shown only in Code 3D mode / fallback)
    this.pdcBit = createPdcBitMesh(1.0);
    this.scene.add(this.pdcBit.group);

    // Soft translucent animated hydraulic jet plumes for GLB bits
    this.glbJets = createHydraulicJetPlumes(6, 0.28, 0.68, 0.11);
    this.glbJets.group.position.set(0, -0.58, 0);
    this.glbJets.group.visible = false;
    this.scene.add(this.glbJets.group);

    // Swirling drilling mud ring at bottomhole
    this.mudRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 1.25, 28),
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
      })
    );
    this.mudRing.rotation.x = -Math.PI / 2;
    this.mudRing.position.set(0, -0.76, 0);
    this.scene.add(this.mudRing);

    // Drilling mud fluid droplets rising in annulus when SPM > 1
    const mudGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const mudMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.78,
    });
    for (let i = 0; i < 18; i++) {
      const d = new THREE.Mesh(mudGeo, mudMat);
      this.scene.add(d);
      this.mudDrops.push(d);
    }

    // Rock Cuttings flying off bottom rock face & carried up by mud
    const cutGeo = new THREE.DodecahedronGeometry(0.058, 0);
    const cutMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(cutGeo, cutMat);
      this.scene.add(m);
      this.cuttings.push(m);
    }

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.requestRender();
  }

  public setRenderMode(mode: Render3DMode): void {
    this.renderMode = mode;
    void this.refreshBitModel();
  }

  public setBitType(type: "pdc" | "tricone"): void {
    if (this.bitType === type) return;
    this.bitType = type;
    void this.refreshBitModel();
  }

  private clearGlbBit(): void {
    this.glbBitController?.dispose();
    this.glbBitController = null;
    if (this.glbBitGroup) {
      this.scene.remove(this.glbBitGroup);
      this.glbBitGroup = null;
    }
  }

  private async refreshBitModel(): Promise<void> {
    const token = ++this.loadToken;
    this.clearGlbBit();

    if (this.renderMode !== "glb") {
      this.pdcBit.group.visible = true;
      this.requestRender();
      return;
    }

    const manifestId = this.bitType === "tricone" ? "drill_bit_tricone" : "drill_bit_pdc";
    const loaded = await loadGlbByManifestId(manifestId);
    if (this.disposed || token !== this.loadToken) {
      loaded?.controller.dispose();
      return;
    }
    if (!loaded) {
      this.pdcBit.group.visible = true;
      this.requestRender();
      return;
    }

    const g = loaded.group;
    g.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const scale = 1.45 / Math.max(size.y, 0.05);
    g.scale.setScalar(scale);
    alignBySnapBottom(g, new THREE.Vector3(0, -0.78, 0));
    const finalBox = new THREE.Box3().setFromObject(g);
    this.glbJets.group.position.set(0, finalBox.min.y + 0.05, 0);
    this.scene.add(g);
    this.glbBitGroup = g;
    this.glbBitController = loaded.controller;
    this.pdcBit.group.visible = false;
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
    this.needsRender = true;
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

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(w, h);
      this.renderer.render(this.scene, this.camera);
    } else if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
      this.lastTs = 0;
    }
  };

  private tick = (ts: number) => {
    if (this.isHidden()) {
      this.animId = null;
      this.lastTs = 0;
      return;
    }

    this.needsRender = false;
    if (!this.lastTs) this.lastTs = ts;
    const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    const st = this.getState();
    const dt = st.isRunning && !st.isCasingOrCementing ? rawDt : 0; // Freeze & hide bit during Casing/Cementing
    this.phase += dt;

    const usingGlb = this.renderMode === "glb" && this.glbBitGroup !== null;
    this.pdcBit.group.visible = !st.isCasingOrCementing && !usingGlb;
    if (this.glbBitGroup) {
      this.glbBitGroup.visible = !st.isCasingOrCementing && usingGlb;
    }
    if (dt > 0 && st.rpm > 0) {
      const spinDelta = (st.rpm / 60) * Math.PI * 2 * dt;
      this.pdcBit.group.rotation.y += spinDelta;
      if (this.glbBitController && usingGlb) {
        this.glbBitController.setMechanicalState({
          bitSpinRad: this.phase * (st.rpm / 60) * Math.PI * 2,
          triconeSpinRad: this.phase * (st.rpm / 30) * Math.PI * 2,
        });
      }
      this.rockBase.rotation.y -= 0.25 * dt;
    }

    const activeSpm = dt > 0 ? st.spm : 0;
    this.pdcBit.updateJets(usingGlb ? 0 : activeSpm, this.phase);
    this.glbJets.update(usingGlb ? activeSpm : 0, this.phase);

    const pumping = dt > 0 && st.spm > 1;
    this.mudRing.visible = pumping;
    if (pumping) {
      const pulse = 0.92 + Math.sin(this.phase * 14) * 0.1;
      this.mudRing.scale.setScalar(pulse);
    }
    this.mudDrops.forEach((d, idx) => {
      d.visible = pumping;
      if (pumping) {
        const p = ((idx / this.mudDrops.length) + this.phase * 1.15) % 1;
        const ang = idx * 1.3 + this.phase * 3.4;
        const rad = 0.55 + p * 0.65;
        d.position.set(Math.cos(ang) * rad, -0.7 + p * 1.85, Math.sin(ang) * rad);
      }
    });

    const grinding = dt > 0 && st.wobTons > 0.2 && st.rpm > 2;
    this.cuttings.forEach((c, idx) => {
      c.visible = grinding;
      if (grinding) {
        const p = ((idx / this.cuttings.length) + this.phase * 0.95) % 1;
        const ang = idx * 1.7 + this.phase * 2.6;
        const rad = 0.45 + p * 0.82;
        c.position.set(Math.cos(ang) * rad, -0.75 + p * 1.65, Math.sin(ang) * rad);
        c.rotation.x += 0.08;
        c.rotation.y += 0.06;
      }
    });

    (this.rockBase.material as THREE.MeshStandardMaterial).color.set(st.formationColor);
    this.renderer.render(this.scene, this.camera);

    const activeMotion = st.isRunning && !st.isCasingOrCementing;
    if (!this.isHidden() && (activeMotion || this.needsRender)) {
      this.animId = requestAnimationFrame(this.tick);
    } else {
      this.animId = null;
      this.lastTs = 0;
    }
  };

  public dispose() {
    this.disposed = true;
    this.loadToken++;
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.animId = null;
    this.clearGlbBit();
    this.glbJets.dispose();
    this.resizeObs.disconnect();
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    disposeObject3D(this.scene);
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
