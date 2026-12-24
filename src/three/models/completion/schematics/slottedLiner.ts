import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls } from "./shared";

export function buildSlottedLinerSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.slotted_liner.referenceDimensions;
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
  const pipeOuterR = dims.bodyOd / 2;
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

  // Threaded ends and slotted base pipe
  sectionWalls(shapes, px, py, 0, connLen, connectionR, boreR, "machined");
  sectionWalls(shapes, px, py, connLen, len - connLen, pipeOuterR, boreR, "metal");
  sectionWalls(shapes, px, py, len - connLen, len, connectionR, boreR, "machined");

  // Staggered axial slots (illustrative, non-overlapping rows)
  const slotH = Math.max((54 * s) / 2, 2.4);
  for (let i = 0; i < 8; i++) {
    const slotY = py(290 + i * 100);
    const otherY = py(340 + i * 100);
    shapes.push(
      {
        kind: "rect",
        x: px(-pipeOuterR),
        y: slotY - slotH,
        w: px(-boreR) - px(-pipeOuterR),
        h: slotH * 2,
        rx: 1.2,
        tone: "bore",
        fillTone: "bore",
        strokeWidth: 0.5,
      },
      {
        kind: "rect",
        x: px(boreR),
        y: otherY - slotH,
        w: px(pipeOuterR) - px(boreR),
        h: slotH * 2,
        rx: 1.2,
        tone: "bore",
        fillTone: "bore",
        strokeWidth: 0.5,
      }
    );
  }

  // Upper bow-spring centralizer
  sectionWalls(shapes, px, py, 1190, 1206, pipeOuterR + 7, pipeOuterR, "machined");
  sectionWalls(shapes, px, py, 1314, 1330, pipeOuterR + 7, pipeOuterR, "machined");
  for (const sign of [-1, 1] as const) {
    const d = `M ${px(sign * (pipeOuterR + 7)).toFixed(1)} ${py(1204).toFixed(1)} Q ${px(
      sign * (casingIdR + 0.8)
    ).toFixed(1)} ${py(1260).toFixed(1)} ${px(sign * (pipeOuterR + 7)).toFixed(1)} ${py(
      1316
    ).toFixed(1)}`;
    shapes.push({
      kind: "path",
      d,
      tone: "metalDark",
      fillTone: "none",
      strokeWidth: 2,
    });
  }

  // Illustrative annulus-to-bore communication through slot row
  shapes.push(
    ...flowPath(
      [
        [px(casingOuterR - 2), py(650)],
        [px(pipeOuterR), py(650)],
        [px(20), py(650)],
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
    "completionModels.parts.centralizer",
    150,
    88,
    "end",
    px(-casingIdR),
    py(1260)
  );
  schematicLabel(
    labels,
    "completionModels.parts.slotPattern",
    150,
    138,
    "end",
    px(-64.5),
    py(890)
  );
  schematicLabel(
    labels,
    "completionModels.parts.basePipe",
    150,
    186,
    "end",
    px(-64.5),
    py(520)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerThreadedConnection",
    150,
    232,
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
    py(1390),
    `Ø${dims.throughBoreId} mm`
  );
  schematicLabel(
    labels,
    "completionModels.parts.casingReference",
    500,
    86,
    "start",
    px(casingIdR),
    py(1100)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.slotDetail",
    500,
    136,
    "start",
    px(pipeOuterR),
    py(740)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.sandCommunication",
    500,
    190,
    "start",
    px(casingIdR - 6),
    py(650)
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

