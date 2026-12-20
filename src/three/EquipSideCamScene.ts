import * as THREE from "three";
import { MODEL_3D_REGISTRY, type Model3DKey } from "./models/registry";
import { disposeObject3D } from "./models/shared";

export interface EquipCamLiveState {
  isRunning: boolean;
  rpm: number;
  spm: number;
  wobTons: number;
  bopClosed: boolean;
  kickActive: boolean;
  formationColor: string;
}

export class EquipSideCamScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private activeGroup: THREE.Group | null = null;
  private fxGroup: THREE.Group;
  private activeKey: Model3DKey = "top_drive";
  private animId: number | null = null;
  private lastTs = 0;
  private phase = 0;
  private angle = 0.5;
  private needsRender = true;
  private active = true;
  private disposed = false;
  private container: HTMLElement;
  private resizeObs: ResizeObserver;
  private getState: () => EquipCamLiveState;

  // Live dynamic FX meshes
  private rockBase: THREE.Mesh | null = null;
  private mudRing: THREE.Mesh | null = null;
  private particles: THREE.Mesh[] = [];
  private pipeMesh: THREE.Mesh | null = null;
  private bopRamLeft: THREE.Mesh | null = null;
  private bopRamRight: THREE.Mesh | null = null;
  private kickLight: THREE.PointLight | null = null;

  constructor(
    container: HTMLElement,
    initialKey: Model3DKey,
    getState: () => EquipCamLiveState
  ) {
    this.container = container;
    this.getState = getState;
    const w = container.clientWidth || 260;
    const h = container.clientHeight || 180;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070c17);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x0f172a, 1.25);
    const dir = new THREE.DirectionalLight(0xfef3c7, 1.65);
    dir.position.set(4, 6, 5);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rim.position.set(-4, 2, -3);
    this.scene.add(hemi, dir, rim);

    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);

    this.setModel(initialKey);

    this.resizeObs = new ResizeObserver(() => this.handleResize());
    this.resizeObs.observe(container);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    this.requestRender();
  }

  private isHidden(): boolean {
    return (
      this.disposed ||
      !this.active ||
      document.hidden ||
      this.container.clientWidth === 0 ||
      this.container.clientHeight === 0
    );
  }

  public setActive(active: boolean) {
    this.active = active;
    if (!active) {
      if (this.animId !== null) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      this.lastTs = 0;
    } else {
      this.requestRender();
    }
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

  private clearFx() {
    disposeObject3D(this.fxGroup);
    while (this.fxGroup.children.length > 0) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    this.rockBase = null;
    this.mudRing = null;
    this.particles = [];
    this.pipeMesh = null;
    this.bopRamLeft = null;
    this.bopRamRight = null;
    this.kickLight = null;
  }

  public setModel(key: Model3DKey) {
    if (this.activeGroup) {
      this.scene.remove(this.activeGroup);
      disposeObject3D(this.activeGroup);
      this.activeGroup = null;
    }
    this.clearFx();
    this.activeKey = key;
    const entry = MODEL_3D_REGISTRY[key];
    this.activeGroup = entry.create();
    this.scene.add(this.activeGroup);

    // Build live operational context per equipment camera
    if (key === "pdc_bit") {
      this.rockBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.3, 0.65, 24),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 })
      );
      this.rockBase.position.set(0, -1.35, 0);
      this.fxGroup.add(this.rockBase);

      this.mudRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 1.3, 28),
        new THREE.MeshBasicMaterial({
          color: 0x06b6d4,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        })
      );
      this.mudRing.rotation.x = -Math.PI / 2;
      this.mudRing.position.set(0, -1.0, 0);
      this.fxGroup.add(this.mudRing);

      const chipGeo = new THREE.DodecahedronGeometry(0.065, 0);
      const chipMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
      const mudGeo = new THREE.SphereGeometry(0.045, 8, 8);
      const mudMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 });
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(i % 2 === 0 ? chipGeo : mudGeo, i % 2 === 0 ? chipMat : mudMat);
        this.fxGroup.add(m);
        this.particles.push(m);
      }
    } else if (key === "top_drive") {
      const floor = new THREE.Mesh(
        new THREE.CylinderGeometry(2.4, 2.4, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 })
      );
      floor.position.set(0, -1.5, 0);
      const rotaryRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.08, 10, 24),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.25 })
      );
      rotaryRing.rotation.x = Math.PI / 2;
      rotaryRing.position.set(0, -1.4, 0);

      this.pipeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 3.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
      );
      this.pipeMesh.position.set(0, -0.35, 0);
      this.fxGroup.add(floor, rotaryRing, this.pipeMesh);
    } else if (key === "bop_stack") {
      this.pipeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 5.2, 12),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 })
      );
      const ramMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 });
      this.bopRamLeft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.55), ramMat);
      this.bopRamRight = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.55), ramMat);
      this.bopRamLeft.position.set(-1.1, 0, 0);
      this.bopRamRight.position.set(1.1, 0, 0);

      this.kickLight = new THREE.PointLight(0xef4444, 0, 8);
      this.kickLight.position.set(0, 0.5, 2.2);
      this.fxGroup.add(this.pipeMesh, this.bopRamLeft, this.bopRamRight, this.kickLight);
    } else if (key === "mud_pump") {
      const mudGeo = new THREE.SphereGeometry(0.08, 8, 8);
      const mudMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 16; i++) {
        const d = new THREE.Mesh(mudGeo, mudMat);
        this.fxGroup.add(d);
        this.particles.push(d);
      }
    }

    const dist = entry.defaultDistance;
    this.camera.position.set(
      Math.cos(this.angle) * dist * 0.9,
      dist * 0.32,
      Math.sin(this.angle) * dist * 0.9
    );
    this.camera.lookAt(0, 0, 0);
    this.requestRender();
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
    const dt = st.isRunning ? rawDt : 0;
    this.phase += dt;

    const entry = MODEL_3D_REGISTRY[this.activeKey];
    const dist = entry.defaultDistance;

    // Smooth camera orbit (frozen when paused)
    if (dt > 0) {
      this.angle += dt * 0.28;
    }
    this.camera.position.set(
      Math.cos(this.angle) * dist * 0.9,
      dist * 0.32,
      Math.sin(this.angle) * dist * 0.9
    );
    this.camera.lookAt(0, 0, 0);

    if (this.activeKey === "pdc_bit") {
      if (this.rockBase) {
        (this.rockBase.material as THREE.MeshStandardMaterial).color.set(st.formationColor);
      }
      if (this.activeGroup && dt > 0 && st.rpm > 0) {
        this.activeGroup.rotation.y += (st.rpm / 60) * Math.PI * 1.4 * dt;
      }
      const pumping = dt > 0 && st.spm > 1;
      if (this.mudRing) {
        this.mudRing.visible = pumping;
        if (pumping) this.mudRing.scale.setScalar(0.92 + Math.sin(this.phase * 14) * 0.08);
      }
      const activeFx = dt > 0 && (st.spm > 1 || (st.wobTons > 0.2 && st.rpm > 2));
      this.particles.forEach((p, idx) => {
        p.visible = activeFx;
        if (activeFx) {
          const prog = ((idx / this.particles.length) + this.phase * 1.05) % 1;
          const ang = idx * 1.5 + this.phase * 3.0;
          const rad = 0.48 + prog * 0.9;
          p.position.set(Math.cos(ang) * rad, -1.0 + prog * 1.9, Math.sin(ang) * rad);
        }
      });
    } else if (this.activeKey === "top_drive") {
      if (dt > 0 && st.rpm > 0) {
        const spin = (st.rpm / 60) * Math.PI * 1.2 * dt;
        if (this.activeGroup) this.activeGroup.rotation.y += spin;
        if (this.pipeMesh) this.pipeMesh.rotation.y += spin;
      }
    } else if (this.activeKey === "bop_stack") {
      const targetX = st.bopClosed ? 0.55 : 1.15;
      if (dt > 0 && this.bopRamLeft && this.bopRamRight) {
        const alpha = Math.min(1, dt * 8);
        this.bopRamLeft.position.x += (-targetX - this.bopRamLeft.position.x) * alpha;
        this.bopRamRight.position.x += (targetX - this.bopRamRight.position.x) * alpha;
      }
      if (this.kickLight) {
        this.kickLight.intensity = st.kickActive
          ? 3.5 + Math.sin(this.phase * 15) * 2.5
          : 0;
      }
    } else if (this.activeKey === "mud_pump") {
      const pumping = dt > 0 && st.spm > 1;
      if (this.activeGroup && pumping) {
        this.activeGroup.position.y = Math.sin(this.phase * (st.spm * 0.25)) * 0.035;
      }
      this.particles.forEach((p, idx) => {
        p.visible = pumping;
        if (pumping) {
          const prog = ((idx / this.particles.length) + this.phase * (st.spm / 70)) % 1;
          p.position.set(1.2 + prog * 1.8, -0.35 + Math.sin(prog * 6) * 0.08, 0.2);
        }
      });
    }

    this.renderer.render(this.scene, this.camera);
    if (!this.isHidden() && (st.isRunning || this.needsRender)) {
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
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    disposeObject3D(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
