import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  createModelByKey,
  MODEL_3D_REGISTRY,
  type Model3DKey,
} from "../../three/models/registry";

export class EquipmentViewer3D {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private currentModel: THREE.Group | null = null;
  private currentDistance = 4.5;
  private animId: number | null = null;
  private resizeObs: ResizeObserver;
  public autoRotate = true;

  constructor(private container: HTMLElement) {
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 420;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1120);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    this.camera.position.set(3.5, 2.4, 4.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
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

    const grid = new THREE.GridHelper(12, 16, 0x334155, 0x1e293b);
    grid.position.y = -1.6;
    this.scene.add(grid);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);

    this.animate();
  }

  public setModel(key: Model3DKey | null): void {
    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      this.currentModel = null;
    }
    if (!key) return;

    const mesh = createModelByKey(key);
    if (!mesh) return;

    this.currentModel = mesh;
    this.scene.add(mesh);
    this.currentDistance = MODEL_3D_REGISTRY[key]?.defaultDistance ?? 4.5;
    this.resetView();
  }

  public resetView(): void {
    const d = this.currentDistance;
    this.camera.position.set(d * 0.78, d * 0.52, d * 0.92);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  private handleResize(): void {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private animate = (): void => {
    this.animId = requestAnimationFrame(this.animate);
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 1.4;
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.resizeObs.disconnect();
    this.controls.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
