import type { CompletionSlotType } from "../../types/completion";
import { EQUIPMENT_CATALOG } from "../equipment-library/catalog";

export type PaletteGroup =
  | "wellhead"
  | "tubing"
  | "safety"
  | "accessory"
  | "packer"
  | "lower";

export interface CompletionPaletteEntry {
  id: string;
  catalogId: string;
  subtypeId: string | null;
  modelKey: string;
  variant: string | null;
  shortCode: string;
  primarySlot: CompletionSlotType;
  allowedSlots: CompletionSlotType[];
  defaultOdMm: number;
  labelKey: string;
  aliases: string[];
  group: PaletteGroup;
  groupKey: string;
}

export interface TubingSizeOption {
  size: string;
  odMm: number;
  labelKey: string;
}

export const TUBING_SIZE_OPTIONS: TubingSizeOption[] = [
  { size: '2-3/8"', odMm: 60.3, labelKey: "completion.palette.tubing238" },
  { size: '2-7/8"', odMm: 73.0, labelKey: "completion.palette.tubing278" },
  { size: '3-1/2"', odMm: 88.9, labelKey: "completion.palette.tubing312" },
  { size: '4-1/2"', odMm: 114.3, labelKey: "completion.palette.tubing412" },
];

/** Top-to-bottom slot order used by the 2D schematic and procedure guide. */
export const COMPLETION_SLOT_ORDER: CompletionSlotType[] = [
  "wellhead_tree",
  "tubing",
  "safety_valve",
  "downhole_accessory",
  "packer",
  "lower_completion",
];

export const SLOT_LABEL_KEYS: Record<CompletionSlotType, string> = {
  wellhead_tree: "completion.slots.wellhead_tree",
  tubing: "completion.slots.tubing",
  safety_valve: "completion.slots.safety_valve",
  downhole_accessory: "completion.slots.downhole_accessory",
  packer: "completion.slots.packer",
  lower_completion: "completion.slots.lower_completion",
};

const GROUP_KEYS: Record<PaletteGroup, string> = {
  wellhead: "completion.palette.groupWellhead",
  tubing: "completion.palette.groupTubing",
  safety: "completion.palette.groupSafety",
  accessory: "completion.palette.groupAccessory",
  packer: "completion.palette.groupPacker",
  lower: "completion.palette.groupLower",
};

interface PaletteDef {
  modelKey: string;
  variant?: string;
  shortCode: string;
  labelKey: string;
  primarySlot: CompletionSlotType;
  extraSlots?: CompletionSlotType[];
  defaultOdMm: number;
  aliases: string[];
  group: PaletteGroup;
}

/** All model keys are mirrored in the Rust VALID_COMPLETION_MODEL_KEYS contract.
 *  Ordered Bottom-Up: 1. Lower Completion -> 2. Packer -> 3. Downhole Accessories -> 4. Safety Valves -> 5. Surface Wellhead. */
