import type { Model3DKey } from "../../three/models/registry";
import { COMPLETION_MODEL_METADATA } from "../../three/models/completion/metadata";
import { TUBING_VARIANTS } from "../../three/models/completion/productionTubing";
import type {
  CompletionModelKey,
  EquipmentModelConfidence,
} from "../../three/models/completion/types";

export type EquipmentLibCategory =
  | "Drill String & Bit"
  | "Well Control"
  | "Mud & Solids Control"
  | "Hoisting & Rotating"
  | "Surface Wellhead & Tree"
  | "Completion & Downhole";

export const EQUIPMENT_CATEGORY_KEYS: Record<EquipmentLibCategory, string> = {
  "Drill String & Bit": "equipmentLib.categories.drillString",
  "Well Control": "equipmentLib.categories.wellControl",
  "Mud & Solids Control": "equipmentLib.categories.mudSolids",
  "Hoisting & Rotating": "equipmentLib.categories.hoistingRotating",
  "Surface Wellhead & Tree": "equipmentLib.categories.wellheadTree",
  "Completion & Downhole": "equipmentLib.categories.completionDownhole",
};

export interface EquipmentSubtype {
  id: string;
  name: string;
  note: string;
  modelKey: Model3DKey | null;
  nameKey?: string;
  noteKey?: string;
}

export interface EquipmentSpecRow {
  keyKey: string;
  valueKey?: string;
  value?: string;
  valueParams?: Record<string, string>;
}

export interface EquipmentCatalogItem {
  id: string;
  name: string;
  category: EquipmentLibCategory;
  description: string;
  specs: Record<string, string>;
  subtypes: EquipmentSubtype[];
  modelKey: Model3DKey | null;
  nameKey?: string;
  descriptionKey?: string;
  sourceLabel?: string;
  sourceKey?: string;
  confidence?: EquipmentModelConfidence;
  specRows?: EquipmentSpecRow[];
  searchAliases?: string[];
}

export const EQUIPMENT_CATEGORIES: EquipmentLibCategory[] = [
  "Drill String & Bit",
  "Well Control",
  "Mud & Solids Control",
  "Hoisting & Rotating",
  "Surface Wellhead & Tree",
  "Completion & Downhole",
];

export function completionSpecRows(
  key: CompletionModelKey,
  variant?: string
): EquipmentSpecRow[] {
  const meta = COMPLETION_MODEL_METADATA[key];
  const tubingVariant =
    key === "production_tubing" && variant ? TUBING_VARIANTS[variant] : undefined;
  const d = tubingVariant
    ? {
        ...meta.referenceDimensions,
        overallLength: tubingVariant.overallLength,
        bodyOd: tubingVariant.bodyOd,
        throughBoreId: tubingVariant.boreId,
        connectionOd: tubingVariant.upsetOd,
        connectionLength: tubingVariant.connectionLength,
        referenceTubingOd: tubingVariant.bodyOd,
      }
    : meta.referenceDimensions;
  const rows: EquipmentSpecRow[] = [
    {
      keyKey: "equipmentLib.specRows.configuration",
      valueKey: meta.configurationKey,
    },
    {
      keyKey: "equipmentLib.specRows.connectionFamily",
      valueKey: meta.connectionFamilyKey,
    },
    {
      keyKey: "equipmentLib.specRows.location",
      valueKey: meta.locationKey,
    },
    {
      keyKey: "equipmentLib.specRows.state",
      valueKey: meta.stateKey,
    },
    {
      keyKey: "equipmentLib.specRows.overallLength",
      valueKey: "equipmentLib.specRows.mmValue",
      valueParams: { v: String(d.overallLength) },
    },
  ];
  if (tubingVariant) {
    rows.push({
      keyKey: "equipmentLib.specRows.wallThickness",
      valueKey: "equipmentLib.specRows.mmValue",
      valueParams: { v: tubingVariant.wallThickness.toFixed(2) },
    });
  }
  if (d.overallWidth !== undefined) {
    rows.push({
      keyKey: "equipmentLib.specRows.overallWidth",
      valueKey: "equipmentLib.specRows.mmValue",
      valueParams: { v: String(d.overallWidth) },
    });
  }
  rows.push(
    {
      keyKey: "equipmentLib.specRows.bodyOd",
      valueKey: "equipmentLib.specRows.diameterValue",
      valueParams: { v: String(d.bodyOd) },
    },
    {
      keyKey: "equipmentLib.specRows.throughBoreId",
      valueKey: "equipmentLib.specRows.diameterValue",
      valueParams: { v: String(d.throughBoreId) },
    },
    {
      keyKey: "equipmentLib.specRows.connectionSize",
      valueKey: "equipmentLib.specRows.connectionValue",
      valueParams: {
        od: String(d.connectionOd),
        len: String(d.connectionLength),
      },
    }
  );
  if (d.referenceCasingId !== undefined) {
    rows.push({
      keyKey: "equipmentLib.specRows.referenceCasingId",
      valueKey: "equipmentLib.specRows.diameterValue",
      valueParams: { v: String(d.referenceCasingId) },
    });
  }
  if (d.referenceOpenHoleId !== undefined) {
    rows.push({
      keyKey: "equipmentLib.specRows.referenceOpenHoleId",
      valueKey: "equipmentLib.specRows.diameterValue",
      valueParams: { v: String(d.referenceOpenHoleId) },
    });
  }
  if (d.referenceTubingOd !== undefined) {
    rows.push({
      keyKey: "equipmentLib.specRows.referenceTubingOd",
      valueKey: "equipmentLib.specRows.diameterValue",
      valueParams: { v: String(d.referenceTubingOd) },
    });
  }
  rows.push({
    keyKey: "equipmentLib.specRows.confidence",
    valueKey: `completionModels.confidence.${meta.confidence}`,
  });
  return rows;
}

