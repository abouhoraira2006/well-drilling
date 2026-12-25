import type * as THREE from "three";
import type { Model3DKey } from "../three/models/registry";

/**
 * Mirrors a future Rust `EquipmentPhysicalSpec` struct for load, pressure,
 * and structural envelope solvers. Optional fields reflect equipment-specific
 * parameters present in `public/models/equipment_manifest.json`.
 */
export interface EquipmentPhysicalSpec {
  massKg?: number;
  maxWorkingPressurePsi?: number;
  testPressurePsi?: number;
  burstPressurePsi?: number;
  collapsePressurePsi?: number;
  maxDifferentialPressurePsi?: number;
  maxTemperatureC?: number;
  boreDiameterIn?: number;
  odIn?: number;
  idIn?: number;
  couplingOdIn?: number;
  wallThicknessIn?: number;
  nominalSize?: string;
  controlLineOdIn?: number;
  bitDiameterIn?: number;
  nozzleCount?: number;
  cutterCount?: number;
  maxWobKips?: number;
  maxRpm?: number;
  maxTorqueFtLbs?: number;
  materialGrade?: string;
  yieldStrengthPsi?: number;
  maxTensileLoadKips?: number;
  settingForceLbs?: number;
  shiftingForceLbs?: number;
  flowAreaSqIn?: number;
  valvePocketSizeIn?: number;
  lockProfile?: string;
  pressureRatingApplies?: boolean;
  operatingLimits?: Record<string, number | string | boolean>;
  confidence?: string;
  specSource?: string;
  specNote?: string;
}

export interface EquipmentScaleMeters {
  width: number;
  height: number;
  depth: number;
}

export interface EquipmentAnchorsConfig {
  top: string;
  bottom: string;
}

export interface EquipmentManifestEntry {
  id: string;
  name: string;
  category: string;
  modelPath: string;
  /** Optional catalog family ID for manifest-driven auto-matching (e.g. "production-packer"). */
  equipmentId?: string;
  /** Optional catalog sub-variant ID for exact variant GLB overrides (e.g. "permanent-packer"). */
  variantId?: string;
  /** Optional Three.js registry key mapping (e.g. "permanent_packer"). */
  modelKey?: Model3DKey;
  scaleMeters: EquipmentScaleMeters;
  anchors: EquipmentAnchorsConfig;
  interactiveParts: string[];
  physics: EquipmentPhysicalSpec;
}

export interface EquipmentManifest {
  version: string;
  equipment: EquipmentManifestEntry[];
}

export interface ConnectionAnchors {
  top: THREE.Vector3;
  bottom: THREE.Vector3;
}

/**
 * Mechanical animation hook payload for named sub-parts inside loaded models.
 * All fractions are normalized to `[0, 1]` where `0` is open/retracted/default
 * and `1` is closed/extended/full-travel unless noted otherwise.
 */
export interface MechanicalStateInput {
  /** Rotation angle (radians) for spinning drill bits around +Y. */
  bitSpinRad?: number;
  /** Rotation angle (radians) for Tricone roller cones around local axis. */
  triconeSpinRad?: number;
  /** Rotation angle (radians) for Top Drive quill around +Y. */
  topDriveQuillRad?: number;
  /** Normalized fluid level scale [0.2..1.35] for active mud pits. */
  mudPitFluidLevel?: number;
  /** Vertical vibration offset (meters) for shale shaker basket. */
  shakerVibrationOffset?: number;
  /** Lower BOP ram actuator closure fraction (0 = open, 1 = closed). */
  bopLowerRamClosed?: number;
  /** Upper BOP ram actuator closure fraction (0 = open, 1 = closed). */
  bopUpperRamClosed?: number;
  /** Choke opening fraction (0 = closed, 1 = full open). */
  chokeOpeningFrac?: number;
  /** X-mas Tree handwheel angles (normalized 0..1 turns) keyed by valve name. */
  treeValves?: {
    masterLower?: number;
    masterUpper?: number;
    wingProd?: number;
    wingKill?: number;
    swab?: number;
    choke?: number;
  };
  /** SSD sliding sleeve open fraction (0 = closed, 1 = fully open upward). */
  ssdSleeveOpen?: number;
}

export interface EquipmentModelController {
  readonly equipmentId: string;
  readonly physicsSpec: EquipmentPhysicalSpec | null;
  readonly interactiveParts: Map<string, THREE.Object3D>;
  /** Smoothly tint/emissive-shift a part or entire model (>0.75 amber, >0.95 red). */
  applyStressRatio: (ratio: number, targetPartName?: string) => void;
  /** Drive mechanical animations using named child nodes. */
  setMechanicalState: (state: MechanicalStateInput) => void;
  /** Returns world-space Snap_Top and Snap_Bottom vectors. */
  getConnectionAnchors: () => ConnectionAnchors;
  /** Restore and dispose any lazily cloned stress/highlight materials. */
  dispose: () => void;
}

export interface EquipmentModelUserData {
  equipmentId: string;
  physicsSpec: EquipmentPhysicalSpec | null;
  interactiveParts: Map<string, THREE.Object3D>;
  controller: EquipmentModelController;
  manifestEntry?: EquipmentManifestEntry;
  modelSource?: "glb" | "procedural";
}

export interface LoadedEquipmentModel {
  group: THREE.Group;
  source: "glb" | "procedural";
  manifestEntry: EquipmentManifestEntry | null;
  controller: EquipmentModelController;
  /** True when user requested Blender GLB but no matching asset was found/loaded. */
  isFallback?: boolean;
}

/**
 * Legacy v1.0.0 compatibility map. Dynamic lookup via `equipment_manifest.json`
 * (`equipmentId`, `variantId`, `modelKey`) always takes priority.
 */
export const MODEL_KEY_TO_MANIFEST_ID: Partial<Record<Model3DKey, string>> = {
  bop_stack: "bop_stack",
  xmas_tree: "xmas_tree",
  pdc_bit: "drill_bit_pdc",
  permanent_packer: "packer_permanent_sealbore",
  retrievable_packer: "packer_retrievable",
  swellable_packer: "packer_swellable",
  spm_gas_lift: "spm",
  ssd_sleeve: "ssd",
  scssv_valve: "scssv_dhsv",
  landing_nipple: "landing_nipple",
  mule_shoe: "mule_shoe",
  storm_choke_sscsv: "storm_choke_sscsv",
  bpv_wellhead_plug: "bpv_wellhead_plug",
  wellhead_spool: "tubing_head_spool",
  prod_choke: "production_choke",
  slotted_liner: "slotted_liner",
  wire_wrapped_screen: "wire_wrapped_sand_screen",
  perforating_gun: "perforating_gun",
  choke_manifold: "choke_manifold",
  mud_pump: "triplex_mud_pump",
  shale_shaker: "shale_shaker",
  mud_pits: "active_mud_pits",
  top_drive: "top_drive_tds11sa",
};
