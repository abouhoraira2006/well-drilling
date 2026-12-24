import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls } from "./shared";

export function buildWireWrappedScreenSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.wire_wrapped_screen.referenceDimensions;
  const cx = 330;
  const s = 0.142;
  const sr = 0.55;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 238 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const casingIdR = (dims.referenceCasingId ?? 158) / 2;
  const casingOuterR = casingIdR + 12;
  const screenOuterR = dims.bodyOd / 2;
  const pipeOuterR = 55;
  const ribR = 63;
  const boreR = dims.throughBoreId / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;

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

  // Threaded ends and perforated base pipe
  sectionWalls(shapes, px, py, 0, connLen, connectionR, boreR, "machined");
  sectionWalls(shapes, px, py, connLen, len - connLen, pipeOuterR, boreR, "metal");
  sectionWalls(shapes, px, py, len - connLen, len, connectionR, boreR, "machined");

  // Sparse base-pipe inlet perforations (staggered, illustrative)
  const holeH = Math.max((24 * s) / 2, 1.8);
  for (let i = 0; i < 7; i++) {
    shapes.push(
      {
        kind: "rect",
        x: px(-pipeOuterR),
        y: py(300 + i * 120) - holeH,
        w: px(-boreR) - px(-pipeOuterR),
        h: holeH * 2,
        rx: 1.3,
        tone: "bore",
        fillTone: "bore",
        strokeWidth: 0.4,
      },
      {
        kind: "rect",
        x: px(boreR),
        y: py(360 + i * 120) - holeH,
        w: px(pipeOuterR) - px(boreR),
        h: holeH * 2,
        rx: 1.3,
        tone: "bore",
        fillTone: "bore",
        strokeWidth: 0.4,
      }
    );
  }

  // Screen end rings
  sectionWalls(shapes, px, py, 190, 220, screenOuterR + 1, pipeOuterR, "machined");
  sectionWalls(shapes, px, py, 1280, 1310, screenOuterR + 1, pipeOuterR, "machined");

  // Longitudinal support ribs
  for (const sign of [-1, 1] as const) {
    shapes.push({
      kind: "line",
      x1: px(sign * ribR),
      y1: py(1280),
      x2: px(sign * ribR),
      y2: py(220),
      tone: "metal",
      strokeWidth: 2,
    });
  }

  // Helical wire wrap shown as repeated slanted coil segments
  for (let y = 246; y <= 1266; y += 40) {
    for (const sign of [-1, 1] as const) {
      shapes.push({
        kind: "line",
        x1: px(sign * (ribR + 1)),
        y1: py(y),
        x2: px(sign * (screenOuterR - 0.5)),
        y2: py(y + 18),
        tone: "accent",
        strokeWidth: 1.5,
      });
    }
  }

  // Illustrative annulus-to-bore communication through wrap gap
  shapes.push(
    ...flowPath(
      [
        [px(casingOuterR - 2), py(640)],
        [px(screenOuterR), py(640)],
        [px(20), py(640)],
      ],
      "production",
      true
    )
  );

  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    150,
    42,
    "end",
    px(-connectionR),
    py(1460)
  );
  schematicLabel(
    labels,
    "completionModels.parts.wireWrap",
    150,
    90,
    "end",
    px(-69),
    py(950)
  );
  schematicLabel(
    labels,
    "completionModels.parts.basePipe",
    150,
    136,
    "end",
    px(-50),
    py(720)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.wireWrapDetail",
    150,
    186,
    "end",
    px(-67),
    py(380)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerThreadedConnection",
    150,
    228,
    "end",
    px(-connectionR),
    py(40)
  );

  schematicLabel(
    labels,
    "completionModels.schematic.throughBoreValue",
    500,
    44,
    "start",
    px(boreR),
    py(1400),
    `Ø${dims.throughBoreId} mm`
  );
  schematicLabel(
    labels,
    "completionModels.parts.casingReference",
    500,
    86,
    "start",
    px(casingIdR),
    py(1120)
  );
  schematicLabel(
    labels,
    "completionModels.parts.supportRibs",
    500,
    136,
    "start",
    px(ribR),
    py(740)
  );
  schematicLabel(
    labels,
    "completionModels.parts.endRings",
    500,
    204,
    "start",
    px(screenOuterR + 1),
    py(205)
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendCasingReference",
      "completionModels.schematic.legendSandControl",
    ],
  };
}

