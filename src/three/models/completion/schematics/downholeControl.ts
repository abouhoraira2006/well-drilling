import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import {
  VIEWBOX,
  axisLine,
  flowPath,
  schematicLabel,
  sectionWalls,
  sidePolygon,
} from "./shared";

export function buildSpmGasLiftSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.spm_gas_lift.referenceDimensions;
  const cx = 315;
  const s = 0.15;
  const sr = 0.55;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 244 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;

  // Casing / annulus reference and centerline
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
    0.32
  );
  axisLine(shapes, cx, py(len + 20), py(-20));

  // Main full-bore passage (dark contrast) and mandrel walls
  shapes.push({
    kind: "rect",
    x: px(-boreR),
    y: py(len - connLen),
    w: px(boreR) - px(-boreR),
    h: py(connLen) - py(len - connLen),
    fillTone: "bore",
    tone: "bore",
    strokeWidth: 0.5,
  });
  sectionWalls(shapes, px, py, 0, connLen, connR, boreR, "machined");
  sectionWalls(shapes, px, py, connLen, len - connLen, bodyR, boreR, "metal");
  sectionWalls(shapes, px, py, len - connLen, len, connR, boreR, "machined");

  // Orienting / keying sleeve in the upper main bore
  const sleeveTop = py(330);
  const sleeveBottom = py(210);
  shapes.push(
    {
      kind: "rect",
      x: px(-boreR),
      y: sleeveTop,
      w: px(-(boreR - 7)) - px(-boreR),
      h: sleeveBottom - sleeveTop,
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.8,
    },
    {
      kind: "rect",
      x: px(boreR - 7),
      y: sleeveTop,
      w: px(boreR) - px(boreR - 7),
      h: sleeveBottom - sleeveTop,
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.8,
    },
    {
      kind: "polygon",
      points: `${px(boreR - 7).toFixed(1)},${py(300).toFixed(1)} ${px(18).toFixed(
        1
      )},${py(286).toFixed(1)} ${px(18).toFixed(1)},${py(254).toFixed(1)} ${px(
        boreR - 7
      ).toFixed(1)},${py(240).toFixed(1)}`,
      fillTone: "metal",
      tone: "metalDark",
      strokeWidth: 0.7,
    }
  );

  // Eccentric side pocket offset toward +X
  const pocketCx = 52;
  const pocketY0 = 410;
  const pocketY1 = 770;
  const pocketOuterR = 27;
  const pocketInnerR = 18;
  const pTop = py(pocketY1);
  const pBottom = py(pocketY0);
  shapes.push(
    {
      kind: "rect",
      x: px(pocketCx - pocketOuterR),
      y: pTop,
      w: px(pocketCx - pocketInnerR) - px(pocketCx - pocketOuterR),
      h: pBottom - pTop,
      fillTone: "metal",
      tone: "metalDark",
      strokeWidth: 0.8,
    },
    {
      kind: "rect",
      x: px(pocketCx + pocketInnerR),
      y: pTop,
      w: px(pocketCx + pocketOuterR) - px(pocketCx + pocketInnerR),
      h: pBottom - pTop,
      fillTone: "metal",
      tone: "metalDark",
      strokeWidth: 0.8,
    },
    {
      kind: "rect",
      x: px(pocketCx - pocketInnerR),
      y: pTop,
      w: px(pocketCx + pocketInnerR) - px(pocketCx - pocketInnerR),
      h: pBottom - pTop,
      fillTone: "bore",
      tone: "metalDark",
      strokeWidth: 0.6,
    }
  );

  // Seated gas-lift valve body and internals
  shapes.push({
    kind: "rect",
    x: px(pocketCx - 16),
    y: py(752),
    w: px(pocketCx + 16) - px(pocketCx - 16),
    h: py(438) - py(752),
    rx: 2,
    fillTone: "machined",
    tone: "metalDark",
    strokeWidth: 0.8,
  });
  // Bellows concept (short cross bars), stem, and check dart
  for (let i = 0; i < 6; i++) {
    const y = py(742 - i * 14);
    shapes.push({
      kind: "line",
      x1: px(pocketCx - 11),
      y1: y,
      x2: px(pocketCx + 11),
      y2: y,
      tone: "metalDark",
      strokeWidth: 1,
    });
  }
  shapes.push(
    {
      kind: "line",
      x1: px(pocketCx),
      y1: py(700),
      x2: px(pocketCx),
      y2: py(462),
      tone: "metalDark",
      strokeWidth: 1.6,
    },
    {
      kind: "polygon",
      points: `${px(pocketCx).toFixed(1)},${py(452).toFixed(1)} ${px(
        pocketCx - 8
      ).toFixed(1)},${py(478).toFixed(1)} ${px(pocketCx + 8).toFixed(1)},${py(
        478
      ).toFixed(1)}`,
      fillTone: "metalDark",
      tone: "metalDark",
      strokeWidth: 0.5,
    }
  );

  // Pocket communication ports: annulus inlet (right) and bore discharge (left)
  for (const y of [690, 724]) {
    shapes.push({
      kind: "rect",
      x: px(pocketCx + pocketOuterR),
      y: py(y) - 2.2,
      w: px(casingIdR) - px(pocketCx + pocketOuterR),
      h: 4.4,
      rx: 1,
      fillTone: "bore",
      tone: "injection",
      strokeWidth: 0.8,
    });
  }
  for (const y of [440, 468]) {
    shapes.push({
      kind: "rect",
      x: px(boreR),
      y: py(y) - 2,
      w: px(pocketCx - pocketInnerR) - px(boreR),
      h: 4,
      rx: 1,
      fillTone: "bore",
      tone: "metalDark",
      strokeWidth: 0.8,
    });
  }

  // Annulus-to-pocket-to-bore gas-lift path (annotations)
  shapes.push(
    ...flowPath(
      [
        [px(casingIdR - 5), py(900)],
        [px(casingIdR - 5), py(724)],
        [px(pocketCx + pocketOuterR), py(724)],
        [px(pocketCx), py(724)],
        [px(pocketCx), py(468)],
        [px(pocketCx - pocketInnerR), py(468)],
        [px(boreR - 2), py(468)],
        [px(-14), py(560)],
        [px(-14), py(850)],
      ],
      "injection",
      true
    ),
    ...flowPath(
      [
        [px(10), py(170)],
        [px(10), py(320)],
        [px(10), py(800)],
      ],
      "production",
      true
    )
  );

  // Callout labels
  schematicLabel(
    labels,
    "completionModels.parts.upperThreadedConnection",
    158,
    42,
    "end",
    px(-connR),
    py(1020)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.orientingSleeveDetail",
    158,
    78,
    "end",
    px(-30),
    py(272)
  );
  schematicLabel(
    labels,
    "completionModels.parts.sidePocketMandrel",
    158,
    114,
    "end",
    px(-bodyR),
    py(590)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.pocketPortDischarge",
    158,
    150,
    "end",
    px(22),
    py(454)
  );
  schematicLabel(
    labels,
    "completionModels.parts.casingReference",
    158,
    186,
    "end",
    px(-casingIdR),
    py(900)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerThreadedConnection",
    158,
    224,
    "end",
    px(-connR),
    py(36)
  );

  schematicLabel(
    labels,
    "completionModels.schematic.eccentricPocket",
    480,
    50,
    "start",
    px(pocketCx + pocketOuterR),
    py(730)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.gasLiftValveDetail",
    480,
    86,
    "start",
    px(pocketCx + 14),
    py(610)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.pocketPortInlet",
    480,
    122,
    "start",
    px(78),
    py(690)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.gasLiftFlow",
    480,
    160,
    "start",
    px(88),
    py(820)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.liftedFlow",
    480,
    200,
    "start",
    px(12),
    py(740)
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendGasLiftFlow",
      "completionModels.schematic.legendLiftedProduction",
    ],
  };
}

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

