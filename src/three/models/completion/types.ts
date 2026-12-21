/**
 * Shared dimension and metadata contracts for representative completion
 * equipment models. Dimensions are representative reference values in
 * millimetres unless noted otherwise; they are not manufacturer ratings.
 */
export type CompletionModelKey =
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

export interface CompletionModelDimensions {
  /** Primary axial envelope along the chosen model axis, mm. */
  overallLength: number;
  /** Maximum forged / main body outside diameter, mm. */
  bodyOd: number;
  /** Nominal through-bore diameter, mm. */
  throughBoreId: number;
  /** Reference end-connection outside diameter, mm. */
  connectionOd: number;
  /** Reference end-connection axial length, mm. */
  connectionLength: number;
  /** Optional transverse envelope where wider than the body, mm. */
  overallWidth?: number;
  /** Optional secondary vertical envelope for non-vertical layouts, mm. */
  overallHeight?: number;
  /** Reference casing bore used for scale context, mm. */
  referenceCasingId?: number;
  /** Reference open-hole bore used for scale context, mm. */
  referenceOpenHoleId?: number;
  /** Reference tubing outside diameter used for scale context, mm. */
  referenceTubingOd?: number;
}

export type EquipmentModelConfidence =
  | "manufacturer-reference"
  | "standard-interface"
  | "representative";

export interface EquipmentModelMetadata {
  key: CompletionModelKey;
  family: "surface" | "downhole";
  configurationId: string;
  referenceDimensions: CompletionModelDimensions;
  sourceLabel: string;
  sourceUrl?: string;
  confidence: EquipmentModelConfidence;
  variants: string[];
  /** Localized catalog / inspector keys. */
  nameKey: string;
  summaryKey: string;
  configurationKey: string;
  stateKey: string;
  sourceKey: string;
  connectionFamilyKey: string;
  locationKey: string;
}

export interface CompletionPartDefinition {
  partId: string;
  nameKey: string;
  roleKey: string;
}

export interface CompletionSchematicLabel {
  textKey: string;
  /** Optional dimension value interpolated into `{v}`. */
  value?: string;
  x: number;
  y: number;
  anchor?: "start" | "middle" | "end";
  tone?: SchematicTone;
  leader?: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
}

export type SchematicTone =
  | "metal"
  | "metalDark"
  | "machined"
  | "elastomer"
  | "bore"
  | "annulus"
  | "production"
  | "injection"
  | "accent"
  | "copper"
  | "muted"
  | "bg";

export type SchematicShape =
  | {
      kind: "rect";
      annotation?: boolean;
      x: number;
      y: number;
      w: number;
      h: number;
      tone?: SchematicTone;
      fillTone?: SchematicTone | "none";
      dash?: boolean;
      rx?: number;
      opacity?: number;
      strokeWidth?: number;
    }
  | {
      kind: "path";
      annotation?: boolean;
      d: string;
      tone?: SchematicTone;
      fillTone?: SchematicTone | "none";
      dash?: boolean;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: "line";
      annotation?: boolean;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tone?: SchematicTone;
      strokeWidth?: number;
      dash?: boolean;
      opacity?: number;
    }
  | {
      kind: "circle";
      annotation?: boolean;
      cx: number;
      cy: number;
      r: number;
      tone?: SchematicTone;
      fillTone?: SchematicTone | "none";
      strokeWidth?: number;
      dash?: boolean;
      opacity?: number;
    }
  | {
      kind: "polygon";
      annotation?: boolean;
      points: string;
      tone?: SchematicTone;
      fillTone?: SchematicTone | "none";
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      kind: "arrow";
      annotation?: boolean;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tone?: SchematicTone;
      dash?: boolean;
    };

export interface CompletionSchematicData {
  viewBox: string;
  shapes: SchematicShape[];
  labels: CompletionSchematicLabel[];
  flowLegendKeys: string[];
}
