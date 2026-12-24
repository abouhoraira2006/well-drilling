import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, flowPath, schematicLabel, sectionWalls } from "./shared";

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

