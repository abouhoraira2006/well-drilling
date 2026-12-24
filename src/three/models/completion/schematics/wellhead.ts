import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, flowPath } from "./shared";

export function buildWellheadSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.wellhead_spool.referenceDimensions;
  const s = 0.158;
  const cx = 340;
  const px = (x: number) => cx + x * s;
  const py = (mm: number) => 232 - mm * s;
  const shapes: SchematicShape[] = [];

  const casingIdR = (dims.referenceCasingId ?? 220) / 2;
  const casingOuterR = casingIdR + 12.25;
  const bodyR = dims.bodyOd / 2;
  const bowlR = 150;
  const boreR = dims.throughBoreId / 2;
  const tubingOuterR = (dims.referenceTubingOd ?? 73) / 2;
  const flangeR = dims.connectionOd / 2;
  const flangeT = dims.connectionLength;
  const casingStubH = 180;
  const bottomFlangeTop = casingStubH + flangeT;
  const topFlangeBottom = dims.overallLength - flangeT;
  const shoulderY = 680;
  const bowlStraightY = shoulderY + 60;
  const outletY = 860;

  // Centerline
  shapes.push({
    kind: "line",
    x1: cx,
    y1: 14,
    x2: cx,
    y2: 242,
    tone: "muted",
    strokeWidth: 0.8,
    dash: true,
    opacity: 0.55,
  });

  // Casing stub (reference below spool)
  const stubTop = py(casingStubH);
  const stubH = py(0) - stubTop;
  shapes.push(
    {
      kind: "rect",
      x: px(-casingOuterR),
      y: stubTop,
      w: (casingOuterR - casingIdR) * s,
      h: stubH,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.7,
    },
    {
      kind: "rect",
      x: px(casingIdR),
      y: stubTop,
      w: (casingOuterR - casingIdR) * s,
      h: stubH,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.7,
    }
  );

  // Annulus shading in the casing/tubing reference section
  shapes.push(
    {
      kind: "rect",
      x: px(-casingIdR),
      y: stubTop,
      w: (casingIdR - tubingOuterR) * s,
      h: stubH,
      tone: "annulus",
      fillTone: "annulus",
      opacity: 0.16,
      strokeWidth: 0,
    },
    {
      kind: "rect",
      x: px(tubingOuterR),
      y: stubTop,
      w: (casingIdR - tubingOuterR) * s,
      h: stubH,
      tone: "annulus",
      fillTone: "annulus",
      opacity: 0.16,
      strokeWidth: 0,
    }
  );

  // Tubing stub walls + bore
  shapes.push({
    kind: "rect",
    x: px(-boreR),
    y: py(430),
    w: boreR * 2 * s,
    h: py(0) - py(430),
    tone: "bore",
    fillTone: "bore",
    strokeWidth: 0.8,
  });
  shapes.push(
    {
      kind: "rect",
      x: px(-tubingOuterR),
      y: py(430),
      w: (tubingOuterR - boreR) * s,
      h: py(0) - py(430),
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.8,
    },
    {
      kind: "rect",
      x: px(boreR),
      y: py(430),
      w: (tubingOuterR - boreR) * s,
      h: py(0) - py(430),
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.8,
    }
  );

  // Annulus space above hanger neck (visible cut half)
  shapes.push({
    kind: "rect",
    x: px(-bowlR),
    y: py(topFlangeBottom),
    w: (bowlR - 85) * s,
    h: py(782) - py(topFlangeBottom),
    tone: "annulus",
    fillTone: "annulus",
    opacity: 0.18,
    strokeWidth: 0,
  });

  // Left spool body wall (sectioned)
  const leftWall = [
    [px(-bodyR), py(bottomFlangeTop)],
    [px(-casingIdR), py(bottomFlangeTop)],
    [px(-casingIdR), py(shoulderY)],
    [px(-bowlR), py(bowlStraightY)],
    [px(-bowlR), py(topFlangeBottom)],
    [px(-bodyR), py(topFlangeBottom)],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  shapes.push({
    kind: "polygon",
    points: leftWall,
    tone: "metal",
    fillTone: "metal",
    opacity: 0.85,
    strokeWidth: 1.2,
  });

  // Right body exterior half
  shapes.push({
    kind: "rect",
    x: cx,
    y: py(topFlangeBottom),
    w: bodyR * s,
    h: py(bottomFlangeTop) - py(topFlangeBottom),
    tone: "metal",
    fillTone: "metal",
    opacity: 0.85,
    strokeWidth: 1.2,
  });

  // Flanges
  shapes.push(
    {
      kind: "rect",
      x: px(-flangeR),
      y: py(bottomFlangeTop),
      w: flangeR * 2 * s,
      h: flangeT * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "rect",
      x: px(-flangeR),
      y: py(dims.overallLength),
      w: flangeR * 2 * s,
      h: flangeT * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    }
  );

  // Tubing hanger (left cut half)
  const hangerPts = [
    [px(-85), py(900)],
    [px(-85), py(782)],
    [px(-143), py(782)],
    [px(-143), py(738)],
    [px(-95), py(660)],
    [px(-95), py(432)],
    [px(-boreR), py(432)],
    [px(-boreR), py(900)],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  shapes.push({
    kind: "polygon",
    points: hangerPts,
    tone: "machined",
    fillTone: "machined",
    opacity: 0.55,
    strokeWidth: 1.3,
  });

  // Hanger seals (span the radial gap between hanger OD and spool bowl bore)
  for (const sealY of [500, 592]) {
    shapes.push({
      kind: "rect",
      x: px(-(casingIdR - 0.5)),
      y: py(sealY + 20),
      w: (casingIdR - 0.5 - 95.5) * s,
      h: 20 * s,
      tone: "elastomer",
      fillTone: "elastomer",
      opacity: 1,
      strokeWidth: 0.8,
    });
  }

  // Landing shoulder highlight line
  shapes.push({
    kind: "line",
    x1: px(-casingIdR),
    y1: py(shoulderY),
    x2: px(-bowlR),
    y2: py(bowlStraightY),
    tone: "accent",
    strokeWidth: 1.6,
  });

  // Annulus outlets (both sides, simplified exterior elevation)
  for (const side of [-1, 1] as const) {
    const yTop = py(outletY + 46);
    const yBot = py(outletY - 46);
    shapes.push({
      kind: "rect",
      x: side > 0 ? px(bodyR) : px(-300),
      y: yTop,
      w: (300 - bodyR) * s,
      h: yBot - yTop,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.8,
    });
    const vx = side * 390;
    shapes.push({
      kind: "rect",
      x: px(vx - 62),
      y: py(outletY + 68),
      w: 124 * s,
      h: 136 * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.85,
    });
    shapes.push({
      kind: "rect",
      x: px(vx - 14),
      y: py(outletY + 250),
      w: 28 * s,
      h: 182 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.85,
    });
    shapes.push({
      kind: "circle",
      cx: px(vx),
      cy: py(outletY + 252),
      r: 76 * s,
      tone: "accent",
      fillTone: "none",
      strokeWidth: 1.4,
    });
    shapes.push({
      kind: "line",
      x1: px(vx - 76),
      y1: py(outletY + 252),
      x2: px(vx + 76),
      y2: py(outletY + 252),
      tone: "accent",
      strokeWidth: 1.1,
    });
    shapes.push({
      kind: "line",
      x1: px(vx),
      y1: py(outletY + 252 - 76),
      x2: px(vx),
      y2: py(outletY + 252 + 76),
      tone: "accent",
      strokeWidth: 1.1,
    });
    shapes.push({
      kind: "rect",
      x: side > 0 ? px(480) : px(-510),
      y: py(outletY + 78),
      w: 30 * s,
      h: 156 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    });
    // End flange dark bore
    shapes.push({
      kind: "circle",
      cx: px(side * 508),
      cy: py(outletY),
      r: 18 * s,
      tone: "bore",
      fillTone: "bore",
      strokeWidth: 0.8,
    });
    // Outward annulus flow arrows
    shapes.push(
      ...flowPath(
        [
          [px(side * 520), py(outletY)],
          [px(side * 560), py(outletY)],
        ],
        "annulus"
      )
    );
  }

  // Lockdown screw on the intact exterior side
  shapes.push(
    {
      kind: "rect",
      x: px(bodyR - 2),
      y: py(774),
      w: 26 * s,
      h: 28 * s,
      tone: "metalDark",
      fillTone: "metalDark",
    },
    {
      kind: "rect",
      x: px(bodyR + 24),
      y: py(784),
      w: 28 * s,
      h: 48 * s,
      tone: "accent",
      fillTone: "accent",
      opacity: 0.9,
    }
  );

  const labels: CompletionSchematicLabel[] = [
    {
      textKey: "completionModels.parts.spoolBody",
      x: 228,
      y: 44,
      anchor: "end",
      leader: { x1: 232, y1: 44, x2: px(-bodyR) + 2, y2: py(1080) },
    },
    {
      textKey: "completionModels.schematic.annulus",
      x: 228,
      y: 70,
      anchor: "end",
      leader: { x1: 232, y1: 70, x2: px(-120), y2: py(1020) },
    },
    {
      textKey: "completionModels.parts.tubingHanger",
      x: 228,
      y: 98,
      anchor: "end",
      leader: { x1: 232, y1: 98, x2: px(-85) + 2, y2: py(840) },
    },
    {
      textKey: "completionModels.schematic.landingShoulder",
      x: 228,
      y: 126,
      anchor: "end",
      leader: { x1: 232, y1: 126, x2: px(-128), y2: py(700) },
    },
    {
      textKey: "completionModels.parts.hangerSeals",
      x: 228,
      y: 152,
      anchor: "end",
      leader: { x1: 232, y1: 152, x2: px(-108), y2: py(602) },
    },
    {
      textKey: "completionModels.schematic.boreValue",
      value: `Ø${dims.throughBoreId}`,
      x: 228,
      y: 186,
      anchor: "end",
      leader: { x1: 232, y1: 186, x2: cx - 4, y2: py(300) },
    },
    {
      textKey: "completionModels.parts.lockdownScrews",
      x: 456,
      y: 56,
      anchor: "start",
      leader: { x1: 452, y1: 56, x2: px(bodyR + 38), y2: py(770) },
    },
    {
      textKey: "completionModels.parts.annulusOutlet",
      x: 456,
      y: 96,
      anchor: "start",
      leader: { x1: 452, y1: 96, x2: px(390), y2: py(outletY + 68) },
    },
    {
      textKey: "completionModels.parts.casingStub",
      x: 456,
      y: 198,
      anchor: "start",
      leader: { x1: 452, y1: 198, x2: px(casingOuterR), y2: py(110) },
    },
  ];

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: ["completionModels.schematic.legendAnnulusFlow"],
  };
}

