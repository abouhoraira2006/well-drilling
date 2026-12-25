import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { disposeObject3D } from "../../three/models/shared";
import type { Model3DKey } from "../../three/models/registry";
import { loadEquipmentModel } from "../../services/equipmentModelLoader";
import type {
  EquipmentManifestEntry,
  EquipmentModelController,
  MechanicalStateInput,
} from "../../types/equipmentManifest";
import {
  applyCutawayToObject,
  createGlbReferenceCasing,
  disposeReferenceCasing,
  isDownholeManifestCategory,
  restoreCutawayMaterials,
  type CutawayMaterialEntry,
} from "./viewerCutawayHelper";

export type CameraPreset = "hero" | "front" | "closeup" | "top";

export interface ViewerPartInfo {
  equipmentId: string;
  partId: string;
  nameKey: string;
  roleKey: string;
}

interface HighlightEntry {
  original: THREE.Material | THREE.Material[];
  clone: THREE.Material | THREE.Material[];
}

interface CameraTransition {
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  startedAt: number;
  durationMs: number;
}

const HOVER_COLOR = 0x22d3ee;
const SELECTED_COLOR = 0xf59e0b;
const REFERENCE_CASING_PART_IDS = new Set([
  "casingReference",
  "openHoleReference",
  "casingStub",
]);

/**
 * Interactive Three.js equipment viewer used by the Equipment Library showroom.
 * Supports camera presets, pinch/wheel zoom, wireframe, part hover/click picking,
 * reference casing visibility toggle, PNG snapshot export, and automatic framing
 * tailored to tall downhole tools.
 */
export class EquipmentViewer3D {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private grid: THREE.GridHelper;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private currentModel: THREE.Group | null = null;
  private currentModelSource: "glb" | "procedural" | null = null;
  private currentManifestEntry: EquipmentManifestEntry | null = null;
  private currentController: EquipmentModelController | null = null;
  private glbCasingGroup: THREE.Group | null = null;
  private cutawayEnabled = false;
  private cutawayMap = new Map<THREE.Mesh, CutawayMaterialEntry>();
  private cutawayPlane = new THREE.Plane(
    new THREE.Vector3(-0.6, 0, -0.8).normalize(),
    0
  );
  private loadToken = 0;
  private referenceCasingObjects: THREE.Object3D[] = [];
  private referenceCasingVisible = true;
  private partList: ViewerPartInfo[] = [];
  private animId: number | null = null;
  private needsRender = false;
  private ticking = false;
  private interacting = false;
  private cameraTransition: CameraTransition | null = null;
  private disposed = false;
  private lastWidth = 0;
  private lastHeight = 0;
  private resizeObs: ResizeObserver;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownPos: { x: number; y: number } | null = null;
  private highlightMap = new Map<THREE.Mesh, HighlightEntry>();
  private hoveredPart: ViewerPartInfo | null = null;
  private selectedPart: ViewerPartInfo | null = null;
  private active = true;
  private wireframeEnabled = false;

  public autoRotate = false;
  public onPartHover: ((part: ViewerPartInfo | null) => void) | null = null;
  public onPartSelect: ((part: ViewerPartInfo | null) => void) | null = null;
  public onPartsChange: ((parts: ViewerPartInfo[]) => void) | null = null;
  public onHasCasingChange: ((hasCasing: boolean) => void) | null = null;
  public onManifestChange: ((entry: EquipmentManifestEntry | null) => void) | null = null;
  public onModelSourceChange: ((source: "glb" | "procedural" | null) => void) | null = null;

