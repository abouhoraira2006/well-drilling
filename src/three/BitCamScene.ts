import * as THREE from "three";
import { createPdcBitMesh, type PdcBitAssembly } from "./models/drillBit";

export class BitCamScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pdcBit: PdcBitAssembly;
  private rockBase: THREE.Mesh;
  private cuttings: THREE.Mesh[] = [];
  private animId: number | null = null;
  private lastTs = 0;
  private phase = 0;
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

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 30);
    this.camera.position.set(2.2, 1.1, 2.5);
    this.camera.lookAt(0, -0.25, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 1.15);
    const dir = new THREE.DirectionalLight(0xfef3c7, 1.7);
    dir.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rim.position.set(-3, 2, -3);
    this.scene.add(hemi, dir, rim);

    // Textured Rock Formation Face
    this.rockBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 0.75, 24),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.92, metalness: 0.05 })
    );
    this.rockBase.position.set(0, -1.15, 0);
    this.scene.add(this.rockBase);

    // Shared High-Detail 6-Blade PDC Drill Bit
    this.pdcBit = createPdcBitMesh(1.0);
    this.scene.add(this.pdcBit.group);

    // Rock Chips flying off bottom rock face when WOB > 0 && RPM > 0
    const cutGeo = new THREE.DodecahedronGeometry(0.055, 0);
    const cutMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(cutGeo, cutMat);
      this.scene.add(m);
      this.cuttings.push(m);
    }

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);
    this.animId = requestAnimationFrame(this.tick);
  }

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(w, h);
    }
  };

  private tick = (ts: number) => {
    if (!this.lastTs) this.lastTs = ts;
    const rawDt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;

    const st = this.getState();
    const dt = st.isRunning && !st.isCasingOrCementing ? rawDt : 0; // Freeze & hide bit during Casing/Cementing
    this.phase += dt;

    this.pdcBit.group.visible = !st.isCasingOrCementing;
    if (dt > 0 && st.rpm > 0) {
      this.pdcBit.group.rotation.y += (st.rpm / 60) * Math.PI * 2 * dt;
      this.rockBase.rotation.y -= 0.25 * dt;
    }

    this.pdcBit.updateJets(dt > 0 ? st.spm : 0, this.phase);

    const grinding = dt > 0 && st.wobTons > 0.2 && st.rpm > 2;
    this.cuttings.forEach((c, idx) => {
      c.visible = grinding;
      if (grinding) {
        const p = ((idx / this.cuttings.length) + this.phase * 0.95) % 1;
        const ang = idx * 1.7 + this.phase * 2.6;
        const rad = 0.45 + p * 0.78;
        c.position.set(Math.cos(ang) * rad, -0.75 + p * 1.45, Math.sin(ang) * rad);
      }
    });

    (this.rockBase.material as THREE.MeshStandardMaterial).color.set(st.formationColor);
    this.renderer.render(this.scene, this.camera);
    this.animId = requestAnimationFrame(this.tick);
  };

  public dispose() {
    if (this.animId !== null) cancelAnimationFrame(this.animId);
    this.resizeObs.disconnect();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
