import type { PetroleumIconName } from "../../components/icons/PetroleumIcon.vue";
import type { CompletionModelKey } from "../../three/models/completion/types";
import type { EquipmentCatalogItem } from "./catalog";

export type DomainFilter = "all" | "drilling" | "completion";
export type InspectorTab = "specs" | "structure";

export interface TreeGroupDef {
  id: string;
  labelKey: string;
  domain: "drilling" | "completion";
  itemIds: string[];
}

export interface RenderedTreeGroup extends TreeGroupDef {
  items: EquipmentCatalogItem[];
  isOpen: boolean;
}

export const COMPLETION_MODEL_KEYS = new Set<string>([
  "wellhead_spool",
  "xmas_tree",
  "prod_choke",
  "permanent_packer",
  "retrievable_packer",
  "slotted_liner",
  "wire_wrapped_screen",
  "swellable_packer",
  "spm_gas_lift",
  "scssv_valve",
  "ssd_sleeve",
  "landing_nipple",
  "mule_shoe",
  "perforating_gun",
  "production_tubing",
  "storm_choke_sscsv",
  "bpv_wellhead_plug",
]);

export const DETAIL_SPEC_KEYS = new Set<string>([
  "equipmentLib.specRows.configuration",
  "equipmentLib.specRows.connectionFamily",
  "equipmentLib.specRows.state",
  "equipmentLib.specRows.confidence",
]);

export function isCompletionModelKey(
  key: string | null
): key is CompletionModelKey {
  return key !== null && COMPLETION_MODEL_KEYS.has(key);
}

export const TREE_GROUPS: TreeGroupDef[] = [
  {
    id: "wellhead-tree",
    labelKey: "equipmentLib.groups.wellheadTree",
    domain: "completion",
    itemIds: ["wellhead-spool", "xmas-tree", "prod-choke-adjustable"],
  },
  {
    id: "packers-tubing",
    labelKey: "equipmentLib.groups.packersTubing",
    domain: "completion",
    itemIds: ["production-packer", "production-tubing"],
  },
  {
    id: "downhole-flow",
    labelKey: "equipmentLib.groups.downholeFlow",
    domain: "completion",
    itemIds: [
      "spm-gas-lift",
      "scssv-valve",
      "ssd-sleeve",
      "landing-nipple-mule",
      "well-safety-barriers",
    ],
  },
  {
    id: "lower-completion",
    labelKey: "equipmentLib.groups.lowerCompletion",
    domain: "completion",
    itemIds: ["slotted-liner", "perforating-gun"],
  },
  {
    id: "drilling-well-control",
    labelKey: "equipmentLib.groups.drillingWellControl",
    domain: "drilling",
    itemIds: [
      "drill-bit",
      "bop-stack",
      "choke-manifold",
      "triplex-mud-pump",
      "shale-shaker",
      "active-mud-pits",
      "top-drive",
      "drill-collar-bha",
    ],
  },
];

export const ITEM_SUBTITLES: Record<string, string> = {
  "drill-bit": "PDC / Tricone Bit",
  "bop-stack": "BOP Stack (10,000 psi)",
  "triplex-mud-pump": "Triplex Mud Pump",
  "shale-shaker": "Linear Shale Shaker",
  "active-mud-pits": "Active Mud Pits & PVT",
  "top-drive": "Top Drive (TDS-115A)",
  "choke-manifold": "Choke Manifold",
  "drill-collar-bha": "HWDP & Drill Collars",
  "wellhead-spool": "Tubing-Head Spool",
  "xmas-tree": "X-mas Tree",
  "prod-choke-adjustable": "Production Choke",
  "production-packer": "Production Packer",
  "slotted-liner": "Slotted Liner & Screen",
  "spm-gas-lift": "SPM — Gas Lift",
  "scssv-valve": "SCSSV / DHSV",
  "ssd-sleeve": "SSD — Sliding Sleeve",
  "landing-nipple-mule": "Nipple (X/XN) & Mule Shoe",
  "perforating-gun": "Hollow-Carrier Gun",
  "production-tubing": "EUE Production Tubing",
  "well-safety-barriers": "SSCSV & BPV Plug",
};

export function getEquipmentIcon(item: EquipmentCatalogItem): PetroleumIconName {
  switch (item.modelKey) {
    case "pdc_bit":
      return "tricone-bit";
    case "bop_stack":
      return "bop-stack";
    case "mud_pump":
      return "pump-spm";
    case "shale_shaker":
      return "shale-shaker";
    case "mud_pits":
      return "mud-pits";
    case "choke_manifold":
      return "choke-manifold";
    case "top_drive":
      return "top-drive";
    case "wellhead_spool":
      return "casing-cement";
    case "xmas_tree":
      return "bop-stack";
    case "prod_choke":
      return "choke-manifold";
    case "permanent_packer":
    case "retrievable_packer":
    case "swellable_packer":
      return "casing-cement";
    case "slotted_liner":
    case "wire_wrapped_screen":
      return "pipe-stand";
    case "spm_gas_lift":
    case "scssv_valve":
    case "ssd_sleeve":
    case "landing_nipple":
    case "mule_shoe":
    case "perforating_gun":
    case "storm_choke_sscsv":
    case "bpv_wellhead_plug":
      return "casing-cement";
    case "production_tubing":
    default:
      return "pipe-stand";
  }
}

export function itemHas2d(item: EquipmentCatalogItem): boolean {
  if (isCompletionModelKey(item.modelKey)) return true;
  return item.subtypes.some((s) => isCompletionModelKey(s.modelKey));
}

export function itemSubtitle(item: EquipmentCatalogItem): string {
  return ITEM_SUBTITLES[item.id] ?? item.name;
}
