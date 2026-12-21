import * as THREE from "three";
import { createRigMaterials } from "./shared";
import { createDrillBitPreviewGroup } from "./drillBit";
import { createBopStackOnly, createChokeManifoldMesh } from "./bopStack";
import {
  createMudPitsUnit,
  createShaleShakerUnit,
  createTriplexPumpUnit,
} from "./mudSystem";
import { createTopDriveMesh } from "./rigFloor";
import { createWellheadSpool } from "./completion/wellheadSpool";
import { createXmasTree } from "./completion/xmasTree";
import { createProdChoke } from "./completion/prodChoke";
import { createPermanentPacker } from "./completion/permanentPacker";
import { createRetrievablePacker } from "./completion/retrievablePacker";
import { createSlottedLiner } from "./completion/slottedLiner";
import { createWireWrappedScreen } from "./completion/wireWrappedScreen";
import { createSwellablePacker } from "./completion/swellablePacker";
import { createSpmGasLift } from "./completion/spmGasLift";
import { createScssvValve } from "./completion/scssvValve";
import { createSsdSleeve } from "./completion/ssdSleeve";
import { createLandingNipple, createMuleShoe } from "./completion/landingNippleMule";
import { createPerforatingGun } from "./completion/perforatingGun";
import { createProductionTubing } from "./completion/productionTubing";
import { createStormChokeSscsv } from "./completion/stormChokeSscsv";
import { createBpvWellheadPlug } from "./completion/bpvWellheadPlug";

export type Model3DKey =
  | "pdc_bit"
  | "bop_stack"
  | "mud_pump"
  | "shale_shaker"
  | "mud_pits"
  | "choke_manifold"
  | "top_drive"
  | "wellhead_spool"
  | "xmas_tree"
  | "prod_choke"
  | "permanent_packer"
  | "retrievable_packer"
  | "slotted_liner"
  | "wire_wrapped_screen"
  | "swellable_packer"
  | "spm_gas_lift"
  | "scssv_valve"
  | "ssd_sleeve"
  | "landing_nipple"
  | "mule_shoe"
  | "perforating_gun"
  | "production_tubing"
  | "storm_choke_sscsv"
  | "bpv_wellhead_plug";

export interface Model3DFactoryEntry {
  key: Model3DKey;
  label: string;
  create: (variant?: string) => THREE.Group;
  defaultDistance: number;
}

function centerGroupAtOrigin(group: THREE.Group): THREE.Group {
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  box.getCenter(center);
  group.position.sub(center);
  const wrapper = new THREE.Group();
  wrapper.add(group);
  return wrapper;
}

