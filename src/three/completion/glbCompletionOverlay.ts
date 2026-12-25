import * as THREE from "three";
import type { CompletionState } from "../../types/completion";
import type { Render3DMode } from "../../stores/renderModeStore";
import {
  alignBySnapBottom,
  loadEquipmentManifest,
  loadGlbByManifestId,
  resolveManifestEntry,
} from "../../services/equipmentModelLoader";
import type { EquipmentModelController } from "../../types/equipmentManifest";
import type { Model3DKey } from "../models/registry";
import { Y_SURFACE, Y_TD, clamp } from "./constants";

interface CompletionGlbEntry {
  modelKey: string;
  slot: string;
  group: THREE.Group;
  controller: EquipmentModelController;
}

const DOWNHOLE_TARGET_HEIGHT: Record<string, number> = {
  scssv: 0.42,
  gas_lift: 0.56,
  ssd: 0.42,
  packer: 0.68,
  landing_nipple: 0.34,
  lower_completion: 0.72,
  perforating: 0.68,
};

/**
 * Manages optional Blender `.glb` tool models overlaid along the exact `+Y`
 * wellbore axis of `CompletionScene.ts`. Surface tools stack cleanly
 * bottom-to-top via `Snap_Bottom`/`Snap_Top`, while downhole tools stay
 * threaded around the always-visible continuous production tubing string.
 */
export class GlbCompletionOverlay {
  public readonly group = new THREE.Group();
  private entries: CompletionGlbEntry[] = [];
  private loadToken = 0;
  private mode: Render3DMode = "procedural";
  private disposed = false;

  constructor(private onReady: () => void) {
    this.group.name = "completion_glb_overlay";
  }

  public setMode(mode: Render3DMode): void {
    this.mode = mode;
    if (mode === "procedural") {
      this.loadToken++;
      this.clear();
      this.group.visible = false;
      this.onReady();
    } else {
      this.group.visible = true;
    }
  }

  public getMode(): Render3DMode {
    return this.mode;
  }

  public hasEntries(): boolean {
    return this.mode === "glb" && this.entries.length > 0;
  }

  private depthToY(depthM: number, td: number): number {
    const d = clamp(depthM, 0, Math.max(1, td));
    const t = d / Math.max(1, td);
    return Y_SURFACE + t * (Y_TD - Y_SURFACE);
  }