const COMPLETION_FALLBACK_NAMES: Record<CompletionModelKey, string> = {
  wellhead_spool: "Tubing-Head Spool & Tubing Hanger (representative)",
  xmas_tree: "Christmas Tree — Surface Production Tree (representative)",
  prod_choke: "Adjustable Production Choke (representative)",
  permanent_packer: "Permanent Sealbore Packer (representative)",
  retrievable_packer:
    "Hydraulic / Shear-Release Retrievable Packer (representative)",
  slotted_liner: "Slotted Liner — Base Pipe (representative)",
  wire_wrapped_screen: "Wire-Wrapped Screen (representative)",
  swellable_packer: "Open-Hole Swellable Packer (representative)",
  spm_gas_lift: "Side-Pocket Mandrel Gas Lift — SPM (representative)",
  scssv_valve: "Surface-Controlled Subsurface Safety Valve — SCSSV / DHSV (representative)",
  ssd_sleeve: "Sliding Side-Door Circulation Sleeve — SSD (representative)",
  landing_nipple: "Landing Nipple (representative)",
  mule_shoe: "Mule Shoe Re-Entry Guide (representative)",
  perforating_gun: "Hollow-Carrier Perforating Gun — 60° Phasing (representative)",
  production_tubing: "Production Tubing — EUE Threaded (representative)",
  storm_choke_sscsv: "Storm Choke — SSCSV Velocity-Actuated Safety Valve (representative)",
  bpv_wellhead_plug: "Back-Pressure Valve — BPV Wellhead Protection Plug (representative)",
};

interface CompletionSubtypeSpec {
  modelKey: CompletionModelKey;
  id: string;
  nameKey?: string;
  noteKey?: string;
}

function completionSubtype({
  modelKey,
  id,
  nameKey,
  noteKey,
}: CompletionSubtypeSpec): EquipmentSubtype {
  const meta = COMPLETION_MODEL_METADATA[modelKey];
  return {
    id,
    name: meta.configurationId,
    note: meta.variants[0] ?? "",
    modelKey,
    nameKey:
      nameKey ?? `${meta.nameKey.replace(/\.name$/, ".variantName")}`,
    noteKey: noteKey ?? `${meta.nameKey.replace(/\.name$/, ".variantNote")}`,
  };
}

function completionCatalogItem(
  modelKey: CompletionModelKey,
  id: string,
  subtypes: CompletionSubtypeSpec[],
  category: EquipmentLibCategory = "Surface Wellhead & Tree",
  searchAliases?: string[]
): EquipmentCatalogItem {
  const meta = COMPLETION_MODEL_METADATA[modelKey];
  return {
    id,
    name: COMPLETION_FALLBACK_NAMES[modelKey],
    category,
    description: meta.sourceLabel,
    specs: {},
    subtypes: subtypes.map(completionSubtype),
    modelKey,
    nameKey: meta.nameKey,
    descriptionKey: meta.summaryKey,
    sourceLabel: meta.sourceLabel,
    sourceKey: meta.sourceKey,
    confidence: meta.confidence,
    specRows: completionSpecRows(modelKey),
    ...(searchAliases ? { searchAliases } : {}),
  };
}