export const MODEL_3D_REGISTRY: Record<Model3DKey, Model3DFactoryEntry> = {
  pdc_bit: {
    key: "pdc_bit",
    label: "PDC Drill Bit",
    defaultDistance: 3.4,
    create: () => centerGroupAtOrigin(createDrillBitPreviewGroup(1.8)),
  },
  bop_stack: {
    key: "bop_stack",
    label: "10,000 psi BOP Stack",
    defaultDistance: 5.5,
    create: () => {
      const mats = createRigMaterials();
      return centerGroupAtOrigin(createBopStackOnly(mats).group);
    },
  },
  mud_pump: {
    key: "mud_pump",
    label: "Triplex Mud Pump",
    defaultDistance: 5.0,
    create: () => {
      const mats = createRigMaterials();
      return centerGroupAtOrigin(createTriplexPumpUnit(mats).group);
    },
  },
  shale_shaker: {
    key: "shale_shaker",
    label: "Linear Motion Shale Shaker",
    defaultDistance: 4.5,
    create: () => {
      const mats = createRigMaterials();
      return centerGroupAtOrigin(createShaleShakerUnit(mats).group);
    },
  },
  mud_pits: {
    key: "mud_pits",
    label: "Active Mud Pits & Agitators",
    defaultDistance: 6.2,
    create: () => {
      const mats = createRigMaterials();
      return centerGroupAtOrigin(createMudPitsUnit(mats).group);
    },
  },
  choke_manifold: {
    key: "choke_manifold",
    label: "Choke Manifold Skid",
    defaultDistance: 4.2,
    create: () => {
      const mats = createRigMaterials();
      return centerGroupAtOrigin(createChokeManifoldMesh(mats));
    },
  },
  top_drive: {
    key: "top_drive",
    label: "Top Drive (TDS-115A)",
    defaultDistance: 4.2,
    create: () => {
      const mats = createRigMaterials();
      return centerGroupAtOrigin(createTopDriveMesh(mats));
    },
  },
  wellhead_spool: {
    key: "wellhead_spool",
    label: "Tubing-Head Spool & Tubing Hanger",
    defaultDistance: 4.2,
    create: () => centerGroupAtOrigin(createWellheadSpool()),
  },
  xmas_tree: {
    key: "xmas_tree",
    label: "Surface Production Tree (Christmas Tree)",
    defaultDistance: 4.4,
    create: () => centerGroupAtOrigin(createXmasTree()),
  },
  prod_choke: {
    key: "prod_choke",
    label: "Adjustable Production Choke",
    defaultDistance: 3.6,
    create: () => centerGroupAtOrigin(createProdChoke()),
  },
  permanent_packer: {
    key: "permanent_packer",
    label: "Hydraulic-Set Seal-Bore Permanent Packer",
    defaultDistance: 4.0,
    create: () => centerGroupAtOrigin(createPermanentPacker()),
  },
  retrievable_packer: {
    key: "retrievable_packer",
    label: "Hydraulic-Set Shear-Release Retrievable Packer",
    defaultDistance: 4.0,
    create: () => centerGroupAtOrigin(createRetrievablePacker()),
  },
  slotted_liner: {
    key: "slotted_liner",
    label: "Slotted Liner (Base Pipe)",
    defaultDistance: 3.8,
    create: () => centerGroupAtOrigin(createSlottedLiner()),
  },
  wire_wrapped_screen: {
    key: "wire_wrapped_screen",
    label: "Wire-Wrapped Screen",
    defaultDistance: 3.8,
    create: () => centerGroupAtOrigin(createWireWrappedScreen()),
  },
  swellable_packer: {
    key: "swellable_packer",
    label: "Oil-Swellable Open-Hole Packer",
    defaultDistance: 3.8,
    create: () => centerGroupAtOrigin(createSwellablePacker()),
  },
  spm_gas_lift: {
    key: "spm_gas_lift",
    label: "Side-Pocket Mandrel Gas Lift (SPM)",
    defaultDistance: 4.0,
    create: () => centerGroupAtOrigin(createSpmGasLift()),
  },
  scssv_valve: {
    key: "scssv_valve",
    label: "Surface-Controlled Subsurface Safety Valve (SCSSV)",
    defaultDistance: 4.0,
    create: () => centerGroupAtOrigin(createScssvValve()),
  },
  ssd_sleeve: {
    key: "ssd_sleeve",
    label: "Sliding Side-Door Circulation Sleeve (SSD)",
    defaultDistance: 3.8,
    create: () => centerGroupAtOrigin(createSsdSleeve()),
  },
  landing_nipple: {
    key: "landing_nipple",
    label: "Landing Nipple",
    defaultDistance: 3.6,
    create: () => centerGroupAtOrigin(createLandingNipple()),
  },
  mule_shoe: {
    key: "mule_shoe",
    label: "Mule Shoe Re-Entry Guide",
    defaultDistance: 3.4,
    create: () => centerGroupAtOrigin(createMuleShoe()),
  },
  perforating_gun: {
    key: "perforating_gun",
    label: "Hollow-Carrier Perforating Gun (60° Phasing)",
    defaultDistance: 4.2,
    create: () => centerGroupAtOrigin(createPerforatingGun()),
  },
  production_tubing: {
    key: "production_tubing",
    label: "Production Tubing (EUE Threaded)",
    defaultDistance: 4.0,
    create: (variant?: string) => centerGroupAtOrigin(createProductionTubing(variant)),
  },
  storm_choke_sscsv: {
    key: "storm_choke_sscsv",
    label: "Storm Choke (SSCSV)",
    defaultDistance: 3.8,
    create: () => centerGroupAtOrigin(createStormChokeSscsv()),
  },
  bpv_wellhead_plug: {
    key: "bpv_wellhead_plug",
    label: "Back-Pressure Valve (BPV) Wellhead Plug",
    defaultDistance: 3.2,
    create: () => centerGroupAtOrigin(createBpvWellheadPlug()),
  },
};

export function createModelByKey(key: Model3DKey, variant?: string): THREE.Group | null {
  const entry = MODEL_3D_REGISTRY[key];
  return entry ? entry.create(variant) : null;
}
