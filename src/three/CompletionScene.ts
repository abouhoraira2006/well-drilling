/**
 * CompletionScene.ts — 3D Well Completion Assembly Viewport (Pass 3)
 * -------------------------------------------------------------------
 * Lightweight Low-Poly 3D completion assembly along a shared +Y wellbore axis
 * with half-cutaway Hassi Messaoud geological strata, telescoping cemented
 * casings, continuous auto-spanning production tubing, and independent
 * visibility toggles for Formations and Casings.
 *
 * Performance & hygiene contract:
 * - Purpose-built Low-Poly procedural meshes (12-16 radial segments) using
 *   pooled scene materials (~2k-3.5k triangles total, 60 FPS).
 * - On-demand requestAnimationFrame rendering only while animating (camera
 *   transition, OrbitControls damping, or phase === "producing" flow cues).
 * - Zero idle loop when static; suspended when document.hidden or zero-sized.
 * - Synchronous renderer.render() inside ResizeObserver to prevent flicker.
 * - Explicit dispose() releases listeners, controls, renderer, PMREM/env, pooled
 *   materials, and scene-owned geometries via disposeObject3D().
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { CompletionState, CompletionStringItem } from "../types/completion";
import { disposeObject3D } from "./models/shared";

export type CompletionCameraPreset = "full_string" | "surface_tree" | "packer_zone" | "reset";

interface CameraTransition {
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  startedAt: number;
  durationMs: number;
}

interface PooledMaterials {
  steelLight: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  machined: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  elastomer: THREE.MeshLambertMaterial;
  elastomerSet: THREE.MeshStandardMaterial;
  safetyRed: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  infoCyan: THREE.MeshStandardMaterial;
  goldAccent: THREE.MeshStandardMaterial;
  boreDark: THREE.MeshLambertMaterial;
  cement: THREE.MeshLambertMaterial;
  casingSteel: THREE.MeshStandardMaterial;
  strataUpper: THREE.MeshLambertMaterial;
  strataTrias: THREE.MeshLambertMaterial;
  strataOrdovician: THREE.MeshLambertMaterial;
  strataReservoir: THREE.MeshLambertMaterial;
  openHoleWall: THREE.MeshLambertMaterial;
  perfTunnel: THREE.MeshStandardMaterial;
  flowOil: THREE.MeshBasicMaterial;
  flowGas: THREE.MeshBasicMaterial;
}

const Y_SURFACE = 0.0;
const Y_TD = -5.2;
const RADIAL_SEG = 14;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createPooledMaterials(): PooledMaterials {
  return {
    steelLight: new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.75, roughness: 0.28 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x526070, metalness: 0.78, roughness: 0.34 }),
    machined: new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.85, roughness: 0.2 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc87941, metalness: 0.72, roughness: 0.32 }),
    elastomer: new THREE.MeshLambertMaterial({ color: 0x27272a }),
    elastomerSet: new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x14532d,
      emissiveIntensity: 0.35,
      metalness: 0.15,
      roughness: 0.75,
    }),
    safetyRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.35 }),
    safetyYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.35, roughness: 0.3 }),
    infoCyan: new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.45, roughness: 0.35 }),
    goldAccent: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.32 }),
    boreDark: new THREE.MeshLambertMaterial({ color: 0x0f172a }),
    cement: new THREE.MeshLambertMaterial({
      color: 0x7a828e,
      side: THREE.DoubleSide,
    }),
    casingSteel: new THREE.MeshStandardMaterial({
      color: 0x7c8a99,
      metalness: 0.74,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
    strataUpper: new THREE.MeshLambertMaterial({
      color: 0x6b5842,
      side: THREE.DoubleSide,
    }),
    strataTrias: new THREE.MeshLambertMaterial({
      color: 0x3b4956,
      side: THREE.DoubleSide,
    }),
    strataOrdovician: new THREE.MeshLambertMaterial({
      color: 0x36322f,
      side: THREE.DoubleSide,
    }),
    strataReservoir: new THREE.MeshLambertMaterial({
      color: 0xb45309,
      emissive: 0x451a03,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    }),
    openHoleWall: new THREE.MeshLambertMaterial({
      color: 0x78553a,
      side: THREE.DoubleSide,
    }),
    perfTunnel: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.45,
      metalness: 0.2,
      roughness: 0.5,
    }),
    flowOil: new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 }),
    flowGas: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 }),
  };
}

export class CompletionScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObs: ResizeObserver;

  private mats: PooledMaterials;
  private sharedMaterialSet: Set<THREE.Material>;

  private formationsGroup = new THREE.Group();
  private perfGroup = new THREE.Group();
  private casingsGroup = new THREE.Group();
  private assemblyRoot = new THREE.Group();
  private flowRoot = new THREE.Group();
  private flowParticles: { mesh: THREE.Mesh; speed: number; offset: number }[] = [];
  private flowIsGasLift: boolean | null = null;
  private treeWingValveMeshes: THREE.Mesh[] = [];
  private scssvCollarMeshes: THREE.Mesh[] = [];
  private packerSealMeshes: THREE.Mesh[] = [];

  private animId: number | null = null;
  private isTicking = false;
  private needsRender = false;
  private interacting = false;
  private disposed = false;
  private lastW = 0;
  private lastH = 0;
  private transition: CameraTransition | null = null;
  private prevCamPos = new THREE.Vector3();
  private prevTarget = new THREE.Vector3();

  private formationsVisible = true;
  private casingsVisible = true;
  private currentState: CompletionState | null = null;
  private flowRangeTop = 0.05;
  private flowRangeBottom = -4.5;
  private onDepthChange: ((depthM: number) => void) | null = null;
  private lastReportedDepthM = -1;

  constructor(private container: HTMLElement) {
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 480;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111315);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 200);
    this.camera.position.set(4.2, 1.0, 5.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    this.mats = createPooledMaterials();
    this.sharedMaterialSet = new Set<THREE.Material>(Object.values(this.mats));

    const hemi = new THREE.HemisphereLight(0xe8eef5, 0x1a1d21, 0.85);
    const key = new THREE.DirectionalLight(0xfff6e8, 1.65);
    key.position.set(6, 8, 7);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rim.position.set(-6, 2, -5);
    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(0, -6, 4);
    this.scene.add(hemi, key, rim, fill);

    const grid = new THREE.GridHelper(12, 16, 0x34383d, 0x202327);
    grid.position.y = -6.0;
    this.scene.add(grid);

    this.scene.add(this.formationsGroup);
    this.scene.add(this.casingsGroup);
    this.scene.add(this.assemblyRoot);
    this.scene.add(this.flowRoot);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 28;
    this.controls.target.set(0, -1.8, 0);
    this.controls.update();

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);

    this.controls.addEventListener("start", this.handleControlsStart);
    this.controls.addEventListener("change", this.requestRender);
    this.controls.addEventListener("end", this.handleControlsEnd);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    this.requestRender();
  }

  private get isProducing(): boolean {
    return this.currentState?.phase === "producing";
  }

  private isSuspended(): boolean {
    return (
      this.disposed ||
      document.hidden ||
      this.container.clientWidth <= 0 ||
      this.container.clientHeight <= 0
    );
  }

  private scheduleNextFrame(): void {
    if (this.animId !== null || this.isSuspended()) return;
    this.animId = requestAnimationFrame(this.tick);
  }

  public requestRender = (): void => {
    if (this.disposed) return;
    this.needsRender = true;
    if (!this.isTicking && this.animId === null && !this.isSuspended()) {
      this.scheduleNextFrame();
    }
  };

  private handleControlsStart = (): void => {
    this.interacting = true;
    this.requestRender();
  };

  private handleControlsEnd = (): void => {
    this.interacting = false;
    this.requestRender();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.stopLoop();
    } else {
      this.requestRender();
    }
  };

  private stopLoop(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) {
      this.stopLoop();
      return;
    }
    if (w !== this.lastW || h !== this.lastH) {
      this.lastW = w;
      this.lastH = h;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.setSize(w, h, false);
    }
    this.renderer.render(this.scene, this.camera);
    this.requestRender();
  };

  private tick = (): void => {
    this.animId = null;
    if (this.isSuspended()) return;

    let cameraMoved = false;
    let transitionActive = false;
    let isProducingFlowActive = false;

    this.isTicking = true;
    try {
      this.prevCamPos.copy(this.camera.position);
      this.prevTarget.copy(this.controls.target);

      if (this.transition) {
        const t = clamp(
          (performance.now() - this.transition.startedAt) / this.transition.durationMs,
          0,
          1
        );
        const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this.camera.position.lerpVectors(this.transition.fromPos, this.transition.toPos, k);
        this.controls.target.lerpVectors(this.transition.fromTarget, this.transition.toTarget, k);
        this.controls.update();
        if (t >= 1) this.transition = null;
      } else {
        this.controls.update();
      }

      isProducingFlowActive = this.isProducing;
      if (isProducingFlowActive) {
        this.animateFlow();
      }

      const camDeltaSq =
        this.camera.position.distanceToSquared(this.prevCamPos) +
        this.controls.target.distanceToSquared(this.prevTarget);
      cameraMoved = camDeltaSq >= 1e-8;
      transitionActive = this.transition !== null;

      if (
        this.needsRender ||
        this.interacting ||
        cameraMoved ||
        transitionActive ||
        isProducingFlowActive
      ) {
        this.renderer.render(this.scene, this.camera);
        this.needsRender = false;
      }
      if (cameraMoved || transitionActive) {
        this.notifyDepthChange();
      }
    } finally {
      this.isTicking = false;
    }

    if (
      this.interacting ||
      cameraMoved ||
      transitionActive ||
      isProducingFlowActive ||
      this.needsRender
    ) {
      this.scheduleNextFrame();
    }
  };

  private animateFlow(): void {
    const t = performance.now() * 0.0014;
    const span = Math.max(0.5, this.flowRangeTop - this.flowRangeBottom);
    for (let i = 0; i < this.flowParticles.length; i++) {
      const p = this.flowParticles[i];
      const frac = ((t * p.speed + p.offset) % 1 + 1) % 1;
      p.mesh.position.y = this.flowRangeBottom + frac * span;
    }
  }

  public setTheme(theme: "dark" | "light"): void {
    const dark = theme === "dark";
    this.scene.background = new THREE.Color(dark ? 0x111315 : 0xdfe5eb);
    const grid = this.scene.children.find((c) => c instanceof THREE.GridHelper) as
      | THREE.GridHelper
      | undefined;
    if (grid) {
      this.scene.remove(grid);
      grid.geometry.dispose();
      (grid.material as THREE.Material).dispose();
      const ng = new THREE.GridHelper(
        12,
        16,
        dark ? 0x34383d : 0x98a4b2,
        dark ? 0x202327 : 0xc3ccd6
      );
      ng.position.y = -6.0;
      this.scene.add(ng);
    }
    this.renderer.toneMappingExposure = dark ? 1.2 : 1.35;
    this.requestRender();
  }

  public setFormationsVisible(visible: boolean): void {
    this.formationsVisible = visible;
    this.formationsGroup.visible = visible;
    this.requestRender();
  }

  public setCasingsVisible(visible: boolean): void {
    this.casingsVisible = visible;
    this.casingsGroup.visible = visible;
    this.requestRender();
  }

  private clearGroup(group: THREE.Group): void {
    for (let i = group.children.length - 1; i >= 0; i--) {
      const child = group.children[i];
      group.remove(child);
      disposeObject3D(child, this.sharedMaterialSet);
    }
  }

  public rebuild(state: CompletionState | null): void {
    const isFirstBuild = this.currentState === null && state !== null;
    this.currentState = state;
    this.clearGroup(this.formationsGroup);
    this.clearGroup(this.casingsGroup);
    this.clearGroup(this.assemblyRoot);
    this.clearGroup(this.flowRoot);
    this.flowParticles = [];
    this.flowIsGasLift = null;
    this.treeWingValveMeshes = [];
    this.scssvCollarMeshes = [];
    this.packerSealMeshes = [];
    this.perfGroup = new THREE.Group();

    if (!state) {
      this.requestRender();
      return;
    }

    this.buildFormations(state);
    this.buildCasings(state);
    this.buildAssembly(state);
    this.buildFlowCues(state);

    this.formationsGroup.visible = this.formationsVisible;
    this.casingsGroup.visible = this.casingsVisible;

    if (isFirstBuild) {
      this.frameToPreset("full_string", false);
    } else {
      this.requestRender();
    }
  }

  public updateOperationalState(state: CompletionState | null): void {
    this.currentState = state;
    if (!state) {
      this.flowRoot.visible = false;
      this.requestRender();
      return;
    }

    const wingMat = state.tree_wing_open ? this.mats.elastomerSet : this.mats.steelDark;
    for (const mesh of this.treeWingValveMeshes) {
      mesh.material = wingMat;
    }

    const scssvMat = state.scssv_open ? this.mats.elastomerSet : this.mats.safetyRed;
    for (const mesh of this.scssvCollarMeshes) {
      mesh.material = scssvMat;
    }

    const sealMat = state.packer_set ? this.mats.elastomerSet : this.mats.elastomer;
    for (const mesh of this.packerSealMeshes) {
      mesh.material = sealMat;
    }

    this.perfGroup.visible =
      state.perforated || state.phase === "perforated" || state.phase === "producing";

    const producing = state.phase === "producing";
    const isGasLift = state.gas_lift_rate_setpoint_m3_d > 0;
    if (producing) {
      if (this.flowParticles.length === 0 || this.flowIsGasLift !== isGasLift) {
        this.clearGroup(this.flowRoot);
        this.flowParticles = [];
        this.buildFlowCues(state);
      }
      this.flowRoot.visible = true;
    } else {
      this.flowRoot.visible = false;
    }

    this.requestRender();
  }

  private depthToY(depthM: number, targetDepthM: number): number {
    const d = clamp(depthM, 0, Math.max(1, targetDepthM));
    const t = d / Math.max(1, targetDepthM);
    return Y_SURFACE + t * (Y_TD - Y_SURFACE);
  }

  private yToDepth(y: number, targetDepthM: number): number {
    const frac = clamp((y - Y_SURFACE) / (Y_TD - Y_SURFACE), 0, 1);
    return Math.round(frac * Math.max(1, targetDepthM));
  }

  public setOnDepthChange(cb: ((depthM: number) => void) | null): void {
    this.onDepthChange = cb;
  }

  public getCurrentFocusDepth(): number {
    const td = Math.max(200, this.currentState?.well_profile.target_depth_m ?? 3500);
    return this.yToDepth(this.controls.target.y, td);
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
    const td = Math.max(200, this.currentState?.well_profile.target_depth_m ?? 3500);
    const targetY = this.depthToY(depthM, td);
    const offset = new THREE.Vector3().subVectors(this.camera.position, this.controls.target);
    // Keep current viewing angle; gently tighten distance if zoomed way out for overview
    if (offset.length() > 4.2) {
      offset.setLength(3.2);
    }
    const toTarget = new THREE.Vector3(0, targetY, 0);
    const toPos = new THREE.Vector3(offset.x, targetY + offset.y, offset.z);

    if (immediate) {
      this.transition = null;
      this.controls.target.copy(toTarget);
      this.camera.position.copy(toPos);
      this.controls.update();
      this.notifyDepthChange();
      this.requestRender();
      return;
    }

    this.transition = {
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      startedAt: performance.now(),
      durationMs: 320,
    };
    this.requestRender();
  }

  private tubingRadiusFromState(state: CompletionState): number {
    switch (state.selected_tubing_size) {
      case '2-3/8"':
        return 0.036;
      case '2-7/8"':
        return 0.044;
      case '4-1/2"':
        return 0.064;
      case '3-1/2"':
      default:
        return 0.052;
    }
  }

  // ---------------------------------------------------------------------------
  // 1) Half-Cutaway Geological Strata & Reservoir Layer
  // ---------------------------------------------------------------------------
  private buildFormations(state: CompletionState): void {
    const td = Math.max(200, state.well_profile.target_depth_m);
    const layers: { topFrac: number; botFrac: number; mat: THREE.Material; rOuter: number }[] = [
      { topFrac: 0.0, botFrac: 0.25, mat: this.mats.strataUpper, rOuter: 1.35 },
      { topFrac: 0.25, botFrac: 0.62, mat: this.mats.strataTrias, rOuter: 1.35 },
      { topFrac: 0.62, botFrac: 0.86, mat: this.mats.strataOrdovician, rOuter: 1.35 },
      { topFrac: 0.86, botFrac: 1.04, mat: this.mats.strataReservoir, rOuter: 1.42 },
    ];

    const thetaStart = Math.PI * 0.28;
    const thetaLength = Math.PI * 1.44;

    for (const layer of layers) {
      const yTop = Y_SURFACE + layer.topFrac * (Y_TD - Y_SURFACE);
      const yBot = Y_SURFACE + layer.botFrac * (Y_TD - Y_SURFACE);
      const h = Math.abs(yTop - yBot);
      const geo = new THREE.CylinderGeometry(
        layer.rOuter,
        layer.rOuter,
        h,
        RADIAL_SEG,
        1,
        false,
        thetaStart,
        thetaLength
      );
      const mesh = new THREE.Mesh(geo, layer.mat);
      mesh.position.y = (yTop + yBot) / 2;
      this.formationsGroup.add(mesh);
    }

    // Lateral perforation tunnels piercing into the reservoir zone
    const isPerforated =
      state.perforated || state.phase === "perforated" || state.phase === "producing";
    this.perfGroup = new THREE.Group();
    const perfGeo = new THREE.ConeGeometry(0.022, 0.28, 6);
    const yStart = this.depthToY(td * 0.88, td);
    const yEnd = this.depthToY(td * 0.97, td);
    for (let i = 0; i < 12; i++) {
      const angle = thetaStart + 0.2 + (i / 11) * (thetaLength - 0.4);
      const py = yStart + ((i % 4) / 3) * (yEnd - yStart);
      const r = 0.24;
      const cone = new THREE.Mesh(perfGeo, this.mats.perfTunnel);
      cone.position.set(Math.cos(angle) * r, py, Math.sin(angle) * r);
      cone.rotation.z = -Math.PI / 2;
      cone.rotation.y = -angle;
      this.perfGroup.add(cone);
    }
    this.perfGroup.visible = isPerforated;
    this.formationsGroup.add(this.perfGroup);
  }

  // ---------------------------------------------------------------------------
  // 2) Half-Cutaway Telescoping Casings & Cement Sheaths
  // ---------------------------------------------------------------------------
  private buildCasings(state: CompletionState): void {
    const td = Math.max(200, state.well_profile.target_depth_m);
    const isOpenHole = state.well_profile.open_hole;
    const thetaStart = Math.PI * 0.22;
    const thetaLength = Math.PI * 1.56;

    const addCasingStage = (
      yTop: number,
      yBot: number,
      rSteel: number,
      rCement: number,
      shoeMat: THREE.Material
    ) => {
      const h = Math.abs(yTop - yBot);
      const yMid = (yTop + yBot) / 2;

      const cementMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rCement, rCement, h, 16, 1, true, thetaStart, thetaLength),
        this.mats.cement
      );
      cementMesh.position.y = yMid;
      this.casingsGroup.add(cementMesh);

      const steelMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rSteel, rSteel, h, 16, 1, true, thetaStart, thetaLength),
        this.mats.casingSteel
      );
      steelMesh.position.y = yMid;
      this.casingsGroup.add(steelMesh);

      const shoe = new THREE.Mesh(
        new THREE.TorusGeometry(rSteel, 0.014, 6, 18, thetaLength),
        shoeMat
      );
      shoe.rotation.x = Math.PI / 2;
      shoe.rotation.z = thetaStart;
      shoe.position.y = yBot + 0.015;
      this.casingsGroup.add(shoe);
    };

    // 13-3/8" Surface Casing
    addCasingStage(Y_SURFACE, this.depthToY(td * 0.18, td), 0.34, 0.39, this.mats.machined);
    // 9-5/8" Intermediate Casing
    addCasingStage(Y_SURFACE, this.depthToY(td * 0.55, td), 0.25, 0.29, this.mats.machined);
    // 7" Production Casing
    const prodShoeFrac = isOpenHole ? 0.84 : 0.9;
    const yProdShoe = this.depthToY(td * prodShoeFrac, td);
    addCasingStage(Y_SURFACE, yProdShoe, 0.175, 0.21, this.mats.goldAccent);

    // Lower 4-1/2" Production Liner + Hanger OR Open-Hole wall
    if (isOpenHole) {
      const h = Math.abs(yProdShoe - Y_TD);
      const openWall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.14, h, 14, 4, true, thetaStart, thetaLength),
        this.mats.openHoleWall
      );
      openWall.position.y = (yProdShoe + Y_TD) / 2;
      this.casingsGroup.add(openWall);
    } else {
      const yLinerTop = yProdShoe + 0.22;
      addCasingStage(yLinerTop, Y_TD, 0.125, 0.15, this.mats.machined);
      // Liner Hanger slip ring inside 7" shoe
      const hanger = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.018, 6, 16, thetaLength),
        this.mats.elastomer
      );
      hanger.rotation.x = Math.PI / 2;
      hanger.rotation.z = thetaStart;
      hanger.position.y = yProdShoe + 0.14;
      this.casingsGroup.add(hanger);
    }
  }

  // ---------------------------------------------------------------------------
  // 3) Low-Poly Completion String Assembly (Continuous Tubing + Tools)
  // ---------------------------------------------------------------------------
  private buildAssembly(state: CompletionState): void {
    const td = Math.max(200, state.well_profile.target_depth_m);
    const tubeR = this.tubingRadiusFromState(state);

    const items = [...state.string_items].sort((a, b) => a.depth_m - b.depth_m);
    const downhole = items.filter((i) => i.slot !== "wellhead_tree");
    const surface = items.filter((i) => i.slot === "wellhead_tree");

    // Continuous Production Tubing String from Surface Hanger down to deepest downhole tool
    const deepestDepth = downhole.length
      ? Math.max(...downhole.map((i) => i.depth_m))
      : td * 0.25;
    const yTubeTop = Y_SURFACE + 0.04;
    const yTubeBot = Math.min(Y_SURFACE - 0.35, this.depthToY(deepestDepth, td));
    const tubeLen = Math.max(0.2, yTubeTop - yTubeBot);

    const tubingMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR, tubeR, tubeLen, RADIAL_SEG),
      this.mats.steelLight
    );
    tubingMesh.position.y = (yTubeTop + yTubeBot) / 2;
    this.assemblyRoot.add(tubingMesh);

    this.flowRangeTop = yTubeTop;
    this.flowRangeBottom = yTubeBot;

    // SCSSV Hydraulic Control Line from SCSSV up to Surface Wellhead
    const scssv = downhole.find((i) => i.model_key === "scssv_valve");
    if (scssv) {
      const yScssv = this.depthToY(scssv.depth_m, td);
      const lineLen = Math.max(0.1, Y_SURFACE + 0.06 - yScssv);
      const ctrlLine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, lineLen, 6),
        this.mats.goldAccent
      );
      ctrlLine.position.set(-(tubeR + 0.022), (Y_SURFACE + 0.06 + yScssv) / 2, 0);
      this.assemblyRoot.add(ctrlLine);
    }

    // Surface Wellhead & X-mas Tree
    for (const item of surface) {
      const group = this.buildLowPolySurfaceTool(item, state);
      if (group) this.assemblyRoot.add(group);
    }

    // Downhole Tools (supports multiple SPMs and X/XN Landing Nipples)
    for (const item of downhole) {
      const y = this.depthToY(item.depth_m, td);
      const group = this.buildLowPolyDownholeTool(item, tubeR, state);
      if (group) {
        group.position.y = y;
        this.assemblyRoot.add(group);
      }
    }
  }

  private buildLowPolySurfaceTool(
    item: CompletionStringItem,
    state: CompletionState
  ): THREE.Group | null {
    const g = new THREE.Group();
    if (item.model_key === "wellhead_spool") {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.42, 0.07, RADIAL_SEG),
        this.mats.steelDark
      );
      flange.position.y = 0.035;
      const spool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.26, 0.16, RADIAL_SEG),
        this.mats.steelLight
      );
      spool.position.y = 0.15;
      const hanger = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.08, 0.12, RADIAL_SEG),
        this.mats.copper
      );
      hanger.position.y = 0.18;
      g.add(flange, spool, hanger);
      return g;
    }

    if (item.model_key === "xmas_tree") {
      const baseY = 0.23;
      // Master valves + tee + swab cap
      const master = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.34, RADIAL_SEG),
        this.mats.steelDark
      );
      master.position.y = baseY + 0.17;
      const cross = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.22, RADIAL_SEG),
        this.mats.steelLight
      );
      cross.position.y = baseY + 0.45;
      const swab = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.24, RADIAL_SEG),
        this.mats.steelDark
      );
      swab.position.y = baseY + 0.68;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.05, RADIAL_SEG),
        this.mats.machined
      );
      cap.position.y = baseY + 0.82;
      g.add(master, cross, swab, cap);

      const wingY = baseY + 0.45;

      // KILL WING (-X): Straight Wing Valve + Blind Flanged Cap
      const kwPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.42, 12),
        this.mats.steelLight
      );
      kwPipe.rotation.z = Math.PI / 2;
      kwPipe.position.set(-0.28, wingY, 0);
      const kwValve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12),
        this.mats.steelDark
      );
      kwValve.rotation.z = Math.PI / 2;
      kwValve.position.set(-0.32, wingY, 0);
      const kwCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12),
        this.mats.safetyRed
      );
      kwCap.rotation.z = Math.PI / 2;
      kwCap.position.set(-0.5, wingY, 0);
      g.add(kwPipe, kwValve, kwCap);

      // PRODUCTION WING (+X): Wing Valve -> Production Choke -> Downward Flowline Elbow
      const pwPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12),
        this.mats.steelLight
      );
      pwPipe.rotation.z = Math.PI / 2;
      pwPipe.position.set(0.24, wingY, 0);

      const pwValve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12),
        state.tree_wing_open ? this.mats.elastomerSet : this.mats.steelDark
      );
      pwValve.rotation.z = Math.PI / 2;
      pwValve.position.set(0.26, wingY, 0);
      this.treeWingValveMeshes.push(pwValve);

      // Production Choke body + gold adjuster wheel
      const chokeBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12),
        this.mats.goldAccent
      );
      chokeBody.rotation.z = Math.PI / 2;
      chokeBody.position.set(0.46, wingY, 0);
      const chokeStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8),
        this.mats.machined
      );
      chokeStem.position.set(0.46, wingY + 0.11, 0);
      const chokeWheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.012, 6, 12),
        this.mats.safetyYellow
      );
      chokeWheel.rotation.x = Math.PI / 2;
      chokeWheel.position.set(0.46, wingY + 0.17, 0);

      // Bent Downward Flowline Elbow after Choke
      const elbowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.53, wingY, 0),
        new THREE.Vector3(0.64, wingY, 0),
        new THREE.Vector3(0.7, wingY - 0.04, 0),
        new THREE.Vector3(0.72, wingY - 0.12, 0),
        new THREE.Vector3(0.72, wingY - 0.34, 0),
      ]);
      const elbow = new THREE.Mesh(
        new THREE.TubeGeometry(elbowCurve, 10, 0.045, 10, false),
        this.mats.steelLight
      );
      g.add(pwPipe, pwValve, chokeBody, chokeStem, chokeWheel, elbow);
      return g;
    }

    if (item.model_key === "prod_choke") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12),
        this.mats.goldAccent
      );
      body.rotation.z = Math.PI / 2;
      body.position.set(0.46, 0.68, 0);
      g.add(body);
      return g;
    }

    if (item.model_key === "bpv_wellhead_plug") {
      const plug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.09, 12),
        this.mats.infoCyan
      );
      plug.position.y = 0.2;
      g.add(plug);
      return g;
    }

    return null;
  }

  private buildLowPolyDownholeTool(
    item: CompletionStringItem,
    tubeR: number,
    state: CompletionState
  ): THREE.Group | null {
    const g = new THREE.Group();

    if (item.model_key === "scssv_valve" || item.model_key === "storm_choke_sscsv") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.025, tubeR + 0.025, 0.22, RADIAL_SEG),
        this.mats.steelDark
      );
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(tubeR + 0.028, 0.012, 6, RADIAL_SEG),
        state.scssv_open ? this.mats.elastomerSet : this.mats.safetyRed
      );
      collar.rotation.x = Math.PI / 2;
      this.scssvCollarMeshes.push(collar);
      g.add(body, collar);
      return g;
    }

    if (item.model_key === "spm_gas_lift") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.014, tubeR + 0.014, 0.26, RADIAL_SEG),
        this.mats.steelLight
      );
      // Eccentric side pocket on +X
      const pocket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.2, 10),
        this.mats.copper
      );
      pocket.position.set(tubeR + 0.024, 0, 0);
      const valve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8),
        this.mats.infoCyan
      );
      valve.position.set(tubeR + 0.028, 0, 0);
      g.add(body, pocket, valve);
      return g;
    }

    if (item.model_key === "ssd_sleeve") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.02, tubeR + 0.02, 0.2, RADIAL_SEG),
        this.mats.steelLight
      );
      const portRing = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.022, tubeR + 0.022, 0.05, RADIAL_SEG),
        this.mats.boreDark
      );
      g.add(body, portRing);
      return g;
    }

    if (item.model_key === "landing_nipple") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.018, tubeR + 0.018, 0.14, RADIAL_SEG),
        this.mats.steelDark
      );
      const profile = new THREE.Mesh(
        new THREE.TorusGeometry(tubeR + 0.02, 0.009, 6, RADIAL_SEG),
        item.variant === "XN" ? this.mats.goldAccent : this.mats.infoCyan
      );
      profile.rotation.x = Math.PI / 2;
      g.add(body, profile);
      return g;
    }

    if (item.slot === "packer") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.02, tubeR + 0.02, 0.34, RADIAL_SEG),
        this.mats.steelDark
      );
      const sealMat = state.packer_set ? this.mats.elastomerSet : this.mats.elastomer;
      const seal1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.165, 0.075, RADIAL_SEG),
        sealMat
      );
      seal1.position.y = 0.04;
      const seal2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.165, 0.075, RADIAL_SEG),
        sealMat
      );
      seal2.position.y = -0.04;
      this.packerSealMeshes.push(seal1, seal2);
      const topSlips = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.16, 0.05, 12),
        this.mats.machined
      );
      topSlips.position.y = 0.12;
      const botSlips = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.13, 0.05, 12),
        this.mats.machined
      );
      botSlips.position.y = -0.12;
      g.add(body, seal1, seal2, topSlips, botSlips);
      return g;
    }

    if (item.model_key === "slotted_liner" || item.model_key === "wire_wrapped_screen") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.022, tubeR + 0.022, 0.42, RADIAL_SEG),
        this.mats.steelDark
      );
      g.add(body);
      const ribMat =
        item.model_key === "wire_wrapped_screen" ? this.mats.goldAccent : this.mats.elastomerSet;
      for (let i = -2; i <= 2; i++) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(tubeR + 0.024, 0.007, 6, RADIAL_SEG),
          ribMat
        );
        rib.rotation.x = Math.PI / 2;
        rib.position.y = i * 0.07;
        g.add(rib);
      }
      return g;
    }

    if (item.model_key === "perforating_gun") {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.018, tubeR + 0.018, 0.36, RADIAL_SEG),
        this.mats.steelDark
      );
      g.add(body);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const charge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6),
          this.mats.goldAccent
        );
        charge.rotation.z = Math.PI / 2;
        charge.rotation.y = a;
        charge.position.set(
          Math.cos(a) * (tubeR + 0.018),
          -0.12 + i * 0.05,
          Math.sin(a) * (tubeR + 0.018)
        );
        g.add(charge);
      }
      return g;
    }

    if (item.model_key === "mule_shoe") {
      const shoe = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.014, tubeR * 0.7, 0.14, RADIAL_SEG),
        this.mats.machined
      );
      g.add(shoe);
      return g;
    }

    return null;
  }

  private buildFlowCues(state: CompletionState): void {
    const producing = state.phase === "producing";
    if (!producing) {
      this.flowRoot.visible = false;
      this.flowIsGasLift = null;
      return;
    }
    const isGasLift = state.gas_lift_rate_setpoint_m3_d > 0;
    this.flowIsGasLift = isGasLift;
    const count = isGasLift ? 14 : 9;
    const geo = new THREE.SphereGeometry(0.016, 6, 6);
    for (let i = 0; i < count; i++) {
      const mat = isGasLift && i % 2 === 0 ? this.mats.flowGas : this.mats.flowOil;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((Math.random() - 0.5) * 0.03, this.flowRangeBottom, (Math.random() - 0.5) * 0.03);
      this.flowRoot.add(mesh);
      this.flowParticles.push({
        mesh,
        speed: 0.25 + (i % 3) * 0.07,
        offset: i / count,
      });
    }
    this.flowRoot.visible = true;
  }

  public frameToPreset(preset: CompletionCameraPreset, animate = true): void {
    let pos = new THREE.Vector3(4.2, 1.0, 5.2);
    let target = new THREE.Vector3(0, -1.8, 0);

    if (preset === "surface_tree") {
      pos = new THREE.Vector3(1.6, 0.9, 2.0);
      target = new THREE.Vector3(0.1, 0.45, 0);
    } else if (preset === "packer_zone") {
      const packer = this.currentState?.string_items.find((i) => i.slot === "packer");
      const td = this.currentState?.well_profile.target_depth_m ?? 3000;
      const y = this.depthToY(packer?.depth_m ?? td * 0.82, td);
      pos = new THREE.Vector3(1.7, y + 0.7, 2.1);
      target = new THREE.Vector3(0, y, 0);
    } else if (preset === "full_string" || preset === "reset") {
      pos = new THREE.Vector3(4.4, -1.2, 5.4);
      target = new THREE.Vector3(0, -2.2, 0);
    }

    if (!animate) {
      this.transition = null;
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      this.notifyDepthChange();
      this.requestRender();
      return;
    }

    this.transition = {
      fromPos: this.camera.position.clone(),
      toPos: pos,
      fromTarget: this.controls.target.clone(),
      toTarget: target,
      startedAt: performance.now(),
      durationMs: 380,
    };
    this.requestRender();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    this.resizeObs.disconnect();
    this.controls.removeEventListener("start", this.handleControlsStart);
    this.controls.removeEventListener("change", this.requestRender);
    this.controls.removeEventListener("end", this.handleControlsEnd);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.controls.dispose();

    this.clearGroup(this.formationsGroup);
    this.clearGroup(this.casingsGroup);
    this.clearGroup(this.assemblyRoot);
    this.clearGroup(this.flowRoot);
    this.scene.remove(this.formationsGroup, this.casingsGroup, this.assemblyRoot, this.flowRoot);

    for (const mat of this.sharedMaterialSet) {
      mat.dispose();
    }

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if ((mesh as { geometry?: THREE.BufferGeometry }).geometry) {
        (mesh as { geometry: THREE.BufferGeometry }).geometry.dispose();
      }
      const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
      if (Array.isArray(mat)) mat.forEach((m) => m?.dispose?.());
      else mat?.dispose?.();
    });

    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
