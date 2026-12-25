import * as THREE from "three";
import { alignBySnapBottom, loadGlbByManifestId } from "../services/equipmentModelLoader";
import type { EquipmentModelController } from "../types/equipmentManifest";
import type { Render3DMode } from "../stores/renderModeStore";
import { FLOOR_Y } from "./models/shared";

interface RigGlbUnit {
  manifestId: string;
  equipmentId: string;
  targetPos: THREE.Vector3;
  targetHeight: number;
  group: THREE.Group;
  controller: EquipmentModelController;
}

const RIG_GLB_SPECS: Array<{
  manifestId: string;
  equipmentId: string;
  targetPos: THREE.Vector3;
  targetHeight: number;
}> = [
  {
    manifestId: "bop_stack",
    equipmentId: "annular_preventer",
    targetPos: new THREE.Vector3(0, 0.2, 0),
    targetHeight: 3.4,
  },
  {
    manifestId: "choke_manifold",
    equipmentId: "choke_manifold",
    targetPos: new THREE.Vector3(3.8, 0, -2.5),
    targetHeight: 1.65,
  },
  {
    manifestId: "triplex_mud_pump",
    equipmentId: "mud_pumps",
    targetPos: new THREE.Vector3(6.8, 0, -1.8),
    targetHeight: 2.1,
  },
  {
    manifestId: "shale_shaker",
    equipmentId: "shale_shaker",
    targetPos: new THREE.Vector3(-4.2, 0, 1.4),
    targetHeight: 2.0,
  },
  {
    manifestId: "active_mud_pits",
    equipmentId: "active_mud_pits",
    targetPos: new THREE.Vector3(-8.4, 0, -0.4),
    targetHeight: 2.2,
  },
];

/**
 * Manages optional Blender GLB hero replacements inside the Drilling 3D scene
 * while preserving procedural fallback, request-token cancellation, and live
 * simulation state hooks (`setMechanicalState` / `applyStressRatio`).
 */
export class RigGlbOverlay {
  public readonly group = new THREE.Group();
  private units = new Map<string, RigGlbUnit>();
  private loadToken = 0;
  private mode: Render3DMode = "procedural";
  private disposed = false;
  private phase = 0;

  constructor(private onReady: () => void) {
    this.group.name = "rig_glb_overlay";
  }

  public getMode(): Render3DMode {
    return this.mode;
  }

  public hasActiveGlb(): boolean {
    return this.mode === "glb" && this.units.size > 0;
  }

  public setMode(mode: Render3DMode): void {
    if (this.disposed) return;
    this.mode = mode;
    const token = ++this.loadToken;

    if (mode === "procedural") {
      this.clearUnits();
      this.onReady();
      return;
    }

    if (this.units.size > 0) {
      this.group.visible = true;
      this.onReady();
      return;
    }

    this.group.visible = true;
    void Promise.all(
      RIG_GLB_SPECS.map(async (spec) => {
        const loaded = await loadGlbByManifestId(spec.manifestId);
        if (!loaded || this.disposed || token !== this.loadToken) {
          loaded?.controller.dispose();
          return;
        }
        const g = loaded.group;
        g.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(g);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const scale = spec.targetHeight / Math.max(rawSize.y, 0.05);
        g.scale.setScalar(scale);
        alignBySnapBottom(g, spec.targetPos);

        g.traverse((obj) => {
          obj.userData.equipmentId = spec.equipmentId;
        });

        this.group.add(g);
        this.units.set(spec.manifestId, {
          ...spec,
          group: g,
          controller: loaded.controller,
        });
      })
    ).then(() => {
      if (!this.disposed && token === this.loadToken) {
        this.onReady();
      }
    });
  }

  public update(params: {
    dt: number;
    rpm: number;
    spm: number;
    flowOutLpm: number;
    bopClosed: boolean;
    pitGainM3: number;
    lostCirculationActive: boolean;
    kickActive: boolean;
    isBlowout: boolean;
  }): void {
    if (this.mode !== "glb" || this.units.size === 0) return;
    if (params.dt > 0) this.phase += params.dt;

    const bop = this.units.get("bop_stack");
    if (bop) {
      const closedFrac = params.bopClosed ? 1 : 0;
      bop.controller.setMechanicalState({
        bopLowerRamClosed: closedFrac,
        bopUpperRamClosed: closedFrac,
      });
      const stressRatio = params.isBlowout
        ? 1.05
        : params.kickActive
          ? 0.85
          : params.bopClosed
            ? 0.6
            : 0.2;
      bop.controller.applyStressRatio(stressRatio);
    }

    const shaker = this.units.get("shale_shaker");
    if (shaker) {
      const vib =
        params.dt > 0 && params.flowOutLpm > 10 && !params.bopClosed
          ? Math.sin(this.phase * 36) * 0.03
          : 0;
      shaker.controller.setMechanicalState({ shakerVibrationOffset: vib });
    }

    const pits = this.units.get("active_mud_pits");
    if (pits) {
      const lcDrop = params.lostCirculationActive ? -0.3 : 0;
      const level = Math.min(
        1.35,
        Math.max(0.25, 1.0 + params.pitGainM3 * 0.08 + lcDrop)
      );
      pits.controller.setMechanicalState({ mudPitFluidLevel: level });
    }

    // Keep unused FLOOR_Y referenced cleanly for surface alignment consistency
    if (bop && bop.group.position.y > FLOOR_Y) {
      bop.group.position.y = 0.2;
    }
  }

  public clearUnits(): void {
    for (const unit of this.units.values()) {
      unit.controller.dispose();
      this.group.remove(unit.group);
    }
    this.units.clear();
  }

  public dispose(): void {
    this.disposed = true;
    this.loadToken++;
    this.clearUnits();
  }
}
