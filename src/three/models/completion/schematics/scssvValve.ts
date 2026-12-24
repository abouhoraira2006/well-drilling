import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, flowPath, schematicLabel, sectionWalls } from "./shared";

function drawScssvPanel(
  cx: number,
  open: boolean,
  shapes: SchematicShape[],
  labels: CompletionSchematicLabel[]
): void {
  const dims = COMPLETION_MODEL_METADATA.scssv_valve.referenceDimensions;
  const s = 0.205;
  const sr = 0.27;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 236 - mm * s;
  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const chamberR = 52;
  const boreR = dims.throughBoreId / 2;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;

  // Panel frame and title label
  shapes.push({
    kind: "rect",
    x: cx - 160,
    y: 28,
    w: 320,
    h: 220,
    rx: 6,
    tone: "metalDark",
    fillTone: "bg",
    strokeWidth: 0.8,
    opacity: 0.65,
  });
  schematicLabel(
    labels,
    open
      ? "completionModels.schematic.openPanelTitle"
      : "completionModels.schematic.closedPanelTitle",
    cx,
    18,
    "middle",
    undefined,
    undefined,
    undefined,
    open ? "production" : "accent"
  );

  // Chamber interior and housing walls
  shapes.push({
    kind: "rect",
    x: px(-chamberR),
    y: py(len - connLen),
    w: px(chamberR) - px(-chamberR),
    h: py(connLen) - py(len - connLen),
    fillTone: "bore",
    tone: "bore",
    strokeWidth: 0.5,
  });
  sectionWalls(
    shapes,
    px,
    py,
    connLen,
    len - connLen,
    bodyR,
    chamberR,
    "metal",
    "metalDark"
  );
  sectionWalls(shapes, px, py, 0, connLen, connR, boreR, "machined");
  sectionWalls(shapes, px, py, len - connLen, len, connR, boreR, "machined");

  // Flapper seat ring
  const seatY0 = 630;
  const seatY1 = 656;
  shapes.push(
    {
      kind: "rect",
      x: px(-chamberR),
      y: py(seatY1),
      w: px(-42) - px(-chamberR),
      h: py(seatY0) - py(seatY1),
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.7,
    },
    {
      kind: "rect",
      x: px(42),
      y: py(seatY1),
      w: px(chamberR) - px(42),
      h: py(seatY0) - py(seatY1),
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.7,
    }
  );

  // Sliding flow tube (open: extended down to flapper; closed: retracted down/away)
  const tubeY0 = open ? 150 : 60;
  const tubeY1 = open ? 600 : 500;
  for (const sign of [-1, 1] as const) {
    const rIn = sign * boreR;
    const rOut = sign * 42;
    shapes.push({
      kind: "rect",
      x: px(Math.min(rIn, rOut)),
      y: py(tubeY1),
      w: px(Math.max(rIn, rOut)) - px(Math.min(rIn, rOut)),
      h: py(tubeY0) - py(tubeY1),
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.8,
    });
  }

  // Closing spring (compressed when open, extended when pressure lost)
  const springY0 = open ? 720 : 640;
  const springY1 = open ? 772 : 800;
  const springTurns = open ? 5 : 8;
  const springPts: Array<[number, number]> = [];
  for (let i = 0; i <= springTurns * 2; i++) {
    const t = i / (springTurns * 2);
    springPts.push([
      px(i % 2 === 0 ? -34 : 34),
      py(springY0 + (springY1 - springY0) * t),
    ]);
  }
  shapes.push({
    kind: "path",
    d: springPts
      .map(
        ([x, y], i) =>
          `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
      )
      .join(" "),
    tone: "accent",
    fillTone: "none",
    strokeWidth: 1.1,
  });

  // Hinged flapper: vertical open or horizontal closed across the seat
  if (open) {
    shapes.push({
      kind: "rect",
      x: px(-51),
      y: py(646),
      w: px(-43) - px(-51),
      h: py(600) - py(646),
      rx: 1,
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.8,
    });
  } else {
    shapes.push({
      kind: "rect",
      x: px(-50),
      y: py(650),
      w: px(40) - px(-50),
      h: py(634) - py(650),
      rx: 1.5,
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.9,
    });
  }

  // Control-line port stub on the right side of the housing
  const controlY = 760;
  shapes.push(
    {
      kind: "line",
      x1: px(bodyR),
      y1: py(controlY),
      x2: px(96),
      y2: py(controlY),
      tone: open ? "injection" : "muted",
      strokeWidth: 3.2,
    },
    {
      kind: "line",
      x1: px(bodyR),
      y1: py(controlY),
      x2: px(96),
      y2: py(controlY),
      tone: open ? "injection" : "muted",
      strokeWidth: open ? 1.1 : 1.1,
      dash: true,
    }
  );
  if (open) {
    shapes.push(
      ...flowPath(
        [
          [px(96), py(controlY)],
          [px(bodyR + 2), py(controlY)],
        ],
        "injection",
        false
      )
    );
  }

  // Production flow only in the open state
  if (open) {
    shapes.push(
      ...flowPath(
        [
          [px(0), py(130)],
          [px(0), py(790)],
        ],
        "production",
        true
      )
    );
  }

  // Callout labels
  schematicLabel(
    labels,
    "completionModels.parts.flowTube",
    cx - 42,
    66,
    "end",
    px(-36),
    py(520)
  );
  schematicLabel(
    labels,
    "completionModels.parts.flapper",
    cx - 42,
    102,
    "end",
    open ? px(-47) : px(-44),
    open ? py(622) : py(640)
  );
  schematicLabel(
    labels,
    "completionModels.parts.flapperSeat",
    cx - 42,
    138,
    "end",
    px(-44),
    py(642)
  );
  schematicLabel(
    labels,
    "completionModels.parts.closingSpring",
    cx - 42,
    174,
    "end",
    px(-34),
    py(open ? 746 : 720)
  );
  schematicLabel(
    labels,
    "completionModels.parts.controlLine",
    cx + 38,
    66,
    "start",
    px(88),
    py(controlY)
  );
  schematicLabel(
    labels,
    open
      ? "completionModels.schematic.productionFlow"
      : "completionModels.schematic.flowBlocked",
    cx + 38,
    208,
    "start",
    open ? px(6) : px(8),
    open ? py(150) : py(640),
    undefined,
    open ? "production" : "accent"
  );
}

export function buildScssvValveSchematic(): CompletionSchematicData {
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  drawScssvPanel(174, true, shapes, labels);
  drawScssvPanel(506, false, shapes, labels);
  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendControlPressure",
      "completionModels.schematic.legendProductionFlow",
    ],
  };
}

