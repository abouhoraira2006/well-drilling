import * as THREE from "three";
import type {
  ConnectionAnchors,
  EquipmentManifestEntry,
  EquipmentModelController,
  EquipmentPhysicalSpec,
  MechanicalStateInput,
} from "../types/equipmentManifest";

interface ClonedMaterialEntry {
  original: THREE.Material | THREE.Material[];
  cloned: THREE.Material | THREE.Material[];
}

const STRESS_AMBER_COLOR = new THREE.Color(0xf59e0b);
const STRESS_RED_COLOR = new THREE.Color(0xef4444);

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function resolveStressVisual(ratio: number): { color: THREE.Color; intensity: number } | null {
  if (!Number.isFinite(ratio) || ratio <= 0.75) return null;
  if (ratio <= 0.95) {
    const t = clamp01((ratio - 0.75) / 0.2);
    return {
      color: STRESS_AMBER_COLOR.clone().lerp(STRESS_RED_COLOR, t * 0.25),
      intensity: 0.22 + t * 0.45,
    };
  }
  const t = clamp01((ratio - 0.95) / 0.25);
  return {
    color: STRESS_RED_COLOR.clone(),
    intensity: 0.68 + t * 0.52,
  };
}

function disposeMaterialOrList(mat: THREE.Material | THREE.Material[]): void {
  if (Array.isArray(mat)) {
    for (const m of mat) m.dispose();
  } else {
    mat.dispose();
  }
}

function buildInteractivePartsMap(
  root: THREE.Object3D,
  partNames: string[]
): Map<string, THREE.Object3D> {
  const map = new Map<string, THREE.Object3D>();
  if (partNames.length > 0) {
    const wanted = new Set(partNames);
    root.traverse((obj) => {
      if (obj.name && wanted.has(obj.name)) {
        map.set(obj.name, obj);
      }
    });
  } else {
    root.traverse((obj) => {
      const partId = obj.userData?.partId;
      if (typeof partId === "string" && partId && !map.has(partId)) {
        map.set(partId, obj);
      }
    });
  }
  return map;
}

/**
 * Creates a lightweight physics-ready controller for a loaded equipment model
 * (either `.glb` or procedural fallback). Clones materials lazily only when
 * `applyStressRatio` enters warning/critical thresholds (>75%).
 */
