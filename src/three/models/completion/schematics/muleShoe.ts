import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls, sidePolygon } from "./shared";

export function buildMuleShoeSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.mule_shoe.referenceDimensions;
  const cx = 330;
  const s = 0.55;
  const sr = 0.62;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 238 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;
  const bodyEnd = len - connLen;
  const inletLip = boreR + 11;

  // Casing reference and centerline
  sectionWalls(
    shapes,
    px,
    py,
    -10,
    len + 10,
    casingOuterR,
    casingIdR,
    "annulus",
    "metalDark",
    0,
    0.3
  );
  axisLine(shapes, cx, py(len + 10), py(-10));

  // Bore interior and guide body
  shapes.push({
    kind: "rect",
    x: px(-bodyR),
    y: py(len),
    w: px(bodyR) - px(-bodyR),
    h: py(0) - py(len),
    fillTone: "bore",
    tone: "bore",
    strokeWidth: 0.5,
  });
  sectionWalls(shapes, px, py, 68, bodyEnd, bodyR, boreR, "metal");
  sectionWalls(shapes, px, py, bodyEnd, len, connR, boreR, "machined");

  // Beveled lead-in nose ring
  const noseProfile: Array<[number, number]> = [
    [boreR, 68],
    [bodyR, 68],
    [bodyR, 70],
    [inletLip + 6, 12],
    [inletLip, 0],
    [boreR, 0],
  ];
  for (const sign of [-1, 1] as const) {
    sidePolygon(shapes, sign, px, py, noseProfile, "machined", "metalDark");
  }

  // Re-entry path from below into the tubing bore
  shapes.push(
    ...flowPath(
      [
        [px(-50), py(-8)],
        [px(-50), py(26)],
        [px(-28), py(60)],
        [px(0), py(96)],
        [px(0), py(300)],
      ],
      "accent",
      true
    )
  );

  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    160,
    50,
    "end",
    px(-connR),
    py(305)
  );
  schematicLabel(
    labels,
    "completionModels.parts.guideBody",
    160,
    106,
    "end",
    px(-bodyR),
    py(175)
  );
  schematicLabel(
    labels,
    "completionModels.parts.beveledLeadIn",
    160,
    162,
    "end",
    px(-inletLip - 4),
    py(26)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.illustrativeBevel",
    160,
    216,
    "end",
    px(-bodyR),
    py(66)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.throughBoreValue",
    500,
    54,
    "start",
    px(12),
    py(255),
    `Ø${dims.throughBoreId} mm`
  );
  schematicLabel(
    labels,
    "completionModels.schematic.reentryGuidePath",
    500,
    110,
    "start",
    px(6),
    py(190),
    undefined,
    "accent"
  );
  schematicLabel(
    labels,
    "completionModels.parts.casingReference",
    500,
    166,
    "start",
    px(casingIdR),
    py(250)
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendReentryPath",
      "completionModels.schematic.legendCasingReference",
    ],
  };
}


