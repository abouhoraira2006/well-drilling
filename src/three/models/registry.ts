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

export type Model3DKey =
  | "pdc_bit"
  | "bop_stack"
  | "mud_pump"
  | "shale_shaker"
  | "mud_pits"
  | "choke_manifold"
  | "top_drive";

export interface Model3DFactoryEntry {
  key: Model3DKey;
  label: string;
  create: () => THREE.Group;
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
};

export function createModelByKey(key: Model3DKey): THREE.Group | null {
  const entry = MODEL_3D_REGISTRY[key];
  return entry ? entry.create() : null;
}
