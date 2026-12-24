import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, schematicLabel, sectionWalls, sidePolygon } from "./shared";

export function buildPermanentPackerSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.permanent_packer.referenceDimensions;
  const cx = 330;
  const s = 0.18;
  const sr = 0.62;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 236 - mm * s;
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

  // Lower connection + central mandrel
  sectionWalls(shapes, px, py, 0, 70, 64, 31, "machined");
  sectionWalls(shapes, px, py, 70, 892, 46, 31, "metal");

  // Hydraulic setting piston
  sectionWalls(shapes, px, py, 298, 384, 68, 46, "machined", "accent");

  // Lower slips and cone
  for (const sign of [-1, 1] as const) {
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [68, 150],
        [contactR, 150],
        [contactR, 214],
        [66.5, 214],
      ],
      "machined"
    );
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [46, 214],
        [66, 214],
        [50, 294],
        [46, 294],
      ],
      "metal"
    );
  }

  // Anti-extrusion rings
  sectionWalls(shapes, px, py, 390, 424, contactR, 46, "machined");
  sectionWalls(shapes, px, py, 668, 702, contactR, 46, "machined");

  // Three-element elastomer packing stack with spacer rings
  for (const [y0, y1] of [
    [424, 488],
    [514, 578],
    [604, 668],
  ]) {
    sectionWalls(shapes, px, py, y0, y1, contactR, 46, "elastomer", "metalDark", 1.5);
  }
  for (const [y0, y1] of [
    [488, 514],
    [578, 604],
  ]) {
    sectionWalls(shapes, px, py, y0, y1, 75, 46, "metal");
  }

  // Upper cone and slips
  for (const sign of [-1, 1] as const) {
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [46, 702],
        [50, 702],
        [66, 782],
        [46, 782],
      ],
      "metal"
    );
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [66.5, 782],
        [contactR, 782],
        [contactR, 846],
        [68, 846],
      ],
      "machined"
    );
  }

  // Upper sealbore / locator interface and upper connection
  sectionWalls(shapes, px, py, 892, 922, 64, 47.5, "metal");
  sectionWalls(shapes, px, py, 922, 1090, 57, 47.5, "machined");
  shapes.push({
    kind: "line",
    x1: px(-57),
    y1: py(922),
    x2: px(57),
    y2: py(922),
    tone: "accent",
    strokeWidth: 1.2,
  });
  sectionWalls(shapes, px, py, 1090, len, 64, 47.5, "metal");

  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    150,
    40,
    "end",
    px(-64),
    py(1140)
  );
  schematicLabel(
    labels,
    "completionModels.parts.upperSealBore",
    150,
    72,
    "end",
    px(-52),
    py(1010)
  );
  schematicLabel(
    labels,
    "completionModels.parts.upperSlips",
    150,
    104,
    "end",
    px(-72),
    py(815)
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
    "completionModels.parts.antiExtrusionRings",
    150,
    168,
    "end",
    px(-62),
    py(407)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerSlips",
    150,
    200,
    "end",
    px(-72),
    py(182)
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
    "completionModels.schematic.casingContact",
    500,
    82,
    "start",
    px(casingIdR),
    py(820)
  );
  schematicLabel(
    labels,
    "completionModels.parts.upperCone",
    500,
    118,
    "start",
    px(62),
    py(742)
  );
  schematicLabel(
    labels,
    "completionModels.parts.settingPiston",
    500,
    170,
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
    py(254)
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendCasingReference",
      "completionModels.schematic.legendElastomerContact",
    ],
  };
}

