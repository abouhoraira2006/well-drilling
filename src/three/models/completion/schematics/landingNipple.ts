import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, schematicLabel, sectionWalls, sidePolygon } from "./shared";

export function buildLandingNippleSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.landing_nipple.referenceDimensions;
  const cx = 330;
  const s = 0.33;
  const sr = 0.62;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 238 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const sealBoreInnerR = boreR + 1.5;
  const sealBoreOuterR = boreR + 5;
  const shoulderInnerR = boreR - 3;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;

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
    0.3
  );
  axisLine(shapes, cx, py(len + 20), py(-20));

  // Bore interior and hollow tubing body
  shapes.push({
    kind: "rect",
    x: px(-sealBoreOuterR),
    y: py(len - connLen),
    w: px(sealBoreOuterR) - px(-sealBoreOuterR),
    h: py(connLen) - py(len - connLen),
    fillTone: "bore",
    tone: "bore",
    strokeWidth: 0.5,
  });
  sectionWalls(shapes, px, py, 0, connLen, connR, boreR, "machined");
  sectionWalls(
    shapes,
    px,
    py,
    connLen,
    len - connLen,
    bodyR,
    sealBoreOuterR,
    "metal"
  );
  sectionWalls(shapes, px, py, len - connLen, len, connR, boreR, "machined");

  // Honed seal bore sleeve
  sectionWalls(
    shapes,
    px,
    py,
    132,
    394,
    sealBoreOuterR,
    sealBoreInnerR,
    "machined"
  );

  // Landing / no-go shoulder
  shapes.push(
    {
      kind: "rect",
      x: px(-sealBoreOuterR),
      y: py(420),
      w: px(-shoulderInnerR) - px(-sealBoreOuterR),
      h: py(394) - py(420),
      fillTone: "metal",
      tone: "metalDark",
      strokeWidth: 0.8,
    },
    {
      kind: "rect",
      x: px(shoulderInnerR),
      y: py(420),
      w: px(sealBoreOuterR) - px(shoulderInnerR),
      h: py(394) - py(420),
      fillTone: "metal",
      tone: "metalDark",
      strokeWidth: 0.8,
    }
  );

  // Single representative lock profile (one contoured profile only)
  const lockContour: Array<[number, number]> = [
    [sealBoreOuterR, 424],
    [boreR + 2, 432],
    [boreR + 2, 442],
    [boreR + 9, 450],
    [boreR + 9, 462],
    [boreR + 2, 470],
    [boreR + 2, 480],
    [boreR + 7, 488],
    [boreR + 7, 498],
    [sealBoreOuterR, 506],
  ];
  for (const sign of [-1, 1] as const) {
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      lockContour,
      "machined",
      "metalDark"
    );
  }

  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    160,
    46,
    "end",
    px(-connR),
    py(540)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lockProfile",
    160,
    98,
    "end",
    px(-44),
    py(464)
  );
  schematicLabel(
    labels,
    "completionModels.parts.landingShoulder",
    160,
    146,
    "end",
    px(-39),
    py(407)
  );
  schematicLabel(
    labels,
    "completionModels.parts.honedSealBore",
    160,
    194,
    "end",
    px(-sealBoreOuterR),
    py(250)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerThreadedConnection",
    160,
    232,
    "end",
    px(-connR),
    py(32)
  );
  schematicLabel(
    labels,
    "completionModels.parts.tubingBody",
    500,
    52,
    "start",
    px(bodyR),
    py(120)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.throughBoreValue",
    500,
    100,
    "start",
    px(14),
    py(220),
    `Ø${dims.throughBoreId} mm`
  );
  schematicLabel(
    labels,
    "completionModels.schematic.singleLockProfile",
    500,
    150,
    "start",
    px(sealBoreOuterR),
    py(464)
  );
  schematicLabel(
    labels,
    "completionModels.parts.casingReference",
    500,
    200,
    "start",
    px(casingIdR),
    py(320)
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendSingleProfile",
      "completionModels.schematic.legendCasingReference",
    ],
  };
}