function drawSsdPanel(
  cx: number,
  open: boolean,
  shapes: SchematicShape[],
  labels: CompletionSchematicLabel[]
): void {
  const dims = COMPLETION_MODEL_METADATA.ssd_sleeve.referenceDimensions;
  const s = 0.225;
  const sr = 0.36;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 236 - mm * s;
  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const housingInnerR = 54;
  const boreR = dims.throughBoreId / 2;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;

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
      ? "completionModels.schematic.ssdOpenTitle"
      : "completionModels.schematic.ssdClosedTitle",
    cx,
    18,
    "middle",
    undefined,
    undefined,
    undefined,
    open ? "annulus" : "muted"
  );

  // Casing annulus reference
  shapes.push({
    kind: "rect",
    x: px(-casingIdR),
    y: py(len),
    w: px(casingIdR) - px(-casingIdR),
    h: py(0) - py(len),
    fillTone: "annulus",
    tone: "annulus",
    strokeWidth: 0.6,
    opacity: 0.16,
  });
  sectionWalls(
    shapes,
    px,
    py,
    0,
    len,
    casingOuterR,
    casingIdR,
    "metal",
    "metalDark",
    0,
    0.45
  );

  // Bore interior and housing/end connections
  shapes.push({
    kind: "rect",
    x: px(-boreR),
    y: py(len),
    w: px(boreR) - px(-boreR),
    h: py(0) - py(len),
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
    housingInnerR,
    "metal"
  );
  sectionWalls(shapes, px, py, len - connLen, len, connR, boreR, "machined");

  // Shifting sleeve (open: aligned; closed: shifted +34 mm)
  const sleeveY0 = open ? 130 : 164;
  const sleeveY1 = open ? 610 : 644;
  const sleeveOuterR = 48;
  for (const sign of [-1, 1] as const) {
    const rIn = sign * boreR;
    const rOut = sign * sleeveOuterR;
    shapes.push({
      kind: "rect",
      x: px(Math.min(rIn, rOut)),
      y: py(sleeveY1),
      w: px(Math.max(rIn, rOut)) - px(Math.min(rIn, rOut)),
      h: py(sleeveY0) - py(sleeveY1),
      fillTone: "machined",
      tone: "metalDark",
      strokeWidth: 0.8,
    });
  }

  // Representative shifting profile grooves inside the upper sleeve
  const grooveRows = [sleeveY0 + 24, sleeveY0 + 48, sleeveY0 + 72];
  for (const y of grooveRows) {
    shapes.push(
      {
        kind: "rect",
        x: px(-sleeveOuterR),
        y: py(y + 8),
        w: px(-(sleeveOuterR - 5)) - px(-sleeveOuterR),
        h: py(y - 8) - py(y + 8),
        rx: 1,
        fillTone: "metal",
        tone: "metalDark",
        strokeWidth: 0.6,
      },
      {
        kind: "rect",
        x: px(sleeveOuterR - 5),
        y: py(y + 8),
        w: px(sleeveOuterR) - px(sleeveOuterR - 5),
        h: py(y - 8) - py(y + 8),
        rx: 1,
        fillTone: "metal",
        tone: "metalDark",
        strokeWidth: 0.6,
      }
    );
  }

  // Upper and lower elastomer seal stacks on the shifting sleeve
  const sealRows: Array<{ y: number; upper: boolean }> = [
    { y: sleeveY0 + 108, upper: true },
    { y: sleeveY0 + 132, upper: true },
    { y: sleeveY0 + 356, upper: false },
    { y: sleeveY0 + 380, upper: false },
    { y: sleeveY0 + 404, upper: false },
  ];
  for (const seal of sealRows) {
    for (const sign of [-1, 1] as const) {
      const rIn = sign * sleeveOuterR;
      const rOut = sign * (housingInnerR - 0.5);
      shapes.push({
        kind: "rect",
        x: px(Math.min(rIn, rOut)),
        y: py(seal.y + 11),
        w: px(Math.max(rIn, rOut)) - px(Math.min(rIn, rOut)),
        h: py(seal.y - 11) - py(seal.y + 11),
        fillTone: "elastomer",
        tone: "elastomer",
        strokeWidth: 0.6,
      });
    }
  }

  // Communication ports: housing ports at rows 300 & 400; sleeve ports move with sleeve
  const housingRows = [300, 400];
  const sleeveShift = open ? 0 : 34;
  for (const sign of [-1, 1] as const) {
    for (const y of housingRows) {
      const rOuter = sign * bodyR;
      const rInner = sign * housingInnerR;
      if (open) {
        shapes.push({
          kind: "rect",
          x: px(Math.min(sign * sleeveOuterR, rOuter)),
          y: py(y + 11),
          w: px(Math.max(sign * sleeveOuterR, rOuter)) - px(Math.min(sign * sleeveOuterR, rOuter)),
          h: py(y - 11) - py(y + 11),
          rx: 1,
          fillTone: "bore",
          tone: "annulus",
          strokeWidth: 0.8,
        });
        shapes.push({
          kind: "rect",
          x: px(Math.min(sign * boreR, sign * sleeveOuterR)),
          y: py(y + 11),
          w: px(Math.max(sign * boreR, sign * sleeveOuterR)) - px(Math.min(sign * boreR, sign * sleeveOuterR)),
          h: py(y - 11) - py(y + 11),
          rx: 1,
          fillTone: "bore",
          tone: "annulus",
          strokeWidth: 0.8,
        });
      } else {
        shapes.push({
          kind: "rect",
          x: px(Math.min(rInner, rOuter)),
          y: py(y + 11),
          w: px(Math.max(rInner, rOuter)) - px(Math.min(rInner, rOuter)),
          h: py(y - 11) - py(y + 11),
          rx: 1,
          fillTone: "bore",
          tone: "muted",
          strokeWidth: 0.7,
        });
      }
    }
    // Sleeve ports (aligned in open panel, visibly offset in closed panel)
    for (const y of housingRows) {
      const sy = y + sleeveShift;
      shapes.push({
        kind: "rect",
        x: px(Math.min(sign * boreR, sign * sleeveOuterR)),
        y: py(sy + 11),
        w: px(Math.max(sign * boreR, sign * sleeveOuterR)) - px(Math.min(sign * boreR, sign * sleeveOuterR)),
        h: py(sy - 11) - py(sy + 11),
        rx: 1,
        fillTone: "bore",
        tone: open ? "annulus" : "muted",
        strokeWidth: 0.8,
      });
    }
  }

  // Tubing-to-annulus communication arrows only in the open state
  if (open) {
    for (const y of housingRows) {
      for (const sign of [-1, 1] as const) {
        shapes.push(
          ...flowPath(
            [
              [px(sign * 6), py(y)],
              [px(sign * casingIdR), py(y)],
            ],
            "annulus",
            true
          )
        );
      }
    }
  }

  // Callout labels
  schematicLabel(
    labels,
    "completionModels.parts.shiftingProfile",
    cx - 44,
    68,
    "end",
    px(-44),
    py(grooveRows[1])
  );
  schematicLabel(
    labels,
    "completionModels.parts.upperSealStack",
    cx - 44,
    104,
    "end",
    px(-51),
    py(sleeveY0 + 120)
  );
  schematicLabel(
    labels,
    "completionModels.parts.shiftingSleeve",
    cx - 44,
    140,
    "end",
    px(-43),
    py(sleeveY0 + 200)
  );
  schematicLabel(
    labels,
    "completionModels.parts.lowerSealStack",
    cx - 44,
    178,
    "end",
    px(-51),
    py(sleeveY0 + 380)
  );
  schematicLabel(
    labels,
    "completionModels.parts.communicationPorts",
    cx - 44,
    216,
    "end",
    px(-62),
    py(400)
  );
  schematicLabel(
    labels,
    open
      ? "completionModels.schematic.circulationFlow"
      : "completionModels.schematic.ssdIsolated",
    cx + 44,
    112,
    "start",
    open ? px(18) : px(0),
    open ? py(300) : py(400),
    undefined,
    open ? "annulus" : "muted"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.throughBoreValue",
    cx + 44,
    170,
    "start",
    px(12),
    py(220),
    `Ø${dims.throughBoreId} mm`
  );
}

