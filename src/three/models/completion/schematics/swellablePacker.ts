import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, schematicLabel, sectionWalls, sidePolygon } from "./shared";

export function buildSwellablePackerSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.swellable_packer.referenceDimensions;
  const cx = 330;
  const s = 0.23;
  const sr = 0.62;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 236 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const holeIdR = (dims.referenceOpenHoleId ?? 152) / 2;
  const holeOuterR = holeIdR + 14;
  const pipeOuterR = 52;
  const boreR = dims.throughBoreId / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const unexpandedR = dims.bodyOd / 2;

  // Irregular open-hole wall reference (illustrative waviness)
  for (const sign of [-1, 1] as const) {
    const steps = 22;
    const inner: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = -20 + (len + 40) * t;
      const r =
        holeIdR +
        0.3 +
        1.1 * Math.sin(i * 1.15) +
        0.45 * Math.cos(i * 0.62);
      inner.push(
        `${i === 0 ? "M" : "L"} ${px(sign * r).toFixed(1)} ${py(y).toFixed(1)}`
      );
    }
    const d = [
      inner.join(" "),
      `L ${px(sign * holeOuterR).toFixed(1)} ${py(len + 20).toFixed(1)}`,
      `L ${px(sign * holeOuterR).toFixed(1)} ${py(-20).toFixed(1)}`,
      "Z",
    ].join(" ");
    shapes.push({
      kind: "path",
      d,
      tone: "metalDark",
      fillTone: "annulus",
      strokeWidth: 0.8,
      opacity: 0.5,
    });
  }
  axisLine(shapes, cx, py(len + 20), py(-20));

  // Connections and base pipe
  sectionWalls(shapes, px, py, 0, connLen, connectionR, boreR, "machined");
  sectionWalls(shapes, px, py, connLen, len - connLen, pipeOuterR, boreR, "metal");
  sectionWalls(shapes, px, py, len - connLen, len, connectionR, boreR, "machined");

  // End retainers
  sectionWalls(shapes, px, py, 200, 240, 64, pipeOuterR, "machined");
  sectionWalls(shapes, px, py, 660, 700, 64, pipeOuterR, "machined");

  // Bonded oil-swellable elastomer sleeve in expanded contact state
  for (const sign of [-1, 1] as const) {
    sidePolygon(
      shapes,
      sign,
      px,
      py,
      [
        [pipeOuterR, 240],
        [74.5, 240],
        [75.6, 290],
        [75.8, 315],
        [75.8, 585],
        [75.6, 610],
        [74.5, 660],
        [pipeOuterR, 660],
      ],
      "elastomer"
    );
  }

  // Unexpanded sleeve envelope (dashed reference)
  shapes.push({
    kind: "rect",
    annotation: true,
    x: px(-unexpandedR),
    y: py(660),
    w: px(unexpandedR) - px(-unexpandedR),
    h: py(240) - py(660),
    rx: 4,
    tone: "muted",
    fillTone: "none",
    dash: true,
    strokeWidth: 1.2,
    opacity: 0.9,
  });

  // Passive outward swelling arrows
  shapes.push(
    {
      kind: "arrow",
      annotation: true,
      x1: px(-unexpandedR),
      y1: py(450),
      x2: px(-75.5),
      y2: py(450),
      tone: "accent",
    },
    {
      kind: "arrow",
      annotation: true,
      x1: px(unexpandedR),
      y1: py(450),
      x2: px(75.5),
      y2: py(450),
      tone: "accent",
    }
  );

  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    150,
    42,
    "end",
    px(-connectionR),
    py(865)
  );
  schematicLabel(
    labels,
    "completionModels.parts.openHoleReference",
    150,
    96,
    "end",
    px(-holeIdR),
    py(560)
  );
  schematicLabel(
    labels,
    "completionModels.parts.elastomerSleeve",
    150,
    148,
    "end",
    px(-72),
    py(430)
  );
  schematicLabel(
    labels,
    "completionModels.parts.endRetainers",
    150,
    196,
    "end",
    px(-64),
    py(220)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerThreadedConnection",
    150,
    232,
    "end",
    px(-connectionR),
    py(35)
  );

  schematicLabel(
    labels,
    "completionModels.schematic.throughBoreValue",
    500,
    44,
    "start",
    px(boreR),
    py(860),
    `Ø${dims.throughBoreId} mm`
  );
  schematicLabel(
    labels,
    "completionModels.parts.basePipe",
    500,
    80,
    "start",
    px(pipeOuterR),
    py(760)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.passiveSwell",
    500,
    140,
    "start",
    px(75.5),
    py(390)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.unexpandedProfile",
    500,
    192,
    "start",
    px(unexpandedR),
    py(270)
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


