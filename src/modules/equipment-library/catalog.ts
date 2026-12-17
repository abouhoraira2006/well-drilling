import type { Model3DKey } from "../../three/models/registry";

export type EquipmentLibCategory =
  | "Drill String & Bit"
  | "Well Control"
  | "Mud & Solids Control"
  | "Hoisting & Rotating";

export interface EquipmentSubtype {
  id: string;
  name: string;
  note: string;
  modelKey: Model3DKey | null;
}

export interface EquipmentCatalogItem {
  id: string;
  name: string;
  category: EquipmentLibCategory;
  description: string;
  specs: Record<string, string>;
  subtypes: EquipmentSubtype[];
  modelKey: Model3DKey | null;
}

export const EQUIPMENT_CATEGORIES: EquipmentLibCategory[] = [
  "Drill String & Bit",
  "Well Control",
  "Mud & Solids Control",
  "Hoisting & Rotating",
];

export const EQUIPMENT_CATALOG: EquipmentCatalogItem[] = [
  {
    id: "drill-bit",
    name: "Drill Bit Assembly (PDC / Roller Cone)",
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
  },
  {
    id: "bop-stack",
    name: "10,000 psi BOP Stack",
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
  },
  {
    id: "triplex-mud-pump",
    name: "Triplex Mud Pump (1,600 HP)",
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
  },
  {
    id: "shale-shaker",
    name: "Linear-Motion Shale Shaker",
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
  },
  {
    id: "active-mud-pits",
    name: "Active Mud Pits & Agitators",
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
  },
  {
    id: "top-drive",
    name: "Top Drive System (TDS-115A)",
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
  },
  {
    id: "choke-manifold",
    name: "Remote Choke Manifold",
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
  },
  {
    id: "drill-collar-bha",
    name: "Heavy-Weight Drill Pipe & Drill Collars",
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
  },
];