export function buildSsdSleeveSchematic(): CompletionSchematicData {
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  drawSsdPanel(174, true, shapes, labels);
  drawSsdPanel(506, false, shapes, labels);
  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendCirculationPath",
      "completionModels.schematic.legendElastomerContact",
    ],
  };
}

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


export function buildStormChokeSscsvSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.storm_choke_sscsv.referenceDimensions;
  const cx = 340;
  const s = 0.24;
  const sr = 0.68;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 238 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];

  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const orificeR = 19;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;

  // Casing reference & centerline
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
  axisLine(shapes, cx, py(len + 25), py(-25));

  // Through-bore background
  shapes.push({
    kind: "rect",
    x: px(-boreR),
    y: py(len),
    w: px(boreR) - px(-boreR),
    h: py(0) - py(len),
    fillTone: "bore",
    tone: "bore",
    strokeWidth: 0.5,
  });

  // Connections & outer housing
  sectionWalls(shapes, px, py, 0, connLen, connR, boreR, "machined");
  sectionWalls(
    shapes,
    px,
    py,
    connLen,
    len - connLen,
    bodyR,
    boreR,
    "metal"
  );
  sectionWalls(shapes, px, py, len - connLen, len, connR, boreR, "machined");

  // Orifice / bean restriction
  const orificeY = len / 2;
  sectionWalls(
    shapes,
    px,
    py,
    orificeY - 22,
    orificeY + 22,
    boreR,
    orificeR,
    "machined"
  );

  // Spring-loaded poppet (closed against orifice seat)
  shapes.push({
    kind: "rect",
    x: px(-orificeR - 4),
    y: py(orificeY - 6),
    w: px(orificeR + 4) - px(-orificeR - 4),
    h: py(orificeY - 26) - py(orificeY - 6),
    fillTone: "elastomer",
    tone: "metalDark",
    rx: 2,
    strokeWidth: 0.9,
  });

  // Closing spring (zig-zag above poppet)
  const springY1 = orificeY + 35;
  const springY2 = orificeY + 125;
  for (let side of [-1, 1] as const) {
    const sx = px(side * (boreR - 6));
    const pts: string[] = [];
    const coils = 6;
    for (let i = 0; i <= coils; i++) {
      const y = springY1 + (i / coils) * (springY2 - springY1);
      const dx = i % 2 === 0 ? -4 : 4;
      pts.push(`${i === 0 ? "M" : "L"} ${(sx + dx).toFixed(1)} ${py(y).toFixed(1)}`);
    }
    shapes.push({
      kind: "path",
      d: pts.join(" "),
      tone: "machined",
      fillTone: "none",
      strokeWidth: 1.4,
    });
  }

  // Surge closure flow arrows (blocked at poppet)
  shapes.push(
    ...flowPath(
      [
        [cx, py(60)],
        [cx, py(orificeY - 45)],
      ],
      "production",
      true
    )
  );
  shapes.push({
    kind: "line",
    annotation: true,
    x1: cx - 14,
    y1: py(orificeY - 34),
    x2: cx + 14,
    y2: py(orificeY - 34),
    tone: "accent",
    strokeWidth: 2,
  });

  // Labels
  schematicLabel(
    labels,
    "completionModels.parts.safetyValveHousing",
    170,
    py(len * 0.78),
    "end",
    px(-bodyR),
    py(len * 0.78)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.orificeBean",
    170,
    py(orificeY),
    "end",
    px(-orificeR),
    py(orificeY)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.springLoadedPoppet",
    170,
    py(orificeY - 22),
    "end",
    px(-orificeR - 4),
    py(orificeY - 16),
    undefined,
    "accent"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.closingSpring",
    505,
    py(orificeY + 80),
    "start",
    px(boreR - 4),
    py(orificeY + 80)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.noControlLine",
    505,
    py(len * 0.78),
    "start",
    px(bodyR),
    py(len * 0.78),
    undefined,
    "muted"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.surgeAutoClosure",
    505,
    py(orificeY - 45),
    "start",
    cx + 14,
    py(orificeY - 34),
    undefined,
    "accent"
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendProductionFlow",
      "completionModels.schematic.legendPressureBlocked",
    ],
  };
}

export function buildBpvWellheadPlugSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.bpv_wellhead_plug.referenceDimensions;
  const cx = 340;
  const s = 0.68;
  const sr = 0.78;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 228 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];

  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const threadR = dims.connectionOd / 2;
  const hangerR = threadR + 22;

  // Tubing hanger profile reference
  sectionWalls(
    shapes,
    px,
    py,
    -15,
    len + 15,
    hangerR,
    threadR + 2,
    "annulus",
    "metalDark",
    0,
    0.35
  );
  axisLine(shapes, cx, py(len + 25), py(-25));

  // Internal bore
  shapes.push({
    kind: "rect",
    x: px(-boreR),
    y: py(len),
    w: px(boreR) - px(-boreR),
    h: py(0) - py(len),
    fillTone: "bore",
    tone: "bore",
    strokeWidth: 0.5,
  });

  // Lower & upper external threads + main body
  sectionWalls(shapes, px, py, 0, 70, threadR, boreR, "machined");
  sectionWalls(shapes, px, py, 70, len - 70, bodyR, boreR, "metal");
  sectionWalls(shapes, px, py, len - 70, len, threadR, boreR, "machined");

  // Elastomer seal rings
  for (const sy of [50, len - 54]) {
    sectionWalls(shapes, px, py, sy, sy + 10, threadR + 2, bodyR - 2, "elastomer");
  }

  // Spring-loaded check dart / poppet (closed against upward pressure)
  const dartY = len / 2;
  shapes.push({
    kind: "rect",
    x: px(-boreR + 4),
    y: py(dartY + 10),
    w: px(boreR - 4) - px(-boreR + 4),
    h: py(dartY - 18) - py(dartY + 10),
    fillTone: "machined",
    tone: "metalDark",
    rx: 3,
    strokeWidth: 0.9,
  });

  // Closing spring above dart
  const springY1 = dartY + 14;
  const springY2 = dartY + 56;
  for (const side of [-1, 1] as const) {
    const sx = px(side * (boreR - 10));
    const pts: string[] = [];
    const coils = 5;
    for (let i = 0; i <= coils; i++) {
      const y = springY1 + (i / coils) * (springY2 - springY1);
      const dx = i % 2 === 0 ? -4 : 4;
      pts.push(`${i === 0 ? "M" : "L"} ${(sx + dx).toFixed(1)} ${py(y).toFixed(1)}`);
    }
    shapes.push({
      kind: "path",
      d: pts.join(" "),
      tone: "machined",
      fillTone: "none",
      strokeWidth: 1.4,
    });
  }

  // Upward wellbore pressure blocked arrow
  shapes.push(
    ...flowPath(
      [
        [cx, py(10)],
        [cx, py(dartY - 30)],
      ],
      "production",
      true
    )
  );
  shapes.push({
    kind: "line",
    annotation: true,
    x1: cx - 16,
    y1: py(dartY - 24),
    x2: cx + 16,
    y2: py(dartY - 24),
    tone: "accent",
    strokeWidth: 2,
  });

  // Labels
  schematicLabel(
    labels,
    "completionModels.schematic.hangerProfile",
    165,
    py(len * 0.85),
    "end",
    px(-hangerR),
    py(len * 0.85),
    undefined,
    "muted"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.externalThreads",
    165,
    py(35),
    "end",
    px(-threadR),
    py(35)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.elastomerSeals",
    165,
    py(len - 49),
    "end",
    px(-threadR - 2),
    py(len - 49)
  );

  schematicLabel(
    labels,
    "completionModels.schematic.checkDartPoppet",
    510,
    py(dartY),
    "start",
    px(boreR - 4),
    py(dartY),
    undefined,
    "accent"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.closingSpring",
    510,
    py(dartY + 35),
    "start",
    px(boreR - 8),
    py(dartY + 35)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.wellborePressureBlocked",
    510,
    py(dartY - 28),
    "start",
    cx + 16,
    py(dartY - 24),
    undefined,
    "accent"
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendProductionFlow",
      "completionModels.schematic.legendPressureBlocked",
    ],
  };
}

