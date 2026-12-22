import { COMPLETION_MODEL_METADATA } from "../metadata";
import { TUBING_VARIANTS } from "../productionTubing";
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


export function buildProductionTubingSchematic(
  variantKey?: string
): CompletionSchematicData {
  const variant =
    TUBING_VARIANTS[variantKey ?? '2-7/8"'] ?? TUBING_VARIANTS['2-7/8"'];
  const cx = 340;
  const len = variant.overallLength;
  const connLen = variant.connectionLength;
  const s = 216 / len;
  const sr = 1.05;
  const px = (mm: number) => cx + mm * sr;
  const py = (mm: number) => 238 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];

  const bodyR = variant.bodyOd / 2;
  const boreR = variant.boreId / 2;
  const upsetR = variant.upsetOd / 2;
  const couplingR = variant.couplingOd / 2;

  // Centerline
  axisLine(shapes, cx, py(len + 24), py(-24));

  // Through-bore interior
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

  // Lower EUE coupling box collar
  sectionWalls(shapes, px, py, 0, connLen, couplingR, boreR, "machined");

  // Tubing body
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

  // Upper EUE upset pin
  sectionWalls(
    shapes,
    px,
    py,
    len - connLen,
    len,
    upsetR,
    boreR,
    "machined"
  );

  // Thread rings on upper pin (illustrative)
  for (let i = 0; i < 6; i++) {
    const ty = len - connLen + 24 + i * 8;
    shapes.push(
      {
        kind: "line",
        x1: px(-upsetR),
        y1: py(ty),
        x2: px(-upsetR + 3),
        y2: py(ty),
        tone: "metalDark",
        strokeWidth: 0.8,
      },
      {
        kind: "line",
        x1: px(upsetR - 3),
        y1: py(ty),
        x2: px(upsetR),
        y2: py(ty),
        tone: "metalDark",
        strokeWidth: 0.8,
      }
    );
  }

  // Production flow path (annotation)
  shapes.push(
    ...flowPath(
      [
        [cx, py(20)],
        [cx, py(len - 20)],
      ],
      "production",
      true
    )
  );

  // Dimension lines (annotation)
  const odDimY = py(len * 0.55);
  shapes.push(
    {
      kind: "line",
      annotation: true,
      x1: px(-bodyR),
      y1: odDimY,
      x2: px(bodyR),
      y2: odDimY,
      tone: "accent",
      strokeWidth: 1.1,
    },
    {
      kind: "line",
      annotation: true,
      x1: px(-boreR),
      y1: py(len * 0.38),
      x2: px(boreR),
      y2: py(len * 0.38),
      tone: "bore",
      strokeWidth: 1.1,
    }
  );

  // Labels
  schematicLabel(
    labels,
    "completionModels.schematic.eueUpsetPin",
    175,
    py(len - connLen * 0.45),
    "end",
    px(-upsetR),
    py(len - connLen * 0.45)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.tubingBody",
    175,
    py(len * 0.68),
    "end",
    px(-bodyR),
    py(len * 0.68)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.eueCouplingBox",
    175,
    py(connLen * 0.5),
    "end",
    px(-couplingR),
    py(connLen * 0.5)
  );

  schematicLabel(
    labels,
    "completionModels.schematic.nominalOd",
    495,
    py(len * 0.55),
    "start",
    px(bodyR),
    odDimY,
    `${variant.nominalOd} (${variant.bodyOd.toFixed(1)} mm)`,
    "accent"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.boreId",
    495,
    py(len * 0.38),
    "start",
    px(boreR),
    py(len * 0.38),
    `${variant.boreId.toFixed(1)} mm`,
    "bore"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.wallThicknessRep",
    495,
    py(len * 0.22),
    "start",
    px((bodyR + boreR) / 2),
    py(len * 0.22),
    `${variant.wallThickness.toFixed(2)} mm`
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: ["completionModels.schematic.legendProductionFlow"],
  };
}