  constructor(private container: HTMLElement) {
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 420;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111113);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(3.5, 2.4, 4.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.lastWidth = w;
    this.lastHeight = h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.domElement.style.touchAction = "none";
    this.renderer.domElement.style.cursor = "grab";
    this.container.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.9);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.8);
    key.position.set(6, 10, 8);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-7, 4, -6);
    this.scene.add(hemi, key, rim);

    this.grid = new THREE.GridHelper(12, 16, 0x2e2e36, 0x1f1f24);
    this.grid.position.y = -1.6;
    this.scene.add(this.grid);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 0.7;
    this.controls.maxDistance = 18;

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);

    // Non-passive capture-phase wheel listener: intercept trackpad pinch (ctrlKey)
    // before OrbitControls and forward it to a controlled camera zoom.
    this.container.addEventListener("wheel", this.handleWheel, {
      passive: false,
      capture: true,
    });
    const canvas = this.renderer.domElement;
    canvas.addEventListener("pointermove", this.handlePointerMove);
    canvas.addEventListener("pointerleave", this.handlePointerLeave);
    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("pointerup", this.handlePointerUp);

    this.controls.addEventListener("start", this.handleControlsStart);
    this.controls.addEventListener("change", this.requestRender);
    this.controls.addEventListener("end", this.handleControlsEnd);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    this.requestRender();
  }

  private isSuspended(): boolean {
    return (
      this.disposed ||
      !this.active ||
      document.hidden ||
      this.container.clientWidth <= 0 ||
      this.container.clientHeight <= 0
    );
  }

  private stopLoop(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    this.needsRender = false;
  }

  /** Schedules a single frame for any explicit visual mutation or control motion. */
  public requestRender = (): void => {
    if (this.isSuspended()) return;
    this.needsRender = true;
    if (this.animId === null && !this.ticking) {
      this.animId = requestAnimationFrame(this.tick);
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

  private transitionCameraTo(
    position: THREE.Vector3,
    target: THREE.Vector3,
    durationMs = 220
  ): void {
    // Flush leftover OrbitControls damping before interpolating.
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.enableDamping = true;
    this.cameraTransition = {
      fromPos: this.camera.position.clone(),
      toPos: position.clone(),
      fromTarget: this.controls.target.clone(),
      toTarget: target.clone(),
      startedAt: performance.now(),
      durationMs,
    };
    this.requestRender();
  }

  private finishCameraTransition(): void {
    if (!this.cameraTransition) return;
    const { toPos, toTarget } = this.cameraTransition;
    this.cameraTransition = null;
    this.camera.position.copy(toPos);
    this.controls.target.copy(toTarget);
    this.controls.update();
  }

  private releaseCurrentModel(): void {
    this.clearPartState();
    restoreCutawayMaterials(this.cutawayMap);
    if (this.glbCasingGroup) {
      this.scene.remove(this.glbCasingGroup);
      disposeReferenceCasing(this.glbCasingGroup);
      this.glbCasingGroup = null;
    }
    this.currentController?.dispose();
    this.currentController = null;
    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      // Only dispose geometry/materials for procedural meshes; cached GLB clones
      // share template GPU buffers owned by `equipmentModelLoader`.
      if (this.currentModelSource === "procedural") {
        disposeObject3D(this.currentModel);
      }
      this.currentModel = null;
    }
    this.currentModelSource = null;
    this.currentManifestEntry = null;
  }

  public setCutaway(enabled: boolean): void {
    this.cutawayEnabled = enabled;
    this.applyCutawayState();
    this.requestRender();
  }

  public getCutaway(): boolean {
    return this.cutawayEnabled;
  }

  private applyCutawayState(): void {
    this.clearPartState();
    restoreCutawayMaterials(this.cutawayMap);
    this.renderer.localClippingEnabled = this.cutawayEnabled;
    if (this.cutawayEnabled && this.currentModel) {
      applyCutawayToObject(this.currentModel, this.cutawayPlane, this.cutawayMap);
    }
    this.applyWireframe();
  }

  public getActiveManifestEntry(): EquipmentManifestEntry | null {
    return this.currentManifestEntry;
  }

  public getActiveController(): EquipmentModelController | null {
    return this.currentController;
  }

  public getModelSource(): "glb" | "procedural" | null {
    return this.currentModelSource;
  }

  public applyStressRatio(ratio: number, targetPartName?: string): void {
    this.currentController?.applyStressRatio(ratio, targetPartName);
    this.requestRender();
  }

  public setMechanicalState(state: MechanicalStateInput): void {
    this.currentController?.setMechanicalState(state);
    this.requestRender();
  }

  public setModel(
    key: Model3DKey | null,
    variant?: string,
    preferredSource: "glb" | "procedural" = "glb",
    preserveCamera = false,
    equipmentId?: string
  ): void {
    const token = ++this.loadToken;
    this.releaseCurrentModel();
    this.referenceCasingObjects = [];
    this.referenceCasingVisible = true;
    this.partList = [];
    if (!key && !equipmentId) {
      this.cameraTransition = null;
      this.onPartsChange?.([]);
      this.onHasCasingChange?.(false);
      this.onManifestChange?.(null);
      this.onModelSourceChange?.(null);
      this.requestRender();
      return;
    }

    void loadEquipmentModel(key, variant, preferredSource, equipmentId).then((loaded) => {
      if (this.disposed || token !== this.loadToken) {
        if (loaded) {
          loaded.controller.dispose();
          if (loaded.source === "procedural") disposeObject3D(loaded.group);
        }
        return;
      }
      if (!loaded) {
        this.cameraTransition = null;
        this.onPartsChange?.([]);
        this.onHasCasingChange?.(false);
        this.onManifestChange?.(null);
        this.onModelSourceChange?.(null);
        this.requestRender();
        return;
      }

      this.currentModel = loaded.group;
      this.currentModelSource = loaded.source;
      this.currentManifestEntry = loaded.manifestEntry;
      this.currentController = loaded.controller;
      this.indexModelMetadata(loaded.group);
      this.scene.add(loaded.group);

      // Synthesize a translucent reference casing cylinder around downhole GLB tools
      if (
        loaded.source === "glb" &&
        isDownholeManifestCategory(loaded.manifestEntry?.category)
      ) {
        const casing = createGlbReferenceCasing(loaded.group);
        casing.visible = this.referenceCasingVisible;
        this.glbCasingGroup = casing;
        this.referenceCasingObjects.push(casing);
        this.scene.add(casing);
      }

      this.applyCutawayState();
      this.onPartsChange?.([...this.partList]);
      this.onHasCasingChange?.(this.referenceCasingObjects.length > 0);
      this.onManifestChange?.(loaded.manifestEntry);
      this.onModelSourceChange?.(loaded.source);
      if (!preserveCamera) {
        this.resetView();
      }
      this.requestRender();
    });
  }

  public hasReferenceCasing(): boolean {
    return this.referenceCasingObjects.length > 0;
  }

  public isReferenceCasingVisible(): boolean {
    return this.referenceCasingVisible;
  }

  public setReferenceCasingVisible(visible: boolean): void {
    this.referenceCasingVisible = visible;
    for (const obj of this.referenceCasingObjects) {
      obj.visible = visible;
    }
    if (!visible && this.selectedPart && REFERENCE_CASING_PART_IDS.has(this.selectedPart.partId)) {
      this.clearSelection();
    }
    this.requestRender();
  }

  public getParts(): ViewerPartInfo[] {
    return [...this.partList];
  }

  public selectPart(part: ViewerPartInfo | null, focus = false): void {
    this.selectedPart = part ? { ...part } : null;
    this.refreshHighlights();
    this.onPartSelect?.(this.selectedPart);
    if (part && focus && this.currentModel) {
      this.focusOnPart(part);
    }
    this.requestRender();
  }

  public focusOnPart(part: ViewerPartInfo): void {
    if (!this.currentModel) return;
    const box = new THREE.Box3();
    let found = false;
    this.currentModel.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (
        mesh.userData.partId === part.partId &&
        mesh.userData.equipmentId === part.equipmentId
      ) {
        if (!mesh.visible) return;
        box.expandByObject(mesh);
        found = true;
      }
    });
    if (!found || box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const fit = Math.max(this.computeFitDistance(size, 0.58), 1.4);
    const dir = new THREE.Vector3()
      .subVectors(this.camera.position, this.controls.target)
      .normalize();
    if (dir.lengthSq() < 1e-4) dir.set(0.62, 0.3, 0.72).normalize();
    this.transitionCameraTo(center.clone().addScaledVector(dir, fit), center);
  }

  public setTheme(isLight: boolean): void {
    const bgHex = isLight ? 0xf4f4f5 : 0x111113;
    this.scene.background = new THREE.Color(bgHex);
    const gridMat = this.grid.material;
    const mats = Array.isArray(gridMat) ? gridMat : [gridMat];
    if (mats[0] instanceof THREE.LineBasicMaterial) {
      mats[0].color.setHex(isLight ? 0xd4d4d8 : 0x26262b);
    }
    this.requestRender();
  }

  public capturePngDataUrl(): string | null {
    if (!this.currentModel) return null;
    // Capture the settled target framing rather than a mid-transition frame.
    this.finishCameraTransition();
    this.renderer.render(this.scene, this.camera);
    try {
      return this.renderer.domElement.toDataURL("image/png");
    } catch {
      return null;
    }
  }

  public resetView(): void {
    this.setCameraPreset("hero");
  }

  public setCameraPreset(preset: CameraPreset): void {
    const box = this.currentModel
      ? new THREE.Box3().setFromObject(this.currentModel)
      : new THREE.Box3(
          new THREE.Vector3(-0.8, -1.3, -0.8),
          new THREE.Vector3(0.8, 1.3, 0.8)
        );
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const tall = this.isTallDownholeShape(size);
    const fill = tall ? 0.8 : 0.72;
    const fit = this.computeFitDistance(size, fill);

    const directions: Record<CameraPreset, [number, number, number]> = {
      hero: [0.62, 0.3, 0.72],
      front: [0.68, 0.12, 0.72],
      closeup: [0.6, 0.18, 0.78],
      top: [0.22, 0.92, 0.32],
    };
    const dir = new THREE.Vector3(...directions[preset]).normalize();
    let distance = fit;
    const target = center.clone();

    if (preset === "front") {
      distance = fit * 0.96;
    } else if (preset === "closeup") {
      distance = fit * 0.56;
      target.y += size.y * 0.14;
    } else if (preset === "top") {
      distance = fit * 1.08;
    }

    this.controls.minDistance = 0.7;
    this.controls.maxDistance = Math.max(fit * 3.2, 12);
    this.transitionCameraTo(target.clone().addScaledVector(dir, distance), target);
  }

  public zoomBy(factor: number): void {
    this.finishCameraTransition();
    const offset = new THREE.Vector3().subVectors(
      this.camera.position,
      this.controls.target
    );
    const currentLength = offset.length();
    if (currentLength < 1e-4) return;
    const nextLength = THREE.MathUtils.clamp(
      currentLength * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    offset.setLength(nextLength);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.requestRender();
  }

  public zoomIn(): void {
    this.zoomBy(0.8);
  }

  public zoomOut(): void {
    this.zoomBy(1.25);
  }

  public setWireframe(enabled: boolean): void {
    this.wireframeEnabled = enabled;
    this.applyWireframe();
    this.requestRender();
  }

  public getWireframe(): boolean {
    return this.wireframeEnabled;
  }

  public setActive(active: boolean): void {
    if (this.active === active) return;
    this.active = active;
    if (!active) {
      this.stopLoop();
      this.interacting = false;
      this.clearHover();
    } else {
      this.handleResize();
      this.requestRender();
    }
  }

  public clearSelection(): void {
    if (!this.selectedPart) return;
    this.selectedPart = null;
    this.refreshHighlights();
    this.onPartSelect?.(null);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.cameraTransition = null;
    this.controls.removeEventListener("start", this.handleControlsStart);
    this.controls.removeEventListener("change", this.requestRender);
    this.controls.removeEventListener("end", this.handleControlsEnd);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.container.removeEventListener("wheel", this.handleWheel, true);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointermove", this.handlePointerMove);
    canvas.removeEventListener("pointerleave", this.handlePointerLeave);
    canvas.removeEventListener("pointerdown", this.handlePointerDown);
    canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.loadToken++;
    this.releaseCurrentModel();
    this.referenceCasingObjects = [];
    this.partList = [];
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.container.style.touchAction = "";
  }

  private indexModelMetadata(root: THREE.Object3D): void {
    const seenParts = new Set<string>();
    const casingSet = new Set<THREE.Object3D>();
    const parts: ViewerPartInfo[] = [];

    root.traverse((obj) => {
      const ud = obj.userData;
      const partId = typeof ud.partId === "string" ? ud.partId : "";
      const equipmentId =
        typeof ud.equipmentId === "string" ? ud.equipmentId : "";
      const nameKey =
        typeof ud.partNameKey === "string" ? ud.partNameKey : "";
      const roleKey =
        typeof ud.partRoleKey === "string" ? ud.partRoleKey : "";

      if (partId && nameKey && roleKey) {
        const key = `${equipmentId}:${partId}`;
        if (!seenParts.has(key)) {
          seenParts.add(key);
          parts.push({ equipmentId, partId, nameKey, roleKey });
        }
      }

      if (REFERENCE_CASING_PART_IDS.has(partId)) {
        casingSet.add(obj);
      } else {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          const mats = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          const isTranslucentRef = mats.some(
            (m) =>
              m &&
              m.transparent === true &&
              m.opacity < 0.7 &&
              /casing|openhole|open_hole/i.test(
                `${mesh.name} ${partId}`
              )
          );
          if (isTranslucentRef) casingSet.add(mesh);
        }
      }
    });

    this.referenceCasingObjects = Array.from(casingSet);
    this.partList = parts;
  }

  private isTallDownholeShape(size: THREE.Vector3): boolean {
    const maxHorizontal = Math.max(size.x, size.z, 0.001);
    return size.y >= maxHorizontal * 1.6;
  }

  private computeFitDistance(size: THREE.Vector3, fill: number): number {
    const aspect = this.camera.aspect || 1;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanV = Math.tan(vFov / 2);
    const tanH = tanV * aspect;
    const halfHeight = Math.max(size.y / 2, 0.2);
    const halfWidth = Math.max(Math.hypot(size.x, size.z) / 2, 0.2);
    const fitHeight = halfHeight / (tanV * fill);
    const fitWidth = halfWidth / (tanH * fill);
    return Math.max(fitHeight, fitWidth, 2.2);
  }

  private handleWheel = (event: WheelEvent): void => {
    if (event.ctrlKey) {
      event.preventDefault();
      event.stopPropagation();
      const factor = Math.exp(event.deltaY * 0.01);
      this.zoomBy(factor);
      return;
    }
    // Keep normal touchpad/mouse-wheel scrolling scoped to the 3D viewport canvas.
    event.stopPropagation();
  };

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
    this.clearHover();
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (event.button !== 0 || !this.pointerDownPos) return;
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    this.pointerDownPos = null;
    if (Math.hypot(dx, dy) > 5) return;
    const part = this.pickPartAt(event.clientX, event.clientY);
    if (part) {
      const same =
        this.selectedPart?.equipmentId === part.equipmentId &&
        this.selectedPart?.partId === part.partId;
      this.selectedPart = same ? null : part;
    } else {
      this.selectedPart = null;
    }
    this.refreshHighlights();
    this.onPartSelect?.(this.selectedPart);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (event.buttons !== 0) return;
    const part = this.pickPartAt(event.clientX, event.clientY);
    const same =
      (part?.equipmentId ?? null) === (this.hoveredPart?.equipmentId ?? null) &&
      (part?.partId ?? null) === (this.hoveredPart?.partId ?? null);
    if (same) return;
    this.hoveredPart = part;
    this.renderer.domElement.style.cursor = part ? "pointer" : "grab";
    this.refreshHighlights();
    this.onPartHover?.(part);
  };

  private handlePointerLeave = (): void => {
    this.clearHover();
  };

  private clearHover(): void {
    if (!this.hoveredPart) return;
    this.hoveredPart = null;
    this.renderer.domElement.style.cursor = "grab";
    this.refreshHighlights();
    this.onPartHover?.(null);
  }

  private clearPartState(): void {
    this.restoreHighlights();
    const hadHover = this.hoveredPart !== null;
    const hadSelection = this.selectedPart !== null;
    this.hoveredPart = null;
    this.selectedPart = null;
    if (hadHover) this.onPartHover?.(null);
    if (hadSelection) this.onPartSelect?.(null);
  }

  private pickPartAt(clientX: number, clientY: number): ViewerPartInfo | null {
    if (!this.currentModel || !this.active) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.currentModel, true);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const ud = hit.object.userData;
      if (
        typeof ud.partId === "string" &&
        typeof ud.partNameKey === "string" &&
        typeof ud.partRoleKey === "string"
      ) {
        return {
          equipmentId: typeof ud.equipmentId === "string" ? ud.equipmentId : "",
          partId: ud.partId,
          nameKey: ud.partNameKey,
          roleKey: ud.partRoleKey,
        };
      }
    }
    return null;
  }

  private refreshHighlights(): void {
    this.restoreHighlights();
    if (this.currentModel) {
      if (this.selectedPart) {
        this.highlightPart(this.selectedPart, SELECTED_COLOR, 0.65);
      }
      if (this.hoveredPart) {
        this.highlightPart(this.hoveredPart, HOVER_COLOR, 0.6);
      }
    }
    this.requestRender();
  }

  private highlightPart(
    part: ViewerPartInfo,
    color: number,
    intensity: number
  ): void {
    if (!this.currentModel) return;
    this.currentModel.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (this.highlightMap.has(mesh)) return;
      if (
        mesh.userData.partId !== part.partId ||
        mesh.userData.equipmentId !== part.equipmentId
      ) {
        return;
      }
      const original = mesh.material;
      const clone = Array.isArray(original)
        ? original.map((m) => this.cloneHighlightMaterial(m, color, intensity))
        : this.cloneHighlightMaterial(original, color, intensity);
      this.highlightMap.set(mesh, { original, clone });
      mesh.material = clone;
    });
  }

  private cloneHighlightMaterial(
    material: THREE.Material,
    color: number,
    intensity: number
  ): THREE.Material {
    const cloned = material.clone();
    const standard = cloned as THREE.MeshStandardMaterial;
    if (standard.emissive) {
      standard.emissive = new THREE.Color(color);
      standard.emissiveIntensity = intensity;
    }
    return cloned;
  }

  private restoreHighlights(): void {
    for (const [mesh, entry] of this.highlightMap) {
      mesh.material = entry.original;
      if (Array.isArray(entry.clone)) {
        entry.clone.forEach((m) => m.dispose());
      } else {
        entry.clone.dispose();
      }
    }
    this.highlightMap.clear();
  }

  private applyWireframe(): void {
    if (!this.currentModel) return;
    this.currentModel.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const entry = this.highlightMap.get(mesh);
      const materials: THREE.Material[] = [];
      if (Array.isArray(mesh.material)) materials.push(...mesh.material);
      else if (mesh.material) materials.push(mesh.material);
      if (entry) {
        if (Array.isArray(entry.original)) materials.push(...entry.original);
        else if (entry.original) materials.push(entry.original);
      }
      for (const material of materials) {
        if ("wireframe" in material) {
          (material as THREE.MeshStandardMaterial).wireframe =
            this.wireframeEnabled;
        }
      }
    });
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h || document.hidden) {
      this.stopLoop();
      return;
    }
    if (w === this.lastWidth && h === this.lastHeight) return;
    this.lastWidth = w;
    this.lastHeight = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    // Redraw synchronously so live splitter drags never show a cleared frame.
    this.renderer.render(this.scene, this.camera);
    this.requestRender();
  };

  /**
   * Strict on-demand frame: never self-schedules while static. Frames continue
   * only for auto-rotate, active controls/damping, or a camera transition.
   */
  private tick = (): void => {
    this.animId = null;
    this.ticking = true;
    try {
      if (this.isSuspended()) return;

      let transitioning = false;
      if (this.cameraTransition) {
        const t = this.cameraTransition;
        const progress = Math.min(
          1,
          (performance.now() - t.startedAt) / Math.max(t.durationMs, 1)
        );
        const eased = 1 - Math.pow(1 - progress, 3);
        this.camera.position.lerpVectors(t.fromPos, t.toPos, eased);
        this.controls.target.lerpVectors(t.fromTarget, t.toTarget, eased);
        if (progress >= 1) {
          this.cameraTransition = null;
        } else {
          transitioning = true;
        }
      }

      this.controls.autoRotate = this.autoRotate && !transitioning;
      this.controls.autoRotateSpeed = 1.4;
      const controlsMoved = this.controls.update();

      this.renderer.render(this.scene, this.camera);

      const shouldContinue =
        this.autoRotate ||
        this.interacting ||
        transitioning ||
        controlsMoved ||
        this.needsRender;
      this.needsRender = false;

      if (shouldContinue && !this.isSuspended()) {
        this.animId = requestAnimationFrame(this.tick);
      }
    } finally {
      this.ticking = false;
    }
  };
}
