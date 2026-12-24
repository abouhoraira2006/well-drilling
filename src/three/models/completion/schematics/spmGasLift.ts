import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls } from "./shared";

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

