import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls, sidePolygon } from "./shared";

export function buildRetrievablePackerSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.retrievable_packer.referenceDimensions;
  const cx = 330;
  const s = 0.17;
  const sr = 0.62;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 238 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const casingIdR = (dims.referenceCasingId ?? 158) / 2;
  const casingOuterR = casingIdR + 12;
  const contactR = casingIdR - 0.5;

  // Casing reference and centerline
  sectionWalls(
    shapes,
    px,
    py,
    -20,
    len + 20,
    casingOuterR,
    casingIdR,
    "annulus",
    "metalDark",
    0,
    0.45
  );
  axisLine(shapes, cx, py(len + 20), py(-20));

  // Connections and through-bore mandrel
  sectionWalls(shapes, px, py, 0, 70, 64, 31, "machined");
  sectionWalls(shapes, px, py, 70, 960, 46, 31, "metal");
  sectionWalls(shapes, px, py, 960, len - 70, 54, 31, "metal");
  sectionWalls(shapes, px, py, len - 70, len, 64, 31, "machined");

  // Hydraulic setting piston
  sectionWalls(shapes, px, py, 270, 348, 68, 46, "machined", "accent");

  // Lower slips and cone
  for (const sign of [-1, 1] as const) {
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [68, 120],
        [contactR, 120],
        [contactR, 184],
        [66.5, 184],
      ],
      "machined"
    );
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [46, 184],
        [66, 184],
        [50, 264],
        [46, 264],
      ],
      "metal"
    );
  }

  // Equalization / bypass sleeve with illustrative ports
  sectionWalls(shapes, px, py, 352, 730, 54, 46, "metal");
  for (const y of [372, 710]) {
    for (const sign of [-1, 1] as const) {
      shapes.push({
        kind: "circle",
        cx: px(54 * sign),
        cy: py(y),
        r: 2.2,
        tone: "accent",
        fillTone: "accent",
        strokeWidth: 0.6,
      });
    }
  }
  // Illustrative bypass / equalization communication paths (bore to annulus)
  for (const y of [372, 710]) {
    shapes.push(
      ...flowPath(
        [
          [px(0), py(y)],
          [px(54), py(y)],
          [px(casingIdR), py(y)],
        ],
        "production",
        true
      )
    );
  }

  // Backup rings and two-element packing stack
  sectionWalls(shapes, px, py, 388, 424, contactR, 54, "machined");
  sectionWalls(shapes, px, py, 594, 626, contactR, 54, "machined");
  for (const [y0, y1] of [
    [424, 498],
    [520, 594],
  ]) {
    sectionWalls(shapes, px, py, y0, y1, contactR, 54, "elastomer", "metalDark", 1.5);
  }
  sectionWalls(shapes, px, py, 498, 520, 74, 54, "metal");

  // Upper cone and slips
  for (const sign of [-1, 1] as const) {
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [54, 730],
        [50, 730],
        [66, 810],
        [54, 810],
      ],
      "metal"
    );
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [66.5, 810],
        [contactR, 810],
        [contactR, 874],
        [68, 874],
      ],
      "machined"
    );
  }

  // Straight-pull shear-release ring and shear pins
  sectionWalls(shapes, px, py, 960, 1020, 62, 54, "machined", "accent");
  for (const sign of [-1, 1] as const) {
    shapes.push({
      kind: "circle",
      cx: px(63 * sign),
      cy: py(990),
      r: 2.4,
      tone: "metalDark",
      fillTone: "accent",
      strokeWidth: 0.7,
    });
  }

  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    150,
    40,
    "end",
    px(-64),
    py(1200)
  );
  schematicLabel(
    labels,
    "completionModels.parts.shearReleaseRing",
    150,
    72,
    "end",
    px(-62),
    py(990)
  );
  schematicLabel(
    labels,
    "completionModels.parts.upperSlips",
    150,
    104,
    "end",
    px(-72),
    py(845)
  );
  schematicLabel(
    labels,
    "completionModels.parts.packingElements",
    150,
    136,
    "end",
    px(-62),
    py(545)
  );
  schematicLabel(
    labels,
    "completionModels.parts.backupRings",
    150,
    168,
    "end",
    px(-62),
    py(408)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerSlips",
    150,
    200,
    "end",
    px(-72),
    py(150)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerThreadedConnection",
    150,
    230,
    "end",
    px(-55),
    py(35)
  );

  schematicLabel(
    labels,
    "completionModels.schematic.throughBoreValue",
    500,
    44,
    "start",
    px(31),
    py(1120),
    `Ø${dims.throughBoreId} mm`
  );
  schematicLabel(
    labels,
    "completionModels.parts.shearPins",
    500,
    82,
    "start",
    px(63),
    py(990)
  );
  schematicLabel(
    labels,
    "completionModels.parts.equalizationBypass",
    500,
    120,
    "start",
    px(54),
    py(710)
  );
  schematicLabel(
    labels,
    "completionModels.parts.settingPiston",
    500,
    176,
    "start",
    px(68),
    py(340)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerCone",
    500,
    208,
    "start",
    px(58),
    py(232)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.casingContact",
    500,
    236,
    "start",
    px(casingIdR),
    py(45)
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendCasingReference",
      "completionModels.schematic.legendElastomerContact",
      "completionModels.schematic.legendFlowPath",
    ],
  };
}