export const EQUIPMENT_CATALOG: EquipmentCatalogItem[] = [
  {
    id: "drill-bit",
    name: "PDC / Tricone Bit",
    nameKey: "equipmentLib.drilling.drillBit.name",
    descriptionKey: "equipmentLib.drilling.drillBit.desc",
    category: "Drill String & Bit",
    description:
      "Primary rock-cutting tool at the bottom of the BHA. PDC bits use fixed tungsten-carbide diamond cutters for high ROP in Hassi Messaoud formations.",
    specs: {
      "Standard Sizes": "17-1/2\", 12-1/4\", 8-1/2\", 6\"",
      "Hydraulic Nozzles": "3x – 6x replaceable TFA jets",
      "Max WOB": "18 – 25 tons",
      "Operating RPM": "60 – 160 RPM",
    },
    subtypes: [
      {
        id: "pdc",
        name: "PDC Fixed-Cutter Bit",
        note: "6 spiral blades with tungsten-carbide PDC cutters and hydraulic jet nozzles.",
        modelKey: "pdc_bit",
      },
      {
        id: "tricone",
        name: "Roller Cone (Tricone) Bit",
        note: "Placeholder variant for hard interbedded formations (3D mesh upcoming).",
        modelKey: null,
      },
    ],
    modelKey: "pdc_bit",
    searchAliases: ["PDC", "Tricone", "Bit", "Drill Bit"],
  },
  {
    id: "bop-stack",
    name: "BOP Stack (10,000 psi)",
    nameKey: "equipmentLib.drilling.bopStack.name",
    descriptionKey: "equipmentLib.drilling.bopStack.desc",
    category: "Well Control",
    description:
      "High-pressure wellhead safety stack mounted beneath the rig floor to seal the wellbore during kick and IWCF shut-in operations.",
    specs: {
      "Working Pressure": "10,000 psi (690 bar)",
      "Bore Size": "13-5/8\" API 16A",
      "Actuation": "Koomey Hydraulic 3,000 psi",
      "Components": "Annular + Pipe Rams + Blind/Shear Rams",
    },
    subtypes: [
      {
        id: "annular",
        name: "Annular Preventer",
        note: "Elastomeric doughnut packing element sealing around any pipe size or open hole.",
        modelKey: "bop_stack",
      },
      {
        id: "pipe-rams",
        name: "Pipe Rams",
        note: "Opposing hydraulic rams machined to seal tightly around specific drill pipe OD.",
        modelKey: "bop_stack",
      },
      {
        id: "shear-rams",
        name: "Blind / Shear Rams",
        note: "Emergency high-force blades capable of shearing drill pipe and sealing the well.",
        modelKey: "bop_stack",
      },
    ],
    modelKey: "bop_stack",
    searchAliases: ["BOP", "Blowout Preventer", "Annular", "Pipe Rams", "Shear Rams"],
  },
  {
    id: "triplex-mud-pump",
    name: "Triplex Mud Pump (1,600 HP)",
    nameKey: "equipmentLib.drilling.mudPump.name",
    descriptionKey: "equipmentLib.drilling.mudPump.desc",
    category: "Mud & Solids Control",
    description:
      "Positive-displacement 3-cylinder reciprocating pump delivering high-pressure drilling fluid down the standpipe and drill string.",
    specs: {
      "Max Pressure": "345 bar (5,000 psi)",
      "Output per Stroke": "14.5 – 18.2 L/stroke",
      "Max Speed": "130 SPM",
      "Pulsation Control": "Nitrogen-charged Spherical Dampener",
    },
    subtypes: [
      {
        id: "triplex",
        name: "Single-Acting Triplex",
        note: "3 parallel liners with 120° crank phase offset and spherical discharge dampener.",
        modelKey: "mud_pump",
      },
    ],
    modelKey: "mud_pump",
    searchAliases: ["Triplex", "Mud Pump", "SPM"],
  },
  {
    id: "shale-shaker",
    name: "Shale Shaker",
    nameKey: "equipmentLib.drilling.shaleShaker.name",
    descriptionKey: "equipmentLib.drilling.shaleShaker.desc",
    category: "Mud & Solids Control",
    description:
      "Primary solids-control unit separating drilled cuttings from returning drilling mud using inclined vibrating API screens.",
    specs: {
      "Screen Mesh": "API 140 – API 200",
      "G-Force": "6.5 – 7.5 G linear motion",
      "Mounting": "4x helical coil isolation springs",
      "Capacity": "Up to 3,200 L/min",
    },
    subtypes: [
      {
        id: "linear",
        name: "Twin-Motor Linear Deck",
        note: "Inclined basket mounted on coil springs with twin eccentric vibrator motors.",
        modelKey: "shale_shaker",
      },
    ],
    modelKey: "shale_shaker",
    searchAliases: ["Shale Shaker", "Solids Control"],
  },
  {
    id: "active-mud-pits",
    name: "Active Mud Pits & Agitators",
    nameKey: "equipmentLib.drilling.mudPits.name",
    descriptionKey: "equipmentLib.drilling.mudPits.desc",
    category: "Mud & Solids Control",
    description:
      "Multi-compartment steel mud tanks equipped with vertical impeller agitators to maintain uniform mud weight and prevent barite sag.",
    specs: {
      "Total Active Volume": "120 m³",
      "Agitators": "4x 15 kW vertical shaft impellers",
      "Monitoring": "Ultrasonic Pit Volume Totalizer (PVT)",
      "Kick Threshold": "±0.5 m³ Pit Gain alarm",
    },
    subtypes: [
      {
        id: "active-tank",
        name: "4-Agitator Active Tank",
        note: "Cutaway tank showing live fluid level and submerged agitator shafts.",
        modelKey: "mud_pits",
      },
    ],
    modelKey: "mud_pits",
    searchAliases: ["Mud Pits", "PVT", "Agitator"],
  },
  {
    id: "top-drive",
    name: "Top Drive (TDS-115A)",
    nameKey: "equipmentLib.drilling.topDrive.name",
    descriptionKey: "equipmentLib.drilling.topDrive.desc",
    category: "Hoisting & Rotating",
    description:
      "Hydraulic/AC motor assembly suspended from the traveling block, providing continuous drill string rotation and mud circulation.",
    specs: {
      "Hoisting Capacity": "500 tons",
      "Continuous Torque": "51 kN·m",
      "Max Speed": "220 RPM",
      "Swivel Rating": "7,500 psi",
    },
    subtypes: [
      {
        id: "tds-115",
        name: "TDS-115A Electric",
        note: "Includes traveling block, elevator bails, cooling fins, and quill.",
        modelKey: "top_drive",
      },
    ],
    modelKey: "top_drive",
    searchAliases: ["Top Drive", "TDS", "TDS-115A"],
  },
  {
    id: "choke-manifold",
    name: "Choke Manifold",
    nameKey: "equipmentLib.drilling.chokeManifold.name",
    descriptionKey: "equipmentLib.drilling.chokeManifold.desc",
    category: "Well Control",
    description:
      "High-pressure valve and adjustable choke assembly used to apply controlled backpressure during well-control circulations.",
    specs: {
      "Working Pressure": "10,000 psi",
      "Chokes": "2x Hydraulic Remote + 2x Manual",
      "Buffer Chamber": "Wear-resistant target tee",
    },
    subtypes: [
      {
        id: "remote-choke",
        name: "10K Dual-Choke Skid",
        note: "Skid-mounted manifold with buffer chamber and handwheel isolation valves.",
        modelKey: "choke_manifold",
      },
    ],
    modelKey: "choke_manifold",
    searchAliases: ["Choke Manifold", "Well Control", "Choke"],
  },
  {
    id: "drill-collar-bha",
    name: "HWDP & Drill Collars",
    nameKey: "equipmentLib.drilling.drillCollar.name",
    descriptionKey: "equipmentLib.drilling.drillCollar.desc",
    category: "Drill String & Bit",
    description:
      "Thick-walled tubulars providing weight on bit (WOB) and borehole directional stiffness.",
    specs: {
      "OD Range": "6-1/2\" – 8\" Spiral Collar",
      "Material": "AISI 4145H Modified Steel",
      "Connection": "NC50 / 6-5/8\" Reg",
    },
    subtypes: [],
    modelKey: null,
    searchAliases: ["HWDP", "Drill Collar", "BHA"],
  },
  completionCatalogItem("wellhead_spool", "wellhead-spool", [
    { modelKey: "wellhead_spool", id: "single-hanger-two-outlets" },
  ]),
  completionCatalogItem("xmas_tree", "xmas-tree", [
    { modelKey: "xmas_tree", id: "conventional-vertical-manual-hydraulic" },
  ]),
  completionCatalogItem("prod_choke", "prod-choke-adjustable", [
    { modelKey: "prod_choke", id: "adjustable-needle-angle" },
  ]),
  {
    id: "production-packer",
    name: "Production Packer (Permanent / Retrievable / Swellable)",
    category: "Completion & Downhole",
    description:
      "Representative production and isolation packer family with three selectable variants: hydraulic-set sealbore permanent packer, hydraulic-set shear-release retrievable packer, and passive oil-swellable open-hole packer.",
    specs: {},
    subtypes: [
      completionSubtype({
        modelKey: "permanent_packer",
        id: "permanent-packer",
        nameKey: "completionModels.production_packer.permanentName",
        noteKey: "completionModels.permanent_packer.variantNote",
      }),
      completionSubtype({
        modelKey: "retrievable_packer",
        id: "retrievable-packer",
        nameKey: "completionModels.production_packer.retrievableName",
        noteKey: "completionModels.retrievable_packer.variantNote",
      }),
      completionSubtype({
        modelKey: "swellable_packer",
        id: "swellable-packer",
        nameKey: "completionModels.production_packer.swellableName",
        noteKey: "completionModels.swellable_packer.variantNote",
      }),
    ],
    modelKey: "permanent_packer",
    nameKey: "completionModels.production_packer.name",
    descriptionKey: "completionModels.production_packer.summary",
    sourceLabel:
      "Representative educational production packer family assembled from generic packer principles; no manufacturer drawing or product was used.",
    sourceKey: "completionModels.production_packer.source",
    confidence: "representative",
    specRows: completionSpecRows("permanent_packer"),
  },
  completionCatalogItem(
    "slotted_liner",
    "slotted-liner",
    [
      { modelKey: "slotted_liner", id: "base-slotted-liner" },
      { modelKey: "wire_wrapped_screen", id: "wire-wrapped-screen" },
    ],
    "Completion & Downhole",
    ["Screen", "Sand Control", "Liner", "Slotted", "Wire Wrap"]
  ),
  completionCatalogItem(
    "spm_gas_lift",
    "spm-gas-lift",
    [{ modelKey: "spm_gas_lift", id: "eccentric-side-pocket-mandrel" }],
    "Completion & Downhole",
    ["SPM", "Side Pocket Mandrel", "Gas Lift", "Mandrel", "GLM", "Gas-Lift Valve"]
  ),
  completionCatalogItem(
    "scssv_valve",
    "scssv-valve",
    [{ modelKey: "scssv_valve", id: "tubing-retrievable-flapper" }],
    "Completion & Downhole",
    ["SCSSV", "DHSV", "Safety Valve", "Flapper", "Fail Safe", "Surface Controlled"]
  ),
  completionCatalogItem(
    "ssd_sleeve",
    "ssd-sleeve",
    [{ modelKey: "ssd_sleeve", id: "sliding-side-door-open" }],
    "Completion & Downhole",
    ["SSD", "Sliding Sleeve", "Circulation Sleeve", "Side Door", "SSD Sleeve"]
  ),
  {
    id: "landing-nipple-mule",
    name: "Landing Nipple & Mule Shoe (representative)",
    category: "Completion & Downhole",
    description:
      "Representative lower-completion accessory family with two selectable variants: landing nipple with a single illustrative lock profile, and mule shoe wireline re-entry guide with a beveled lead-in nose.",
    specs: {},
    subtypes: [
      completionSubtype({
        modelKey: "landing_nipple",
        id: "landing-nipple",
        nameKey: "completionModels.landing_nipple.name",
        noteKey: "completionModels.landing_nipple.variantNote",
      }),
      completionSubtype({
        modelKey: "mule_shoe",
        id: "mule-shoe",
        nameKey: "completionModels.mule_shoe.name",
        noteKey: "completionModels.mule_shoe.variantNote",
      }),
    ],
    modelKey: "landing_nipple",
    nameKey: "completionModels.landing_nipple_mule.name",
    descriptionKey: "completionModels.landing_nipple_mule.summary",
    sourceLabel:
      "Representative educational lower-completion accessories; no manufacturer drawing, universal wireline profile, or fixed bevel angle was used.",
    sourceKey: "completionModels.landing_nipple_mule.source",
    confidence: "representative",
    specRows: completionSpecRows("landing_nipple"),
    searchAliases: [
      "Nipple",
      "Landing Nipple",
      "Mule Shoe",
      "Mule",
      "Re-entry Guide",
      "No-go",
      "X",
      "XN",
      "X-profile",
    ],
  },
  {
    id: "production-tubing",
    name: "Production Tubing (EUE)",
    category: "Completion & Downhole",
    description:
      "Representative EUE threaded production tubing with four selectable API nominal OD sizes (2-3/8\", 2-7/8\", 3-1/2\", 4-1/2\").",
    specs: {},
    subtypes: [
      {
        id: '2-3/8"',
        name: '2-3/8" OD (60.3 mm)',
        note: "Nominal 2-3/8\" EUE tubing with representative wall thickness (4.65 mm).",
        modelKey: "production_tubing",
        nameKey: "completionModels.production_tubing.variants.v238Name",
        noteKey: "completionModels.production_tubing.variants.v238Note",
      },
      {
        id: '2-7/8"',
        name: '2-7/8" OD (73.0 mm)',
        note: "Nominal 2-7/8\" EUE tubing with representative wall thickness (5.51 mm).",
        modelKey: "production_tubing",
        nameKey: "completionModels.production_tubing.variants.v278Name",
        noteKey: "completionModels.production_tubing.variants.v278Note",
      },
      {
        id: '3-1/2"',
        name: '3-1/2" OD (88.9 mm)',
        note: "Nominal 3-1/2\" EUE tubing with representative wall thickness (6.45 mm).",
        modelKey: "production_tubing",
        nameKey: "completionModels.production_tubing.variants.v312Name",
        noteKey: "completionModels.production_tubing.variants.v312Note",
      },
      {
        id: '4-1/2"',
        name: '4-1/2" OD (114.3 mm)',
        note: "Nominal 4-1/2\" EUE tubing with representative wall thickness (7.01 mm).",
        modelKey: "production_tubing",
        nameKey: "completionModels.production_tubing.variants.v412Name",
        noteKey: "completionModels.production_tubing.variants.v412Note",
      },
    ],
    modelKey: "production_tubing",
    nameKey: "completionModels.production_tubing.name",
    descriptionKey: "completionModels.production_tubing.summary",
    sourceLabel: COMPLETION_MODEL_METADATA.production_tubing.sourceLabel,
    sourceKey: "completionModels.production_tubing.source",
    confidence: "representative",
    specRows: completionSpecRows("production_tubing", '2-3/8"'),
    searchAliases: [
      "Tubing",
      "Production Tubing",
      "EUE",
      "2-3/8",
      "2-7/8",
      "3-1/2",
      "4-1/2",
    ],
  },
  {
    id: "well-safety-barriers",
    name: "Storm Choke (SSCSV) & BPV — Well Safety Barriers",
    category: "Completion & Downhole",
    description:
      "Grouped well and wellhead blowout protection barriers with two selectable submodels: velocity-actuated Storm Choke (SSCSV) and Tubing Hanger Back-Pressure Valve (BPV).",
    specs: {},
    subtypes: [
      completionSubtype({
        modelKey: "storm_choke_sscsv",
        id: "storm-choke-sscsv",
        nameKey: "completionModels.storm_choke_sscsv.variantName",
        noteKey: "completionModels.storm_choke_sscsv.variantNote",
      }),
      completionSubtype({
        modelKey: "bpv_wellhead_plug",
        id: "bpv-wellhead-plug",
        nameKey: "completionModels.bpv_wellhead_plug.variantName",
        noteKey: "completionModels.bpv_wellhead_plug.variantNote",
      }),
    ],
    modelKey: "storm_choke_sscsv",
    nameKey: "completionModels.well_safety_barriers.name",
    descriptionKey: "completionModels.well_safety_barriers.summary",
    sourceLabel:
      "Representative educational well and wellhead safety barrier family; no manufacturer drawing or pressure rating is claimed.",
    sourceKey: "completionModels.well_safety_barriers.source",
    confidence: "representative",
    specRows: completionSpecRows("storm_choke_sscsv"),
    searchAliases: [
      "Storm Choke",
      "SSCSV",
      "BPV",
      "Back-Pressure Valve",
      "Wellhead Plug",
      "Safety Barrier",
      "Blowout",
    ],
  },
  completionCatalogItem(
    "perforating_gun",
    "perforating-gun",
    [{ modelKey: "perforating_gun", id: "hollow-carrier-60deg-phasing" }],
    "Completion & Downhole",
    ["Perforating Gun", "Perf Gun", "Hollow Carrier", "Perforation", "TCP", "60°", "Phasing", "Shaped Charge"]
  ),
];