  public async rebuild(state: CompletionState | null): Promise<void> {
    const token = ++this.loadToken;
    this.clear();
    if (!state || this.mode !== "glb" || this.disposed) {
      this.onReady();
      return;
    }

    const manifest = await loadEquipmentManifest();
    if (!manifest || this.disposed || token !== this.loadToken) return;

    const td = Math.max(200, state.well_profile.target_depth_m);
    const items = [...state.string_items].sort((a, b) => a.depth_m - b.depth_m);
    const hasTree = items.some((i) => i.model_key === "xmas_tree");
    const hasSpool = items.some((i) => i.model_key === "wellhead_spool");

    // 1. Stack surface equipment sequentially from Y_SURFACE upward without overlap
    let surfaceTopY = Y_SURFACE;
    const spoolItem = items.find((i) => i.model_key === "wellhead_spool");
    const treeItem = items.find((i) => i.model_key === "xmas_tree");

    if (spoolItem) {
      const entry = resolveManifestEntry(manifest, {
        key: "wellhead_spool",
        variantId: spoolItem.variant ?? undefined,
      });
      if (entry) {
        const loaded = await loadGlbByManifestId(entry.id);
        if (loaded && !this.disposed && token === this.loadToken) {
          const g = loaded.group;
          g.updateMatrixWorld(true);
          const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
          // Match surface casing flange proportions cleanly (~0.28 tall)
          g.scale.setScalar(0.28 / Math.max(size.y, 0.05));
          alignBySnapBottom(g, new THREE.Vector3(0, surfaceTopY, 0));
          const box = new THREE.Box3().setFromObject(g);
          surfaceTopY = box.max.y;
          this.group.add(g);
          this.entries.push({
            modelKey: spoolItem.model_key,
            slot: spoolItem.slot,
            group: g,
            controller: loaded.controller,
          });
        } else {
          loaded?.controller.dispose();
        }
      }
    }

    if (treeItem) {
      const entry = resolveManifestEntry(manifest, {
        key: "xmas_tree",
        variantId: treeItem.variant ?? undefined,
      });
      if (entry) {
        const loaded = await loadGlbByManifestId(entry.id);
        if (loaded && !this.disposed && token === this.loadToken) {
          const g = loaded.group;
          g.updateMatrixWorld(true);
          const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
          // Realistic X-mas Tree height sitting cleanly on top of spool
          g.scale.setScalar(0.88 / Math.max(size.y, 0.05));
          alignBySnapBottom(g, new THREE.Vector3(0, surfaceTopY - 0.02, 0));
          this.group.add(g);
          this.entries.push({
            modelKey: treeItem.model_key,
            slot: treeItem.slot,
            group: g,
            controller: loaded.controller,
          });
        } else {
          loaded?.controller.dispose();
        }
      }
    }

    // 2. Load downhole tools threaded directly around the continuous tubing string
    const downholeItems = items.filter(
      (i) => i.slot !== "wellhead_tree" && i.model_key !== "production_tubing"
    );

    await Promise.all(
      downholeItems.map(async (item) => {
        const entry = resolveManifestEntry(manifest, {
          key: item.model_key as Model3DKey,
          variantId: item.variant ?? undefined,
        });
        if (!entry) return;

        const loaded = await loadGlbByManifestId(entry.id);
        if (!loaded || this.disposed || token !== this.loadToken) {
          loaded?.controller.dispose();
          return;
        }

        const g = loaded.group;
        g.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(g);
        const size = box.getSize(new THREE.Vector3());
        const targetH = DOWNHOLE_TARGET_HEIGHT[item.slot] ?? 0.46;
        // Scale by height, with a slight minimum width boost so tools read crisply inside 7" casing
        const heightScale = targetH / Math.max(size.y, 0.05);
        const widthScaled = Math.max(size.x, size.z) * heightScale;
        const scale =
          widthScaled < 0.14 ? heightScale * (0.14 / Math.max(widthScaled, 0.01)) : heightScale;
        g.scale.setScalar(scale);

        g.updateMatrixWorld(true);
        const scaledSize = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
        const targetY = this.depthToY(item.depth_m, td) - scaledSize.y * 0.5;
        alignBySnapBottom(g, new THREE.Vector3(0, targetY, 0));

        this.group.add(g);
        this.entries.push({
          modelKey: item.model_key,
          slot: item.slot,
          group: g,
          controller: loaded.controller,
        });
      })
    );

    // Silence unused flags intentionally reserved for standalone choke/BPV rules
    void hasTree;
    void hasSpool;

    if (!this.disposed && token === this.loadToken) {
      this.updateOperationalState(state);
      this.onReady();
    }
  }

  public updateOperationalState(state: CompletionState | null): void {
    if (!state || this.mode !== "glb") return;
    for (const e of this.entries) {
      if (e.modelKey === "xmas_tree") {
        e.controller.setMechanicalState({
          treeValves: {
            wingProd: state.tree_wing_open ? 1 : 0,
            choke: clamp((state.choke_opening_pct ?? 50) / 100, 0, 1),
          },
        });
      }
      if (e.modelKey === "ssd_sleeve") {
        e.controller.setMechanicalState({
          ssdSleeveOpen: state.phase === "producing" ? 1 : 0,
        });
      }
      if (e.slot === "packer") {
        e.controller.applyStressRatio(state.packer_set ? 0.35 : 0.1);
      }
    }
  }

  public clear(): void {
    for (const e of this.entries) {
      e.controller.dispose();
      this.group.remove(e.group);
    }
    this.entries = [];
  }

  public dispose(): void {
    this.disposed = true;
    this.loadToken++;
    this.clear();
  }
}