const PALETTE_DEFS: PaletteDef[] = [
  {
    modelKey: "slotted_liner",
    shortCode: "Slotted Liner",
    labelKey: "completion.palette.slotted_liner",
    primarySlot: "lower_completion",
    defaultOdMm: 127.0,
    aliases: ["Slotted Liner", "Liner", "Screen", "Sand Control", "Slotted"],
    group: "lower",
  },
  {
    modelKey: "wire_wrapped_screen",
    shortCode: "Wire-Wrapped Screen",
    labelKey: "completion.palette.wire_wrapped_screen",
    primarySlot: "lower_completion",
    defaultOdMm: 127.0,
    aliases: ["Wire-Wrapped Screen", "Screen", "Sand Control", "Wire Wrap"],
    group: "lower",
  },
  {
    modelKey: "perforating_gun",
    shortCode: "Perf Gun (TCP)",
    labelKey: "completion.palette.perforating_gun",
    primarySlot: "lower_completion",
    defaultOdMm: 95.0,
    aliases: ["Perforating Gun", "Perf Gun", "Perforation", "TCP", "Hollow Carrier", "60°"],
    group: "lower",
  },
  {
    modelKey: "mule_shoe",
    shortCode: "Mule Shoe",
    labelKey: "completion.palette.mule_shoe",
    primarySlot: "lower_completion",
    extraSlots: ["downhole_accessory"],
    defaultOdMm: 114.3,
    aliases: ["Mule Shoe", "Re-entry Guide", "Guide Shoe"],
    group: "lower",
  },
  {
    modelKey: "permanent_packer",
    shortCode: "Permanent Packer",
    labelKey: "completion.palette.permanent_packer",
    primarySlot: "packer",
    defaultOdMm: 142.0,
    aliases: ["Packer", "Permanent Packer", "Sealbore Packer", "Production Packer"],
    group: "packer",
  },
  {
    modelKey: "retrievable_packer",
    shortCode: "Retrievable Packer",
    labelKey: "completion.palette.retrievable_packer",
    primarySlot: "packer",
    defaultOdMm: 142.0,
    aliases: ["Packer", "Retrievable Packer", "Shear-Release Packer"],
    group: "packer",
  },
  {
    modelKey: "swellable_packer",
    shortCode: "Swellable Packer",
    labelKey: "completion.palette.swellable_packer",
    primarySlot: "packer",
    defaultOdMm: 142.0,
    aliases: ["Packer", "Swellable Packer", "Open-Hole Swellable Packer", "Swell"],
    group: "packer",
  },
  {
    modelKey: "landing_nipple",
    variant: "XN",
    shortCode: "XN Nipple",
    labelKey: "completion.palette.landing_nipple_xn",
    primarySlot: "downhole_accessory",
    extraSlots: ["lower_completion"],
    defaultOdMm: 114.3,
    aliases: ["Landing Nipple", "Nipple", "XN", "No-Go", "Wireline Profile"],
    group: "accessory",
  },
  {
    modelKey: "landing_nipple",
    variant: "X",
    shortCode: "X Nipple",
    labelKey: "completion.palette.landing_nipple_x",
    primarySlot: "downhole_accessory",
    defaultOdMm: 114.3,
    aliases: ["Landing Nipple", "Nipple", "X", "Selective", "Wireline Profile"],
    group: "accessory",
  },
  {
    modelKey: "ssd_sleeve",
    shortCode: "SSD",
    labelKey: "completion.palette.ssd_sleeve",
    primarySlot: "downhole_accessory",
    defaultOdMm: 114.3,
    aliases: ["SSD", "SSD Sleeve", "Sliding Sleeve", "Sliding Side-Door", "Circulation Sleeve"],
    group: "accessory",
  },
  {
    modelKey: "spm_gas_lift",
    shortCode: "SPM",
    labelKey: "completion.palette.spm_gas_lift",
    primarySlot: "downhole_accessory",
    defaultOdMm: 114.3,
    aliases: ["SPM", "Side Pocket Mandrel", "Gas Lift", "GLM", "Gas-Lift Valve"],
    group: "accessory",
  },
  {
    modelKey: "scssv_valve",
    shortCode: "SCSSV / DHSV",
    labelKey: "completion.palette.scssv_valve",
    primarySlot: "safety_valve",
    defaultOdMm: 114.3,
    aliases: ["SCSSV", "DHSV", "Safety Valve", "Flapper", "Surface Controlled"],
    group: "safety",
  },
  {
    modelKey: "storm_choke_sscsv",
    shortCode: "SSCSV",
    labelKey: "completion.palette.storm_choke_sscsv",
    primarySlot: "safety_valve",
    defaultOdMm: 114.3,
    aliases: ["SSCSV", "Storm Choke", "Velocity Safety Valve"],
    group: "safety",
  },
  {
    modelKey: "wellhead_spool",
    shortCode: "Tubing Head",
    labelKey: "completion.palette.wellhead_spool",
    primarySlot: "wellhead_tree",
    defaultOdMm: 346,
    aliases: ["Wellhead Spool", "Tubing Head", "Tubing Hanger", "Spool"],
    group: "wellhead",
  },
  {
    modelKey: "xmas_tree",
    shortCode: "X-mas Tree",
    labelKey: "completion.palette.xmas_tree",
    primarySlot: "wellhead_tree",
    defaultOdMm: 346,
    aliases: ["X-mas Tree", "Christmas Tree", "Tree", "Wellhead", "Surface"],
    group: "wellhead",
  },
  {
    modelKey: "prod_choke",
    shortCode: "Choke",
    labelKey: "completion.palette.prod_choke",
    primarySlot: "wellhead_tree",
    defaultOdMm: 346,
    aliases: ["Choke", "Production Choke", "Adjustable Choke", "Needle"],
    group: "wellhead",
  },
  {
    modelKey: "bpv_wellhead_plug",
    shortCode: "BPV",
    labelKey: "completion.palette.bpv_wellhead_plug",
    primarySlot: "wellhead_tree",
    defaultOdMm: 114.3,
    aliases: ["BPV", "Back-Pressure Valve", "Wellhead Plug", "Check Plug"],
    group: "wellhead",
  },
];