export function attachEquipmentController(
  root: THREE.Object3D,
  equipmentId: string,
  manifestEntry: EquipmentManifestEntry | null
): EquipmentModelController {
  const physicsSpec: EquipmentPhysicalSpec | null = manifestEntry?.physics ?? null;
  const interactiveParts = buildInteractivePartsMap(
    root,
    manifestEntry?.interactiveParts ?? []
  );

  // Also cache well-known animated nodes even if omitted from interactiveParts.
  const animatedNodes = new Map<string, THREE.Object3D>();
  root.traverse((obj) => {
    if (!obj.name) return;
    if (
      /^(TopDrive_Quill|MudPits_Fluid_Level|Shaker_Basket|Choke_Wheel|Bit_Cone_\d+)/i.test(
        obj.name
      ) ||
      /Cone/i.test(obj.name)
    ) {
      animatedNodes.set(obj.name, obj);
    }
  });

  // Capture rest transforms for reversible mechanical hooks.
  const restPositions = new Map<THREE.Object3D, THREE.Vector3>();
  const restRotations = new Map<THREE.Object3D, THREE.Euler>();
  const restScales = new Map<THREE.Object3D, THREE.Vector3>();
  for (const obj of [...interactiveParts.values(), ...animatedNodes.values()]) {
    if (!restPositions.has(obj)) restPositions.set(obj, obj.position.clone());
    if (!restRotations.has(obj)) restRotations.set(obj, obj.rotation.clone());
    if (!restScales.has(obj)) restScales.set(obj, obj.scale.clone());
  }
  const rootRestRotation = root.rotation.clone();

  const stressClones = new Map<THREE.Mesh, ClonedMaterialEntry>();

  const restoreMeshStress = (mesh: THREE.Mesh): void => {
    const entry = stressClones.get(mesh);
    if (!entry) return;
    mesh.material = entry.original;
    disposeMaterialOrList(entry.cloned);
    stressClones.delete(mesh);
  };

  const applyStressToObject = (
    target: THREE.Object3D,
    visual: { color: THREE.Color; intensity: number } | null
  ): void => {
    target.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (!visual) {
        restoreMeshStress(mesh);
        return;
      }
      const existing = stressClones.get(mesh);
      if (!existing) {
        const original = mesh.material;
        const cloneMat = (m: THREE.Material): THREE.Material => {
          const cloned = m.clone();
          const std = cloned as THREE.MeshStandardMaterial;
          if (std.emissive) {
            std.emissive.copy(visual.color);
            std.emissiveIntensity = visual.intensity;
          }
          return cloned;
        };
        const cloned = Array.isArray(original)
          ? original.map(cloneMat)
          : cloneMat(original);
        stressClones.set(mesh, { original, cloned });
        mesh.material = cloned;
      } else {
        const mats = Array.isArray(existing.cloned)
          ? existing.cloned
          : [existing.cloned];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.emissive) {
            std.emissive.copy(visual.color);
            std.emissiveIntensity = visual.intensity;
          }
        }
      }
    });
  };

  const applyStressRatio = (ratio: number, targetPartName?: string): void => {
    const visual = resolveStressVisual(ratio);
    if (targetPartName) {
      const target =
        interactiveParts.get(targetPartName) ?? root.getObjectByName(targetPartName);
      if (target) applyStressToObject(target, visual);
      return;
    }
    applyStressToObject(root, visual);
  };

  const findPart = (name: string): THREE.Object3D | undefined =>
    interactiveParts.get(name) ?? animatedNodes.get(name);

  const setMechanicalState = (state: MechanicalStateInput): void => {
    if (
      state.bitSpinRad !== undefined &&
      (equipmentId === "drill_bit_pdc" || equipmentId === "drill_bit_tricone")
    ) {
      root.rotation.y = rootRestRotation.y + state.bitSpinRad;
    }

    if (state.triconeSpinRad !== undefined) {
      for (const [name, obj] of animatedNodes) {
        if (/cone/i.test(name)) {
          const rest = restRotations.get(obj);
          if (rest) obj.rotation.y = rest.y + state.triconeSpinRad;
        }
      }
    }

    if (state.topDriveQuillRad !== undefined) {
      const quill = findPart("TopDrive_Quill");
      const rest = quill ? restRotations.get(quill) : undefined;
      if (quill && rest) {
        quill.rotation.y = rest.y + state.topDriveQuillRad;
      }
    }

    if (state.mudPitFluidLevel !== undefined) {
      const fluid = findPart("MudPits_Fluid_Level");
      const restScale = fluid ? restScales.get(fluid) : undefined;
      if (fluid && restScale && Number.isFinite(state.mudPitFluidLevel)) {
        const clamped = Math.min(1.35, Math.max(0.2, state.mudPitFluidLevel));
        fluid.scale.y = restScale.y * clamped;
      }
    }

    if (state.shakerVibrationOffset !== undefined) {
      const basket = findPart("Shaker_Basket");
      const restPos = basket ? restPositions.get(basket) : undefined;
      if (basket && restPos && Number.isFinite(state.shakerVibrationOffset)) {
        basket.position.y = restPos.y + state.shakerVibrationOffset;
      }
    }

    if (state.chokeOpeningFrac !== undefined) {
      const wheel = findPart("Choke_Wheel") ?? findPart("Tree_Choke_Wheel");
      const rest = wheel ? restRotations.get(wheel) : undefined;
      if (wheel && rest) {
        wheel.rotation.z = rest.z + clamp01(state.chokeOpeningFrac) * Math.PI * 2;
      }
    }

    if (equipmentId.startsWith("bop_stack")) {
      const slideRam = (name: string, sign: number, fraction: number) => {
        const obj = findPart(name);
        const rest = obj ? restPositions.get(obj) : undefined;
        if (!obj || !rest) return;
        obj.position.x = rest.x + sign * clamp01(fraction) * 0.22;
      };
      if (state.bopLowerRamClosed !== undefined) {
        slideRam("BOP_Ram_Lower_Actuator_L", 1, state.bopLowerRamClosed);
        slideRam("BOP_Ram_Lower_Actuator_R", -1, state.bopLowerRamClosed);
      }
      if (state.bopUpperRamClosed !== undefined) {
        slideRam("BOP_Ram_Upper_Actuator_L", 1, state.bopUpperRamClosed);
        slideRam("BOP_Ram_Upper_Actuator_R", -1, state.bopUpperRamClosed);
      }
    }

    if (equipmentId === "xmas_tree" && state.treeValves) {
      const spinWheel = (name: string, turns: number | undefined) => {
        if (turns === undefined) return;
        const obj = findPart(name);
        const rest = obj ? restRotations.get(obj) : undefined;
        if (!obj || !rest) return;
        obj.rotation.z = rest.z + clamp01(turns) * Math.PI * 2;
      };
      spinWheel("Tree_Master_Lower_Wheel", state.treeValves.masterLower);
      spinWheel("Tree_Master_Upper_Wheel", state.treeValves.masterUpper);
      spinWheel("Tree_Wing_Prod_Wheel", state.treeValves.wingProd);
      spinWheel("Tree_Wing_Kill_Wheel", state.treeValves.wingKill);
      spinWheel("Tree_Swab_Wheel", state.treeValves.swab);
      spinWheel("Tree_Choke_Wheel", state.treeValves.choke);
      spinWheel("Tree_Choke_Angled", state.treeValves.choke);
    }

    if (equipmentId === "ssd" && state.ssdSleeveOpen !== undefined) {
      const sleeve = findPart("SSD_Sliding_Sleeve");
      const rest = sleeve ? restPositions.get(sleeve) : undefined;
      if (sleeve && rest) {
        sleeve.position.y = rest.y + clamp01(state.ssdSleeveOpen) * 0.18;
      }
    }
  };

  const getConnectionAnchors = (): ConnectionAnchors => {
    root.updateMatrixWorld(true);
    const topName = manifestEntry?.anchors.top ?? "Snap_Top";
    const bottomName = manifestEntry?.anchors.bottom ?? "Snap_Bottom";
    const topNode = root.getObjectByName(topName);
    const bottomNode = root.getObjectByName(bottomName);

    if (topNode && bottomNode) {
      return {
        top: topNode.getWorldPosition(new THREE.Vector3()),
        bottom: bottomNode.getWorldPosition(new THREE.Vector3()),
      };
    }

    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    return {
      top: new THREE.Vector3(center.x, box.max.y, center.z),
      bottom: new THREE.Vector3(center.x, box.min.y, center.z),
    };
  };

  const dispose = (): void => {
    for (const mesh of Array.from(stressClones.keys())) {
      restoreMeshStress(mesh);
    }
  };

  const controller: EquipmentModelController = {
    equipmentId,
    physicsSpec,
    interactiveParts,
    applyStressRatio,
    setMechanicalState,
    getConnectionAnchors,
    dispose,
  };

  root.userData.equipmentId = equipmentId;
  root.userData.physicsSpec = physicsSpec;
  root.userData.interactiveParts = interactiveParts;
  root.userData.controller = controller;
  if (manifestEntry) {
    root.userData.manifestEntry = manifestEntry;
  }

  return controller;
}