/** Resolve the existing catalog ID and subtype ID for provenance and search aliases. */
function resolveCatalogSource(modelKey: string, variant: string | null) {
  for (const item of EQUIPMENT_CATALOG) {
    if (item.modelKey === modelKey && !variant) {
      return { catalogId: item.id, subtypeId: item.subtypes[0]?.id ?? null, aliases: item.searchAliases ?? [] };
    }
    const sub = item.subtypes.find((s) => s.modelKey === modelKey && s.id === variant);
    if (sub) {
      return { catalogId: item.id, subtypeId: sub.id, aliases: item.searchAliases ?? [] };
    }
    if (item.modelKey === modelKey && !sub && variant) {
      return { catalogId: item.id, subtypeId: variant, aliases: item.searchAliases ?? [] };
    }
  }
  return { catalogId: "", subtypeId: null, aliases: [] as string[] };
}

export const COMPLETION_PALETTE: CompletionPaletteEntry[] = PALETTE_DEFS.map((def) => {
  const source = resolveCatalogSource(def.modelKey, def.variant ?? null);
  return {
    id: `${def.modelKey}::${def.variant ?? "base"}`,
    catalogId: source.catalogId,
    subtypeId: source.subtypeId,
    modelKey: def.modelKey,
    variant: def.variant ?? null,
    shortCode: def.shortCode,
    primarySlot: def.primarySlot,
    allowedSlots: [def.primarySlot, ...(def.extraSlots ?? [])],
    defaultOdMm: def.defaultOdMm,
    labelKey: def.labelKey,
    aliases: Array.from(new Set([...def.aliases, ...source.aliases])),
    group: def.group,
    groupKey: GROUP_KEYS[def.group],
  };
});

export const PALETTE_GROUPS: PaletteGroup[] = [
  "lower",
  "packer",
  "accessory",
  "safety",
  "wellhead",
];

export function findPaletteEntry(
  modelKey: string,
  variant: string | null = null
): CompletionPaletteEntry | undefined {
  return COMPLETION_PALETTE.find(
    (e) => e.modelKey === modelKey && e.variant === variant
  ) ?? COMPLETION_PALETTE.find((e) => e.modelKey === modelKey);
}

export function paletteVariantsForModel(modelKey: string): CompletionPaletteEntry[] {
  return COMPLETION_PALETTE.filter((e) => e.modelKey === modelKey);
}

export function isSlotCompatible(
  entry: CompletionPaletteEntry | null,
  slot: CompletionSlotType
): boolean {
  return Boolean(entry && entry.allowedSlots.includes(slot));
}

export function defaultDepthForSlot(
  slot: CompletionSlotType,
  targetDepthM: number
): number {
  switch (slot) {
    case "wellhead_tree":
      return 0;
    case "safety_valve":
      return Math.min(180, Math.max(60, targetDepthM * 0.06));
    case "tubing":
      return Math.round(targetDepthM * 0.45);
    case "downhole_accessory":
      return Math.round(targetDepthM * 0.55);
    case "packer":
      return Math.max(1, targetDepthM - 200);
    case "lower_completion":
      return Math.max(1, targetDepthM - 100);
  }
}
