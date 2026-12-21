import { COMPLETION_MODEL_METADATA } from "./metadata";
import { TUBING_VARIANTS } from "./productionTubing";
import type {
  CompletionModelKey,
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
  SchematicTone,
} from "./types";

const VIEWBOX = "0 0 680 260";

function flowPath(
  points: Array<[number, number]>,
  tone: SchematicTone,
  dashed = true
): SchematicShape[] {
  const d = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const shapes: SchematicShape[] = [
    {
      kind: "path",
      annotation: true,
      d,
      tone,
      strokeWidth: 1.7,
      dash: dashed,
      opacity: 0.85,
    },
  ];
  if (points.length >= 2) {
    const [x1, y1] = points[points.length - 2];
    const [x2, y2] = points[points.length - 1];
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const len = 6.5;
    const spread = 0.48;
    const p1 = `${(x2).toFixed(1)},${(y2).toFixed(1)}`;
    const p2 = `${(x2 - Math.cos(ang - spread) * len).toFixed(1)},${(
      y2 -
      Math.sin(ang - spread) * len
    ).toFixed(1)}`;
    const p3 = `${(x2 - Math.cos(ang + spread) * len).toFixed(1)},${(
      y2 -
      Math.sin(ang + spread) * len
    ).toFixed(1)}`;
    shapes.push({
      kind: "polygon",
      annotation: true,
      points: `${p1} ${p2} ${p3}`,
      fillTone: tone,
      tone,
      strokeWidth: 0.5,
    });
  }
  return shapes;
}

function sectionWalls(
  shapes: SchematicShape[],
  px: (mm: number) => number,
  py: (mm: number) => number,
  y0: number,
  y1: number,
  outerR: number,
  innerR: number,
  fillTone: SchematicTone,
  tone: SchematicTone = "metalDark",
  rx = 0,
  opacity = 1
): void {
  const top = py(y1);
  const height = Math.max(py(y0) - top, 1);
  shapes.push(
    {
      kind: "rect",
      x: px(-outerR),
      y: top,
      w: Math.max(px(-innerR) - px(-outerR), 1),
      h: height,
      rx,
      tone,
      fillTone,
      strokeWidth: 0.8,
      opacity,
    },
    {
      kind: "rect",
      x: px(innerR),
      y: top,
      w: Math.max(px(outerR) - px(innerR), 1),
      h: height,
      rx,
      tone,
      fillTone,
      strokeWidth: 0.8,
      opacity,
    }
  );
}

function sidePolygon(
  shapes: SchematicShape[],
  sign: -1 | 1,
  px: (mm: number) => number,
  py: (mm: number) => number,
  points: Array<[number, number]>,
  fillTone: SchematicTone,
  tone: SchematicTone = "metalDark",
  opacity = 1
): void {
  const pts = points
    .map(([r, y]) => `${px(r * sign).toFixed(1)},${py(y).toFixed(1)}`)
    .join(" ");
  shapes.push({
    kind: "polygon",
    points: pts,
    tone,
    fillTone,
    strokeWidth: 0.7,
    opacity,
  });
}

function schematicLabel(
  labels: CompletionSchematicLabel[],
  textKey: string,
  x: number,
  y: number,
  anchor: "start" | "middle" | "end",
  targetX?: number,
  targetY?: number,
  value?: string,
  tone?: SchematicTone
): void {
  const label: CompletionSchematicLabel = {
    textKey,
    x,
    y,
    anchor,
  };
  if (tone) label.tone = tone;
  if (value !== undefined) label.value = value;
  if (targetX !== undefined && targetY !== undefined) {
    const startX = x + (anchor === "end" ? 5 : anchor === "start" ? -5 : 0);
    label.leader = { x1: startX, y1: y, x2: targetX, y2: targetY };
  }
  labels.push(label);
}

function axisLine(
  shapes: SchematicShape[],
  x: number,
  y1: number,
  y2: number
): void {
  shapes.push({
    kind: "line",
    x1: x,
    y1,
    x2: x,
    y2,
    tone: "muted",
    strokeWidth: 0.8,
    dash: true,
    opacity: 0.55,
  });
}

function buildWellheadSchematic(): CompletionSchematicData {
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

function buildXmasTreeSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.xmas_tree.referenceDimensions;
  const s = 210 / dims.overallLength;
  const cx = 340;
  const px = (x: number) => cx + x * s;
  const py = (mm: number) => 232 - mm * s;
  const shapes: SchematicShape[] = [];

  const flangeR = dims.connectionOd / 2;
  const bodyR = 120;
  const teeR = 135;
  const neckR = 95;
  const valveAt = (yCenter: number, height: number, flangeH: number) => {
    shapes.push({
      kind: "rect",
      x: px(-bodyR),
      y: py(yCenter + height / 2),
      w: bodyR * 2 * s,
      h: height * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.85,
    });
    for (const sgn of [-1, 1] as const) {
      const fTop = yCenter + sgn * (height / 2 + flangeH);
      const fBot = yCenter + sgn * (height / 2);
      shapes.push({
        kind: "rect",
        x: px(-150),
        y: py(Math.max(fTop, fBot)),
        w: 300 * s,
        h: flangeH * s,
        tone: "metalDark",
        fillTone: "metalDark",
        opacity: 0.9,
      });
    }
  };

  // Centerline
  shapes.push({
    kind: "line",
    x1: cx,
    y1: 12,
    x2: cx,
    y2: 242,
    tone: "muted",
    strokeWidth: 0.8,
    dash: true,
    opacity: 0.5,
  });

  // Wellhead connection flange
  shapes.push({
    kind: "rect",
    x: px(-flangeR),
    y: py(70),
    w: flangeR * 2 * s,
    h: 70 * s,
    tone: "metalDark",
    fillTone: "metalDark",
    opacity: 0.9,
  });

  // Neck spools
  for (const [y1, y2] of [
    [360, 400],
    [690, 740],
    [1160, 1200],
  ]) {
    shapes.push({
      kind: "rect",
      x: px(-neckR),
      y: py(y2),
      w: neckR * 2 * s,
      h: (y2 - y1) * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.8,
    });
  }

  // Lower master valve (manual)
  valveAt(230, 260, 30);
  // Upper master valve
  valveAt(560, 260, 30);
  // Swab valve
  valveAt(1345, 230, 30);

  // LMV manual bonnet + handwheel on -X
  shapes.push(
    {
      kind: "rect",
      x: px(-218),
      y: py(215 + 76),
      w: 98 * s,
      h: 152 * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.8,
    },
    {
      kind: "line",
      x1: px(-218),
      y1: py(215),
      x2: px(-345),
      y2: py(215),
      tone: "machined",
      strokeWidth: 2.2,
    },
    {
      kind: "circle",
      cx: px(-345),
      cy: py(215),
      r: 128 * s,
      tone: "accent",
      fillTone: "none",
      strokeWidth: 1.5,
    },
    {
      kind: "line",
      x1: px(-345),
      y1: py(215 - 128),
      x2: px(-345),
      y2: py(215 + 128),
      tone: "accent",
      strokeWidth: 1.1,
    },
    {
      kind: "line",
      x1: px(-345 - 128),
      y1: py(215),
      x2: px(-345 + 128),
      y2: py(215),
      tone: "accent",
      strokeWidth: 1.1,
    }
  );

  // UMV hydraulic actuator on -X
  shapes.push(
    {
      kind: "rect",
      x: px(-218),
      y: py(545 + 88),
      w: 96 * s,
      h: 176 * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.8,
    },
    {
      kind: "rect",
      x: px(-437),
      y: py(545 + 98),
      w: 200 * s,
      h: 196 * s,
      tone: "injection",
      fillTone: "injection",
      opacity: 0.35,
    },
    {
      kind: "line",
      x1: px(-437),
      y1: py(545),
      x2: px(-548),
      y2: py(545),
      tone: "machined",
      strokeWidth: 2.4,
    },
    {
      kind: "rect",
      x: px(-310),
      y: py(545 + 98 + 30),
      w: 26 * s,
      h: 34 * s,
      tone: "injection",
      fillTone: "injection",
      opacity: 0.6,
    },
    {
      kind: "rect",
      x: px(-400),
      y: py(545 + 98 + 30),
      w: 26 * s,
      h: 34 * s,
      tone: "injection",
      fillTone: "injection",
      opacity: 0.6,
    }
  );

  // Production tee body + flanges
  shapes.push(
    {
      kind: "rect",
      x: px(-teeR),
      y: py(1130),
      w: teeR * 2 * s,
      h: 360 * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.85,
    },
    {
      kind: "rect",
      x: px(-160),
      y: py(770),
      w: 320 * s,
      h: 30 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "rect",
      x: px(-160),
      y: py(1160),
      w: 320 * s,
      h: 30 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    }
  );

  // Wing assemblies (production +X, kill -X)
  for (const side of [-1, 1] as const) {
    shapes.push(
      {
        kind: "rect",
        x: side > 0 ? px(135) : px(-256),
        y: py(950 + 72),
        w: (256 - 135) * s,
        h: 144 * s,
        tone: "metal",
        fillTone: "metal",
        opacity: 0.8,
      },
      {
        kind: "rect",
        x: side > 0 ? px(270) : px(-444),
        y: py(950 + 98),
        w: (444 - 270) * s,
        h: 196 * s,
        tone: "metal",
        fillTone: "metal",
        opacity: 0.85,
      },
      {
        kind: "rect",
        x: side > 0 ? px(444) : px(-600),
        y: py(950 + 58),
        w: (600 - 444) * s,
        h: 116 * s,
        tone: "metalDark",
        fillTone: "metalDark",
        opacity: 0.8,
      },
      {
        kind: "rect",
        x: side > 0 ? px(600) : px(-634),
        y: py(950 + (side > 0 ? 100 : 95)),
        w: 34 * s,
        h: (side > 0 ? 200 : 190) * s,
        tone: "metalDark",
        fillTone: "metalDark",
        opacity: 0.9,
      },
      {
        kind: "line",
        x1: px(side * 350),
        y1: py(950 + 98),
        x2: px(side * 350),
        y2: py(1186),
        tone: "machined",
        strokeWidth: 2,
      },
      {
        kind: "circle",
        cx: px(side * 350),
        cy: py(1186),
        r: 92 * s,
        tone: "accent",
        fillTone: "none",
        strokeWidth: 1.4,
      },
      {
        kind: "line",
        x1: px(side * 350 - 92),
        y1: py(1186),
        x2: px(side * 350 + 92),
        y2: py(1186),
        tone: "accent",
        strokeWidth: 1,
      },
      {
        kind: "line",
        x1: px(side * 350),
        y1: py(1186 - 92),
        x2: px(side * 350),
        y2: py(1186 + 92),
        tone: "accent",
        strokeWidth: 1,
      }
    );
  }

  // Swab valve handwheel (axis +Z, faces viewer)
  shapes.push(
    {
      kind: "circle",
      cx,
      cy: py(1345),
      r: 118 * s * 2.2,
      tone: "accent",
      fillTone: "none",
      strokeWidth: 1.5,
    },
    {
      kind: "line",
      x1: cx - 118 * s * 2.2,
      y1: py(1345),
      x2: cx + 118 * s * 2.2,
      y2: py(1345),
      tone: "accent",
      strokeWidth: 1,
    },
    {
      kind: "line",
      x1: cx,
      y1: py(1345) - 118 * s * 2.2,
      x2: cx,
      y2: py(1345) + 118 * s * 2.2,
      tone: "accent",
      strokeWidth: 1,
    }
  );

  // Tree cap + top eye
  shapes.push(
    {
      kind: "rect",
      x: px(-160),
      y: py(1520),
      w: 320 * s,
      h: 30 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "polygon",
      points: [
        [px(-125), py(1520)],
        [px(125), py(1520)],
        [px(125), py(1620)],
        [px(82), py(1655)],
        [px(-82), py(1655)],
        [px(-125), py(1620)],
      ]
        .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
        .join(" "),
      tone: "metal",
      fillTone: "metal",
      opacity: 0.85,
    },
    {
      kind: "circle",
      cx,
      cy: py(1705),
      r: 26 * s,
      tone: "metalDark",
      fillTone: "none",
      strokeWidth: 1.3,
    }
  );

  // Pressure-tap symbols on the tree body
  shapes.push(
    {
      kind: "rect",
      x: px(teeR),
      y: py(1040 + 22),
      w: 46 * s,
      h: 44 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "circle",
      cx: px(teeR + 72),
      cy: py(1040),
      r: 34 * s,
      tone: "accent",
      fillTone: "none",
      strokeWidth: 1.3,
    },
    {
      kind: "rect",
      x: px(-teeR - 40),
      y: py(860 + 18),
      w: 40 * s,
      h: 36 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    }
  );

  // Flow arrows: production up + right; injection from left into tree downward
  shapes.push(
    ...flowPath(
      [
        [cx, py(4)],
        [cx, py(950)],
        [px(628), py(950)],
      ],
      "production"
    )
  );
  shapes.push(
    ...flowPath(
      [
        [px(-628), py(950)],
        [cx, py(950)],
        [cx, py(690)],
      ],
      "injection"
    )
  );

  const labels: CompletionSchematicLabel[] = [
    {
      textKey: "completionModels.parts.treeCap",
      x: 228,
      y: 28,
      anchor: "end",
      leader: { x1: 232, y1: 28, x2: cx - 6, y2: py(1660) },
    },
    {
      textKey: "completionModels.parts.swabValve",
      x: 228,
      y: 56,
      anchor: "end",
      leader: { x1: 232, y1: 56, x2: cx - 14, y2: py(1345) },
    },
    {
      textKey: "completionModels.parts.killWingValve",
      x: 228,
      y: 90,
      anchor: "end",
      leader: { x1: 232, y1: 90, x2: px(-350) + 12, y2: py(1130) },
    },
    {
      textKey: "completionModels.schematic.upperMasterHydraulic",
      x: 228,
      y: 158,
      anchor: "end",
      leader: { x1: 232, y1: 158, x2: px(-437), y2: py(545) },
    },
    {
      textKey: "completionModels.schematic.lowerMasterManual",
      x: 228,
      y: 204,
      anchor: "end",
      leader: { x1: 232, y1: 204, x2: px(-345) - 12, y2: py(215) },
    },
    {
      textKey: "completionModels.parts.productionWingValve",
      x: 456,
      y: 56,
      anchor: "start",
      leader: { x1: 452, y1: 56, x2: px(350) + 6, y2: py(1130) },
    },
    {
      textKey: "completionModels.parts.chokeInterface",
      x: 456,
      y: 92,
      anchor: "start",
      leader: { x1: 452, y1: 92, x2: px(617), y2: py(950 - 90) },
    },
    {
      textKey: "completionModels.parts.pressureTaps",
      x: 456,
      y: 136,
      anchor: "start",
      leader: { x1: 452, y1: 136, x2: px(teeR + 72) + 4, y2: py(1040) },
    },
    {
      textKey: "completionModels.schematic.wellbore",
      x: 456,
      y: 204,
      anchor: "start",
      leader: { x1: 452, y1: 204, x2: cx + 4, y2: py(24) },
    },
  ];

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendProductionFlow",
      "completionModels.schematic.legendInjectionFlow",
    ],
  };
}

function buildProdChokeSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.prod_choke.referenceDimensions;
  const s = 0.3;
  const cx = 340;
  const px = (x: number) => cx + x * s;
  const py = (mm: number) => 140 - mm * s;
  const shapes: SchematicShape[] = [];

  const flangeR = dims.connectionOd / 2;
  const boreR = dims.throughBoreId / 2;

  shapes.push({
    kind: "line",
    x1: cx,
    y1: 10,
    x2: cx,
    y2: 244,
    tone: "muted",
    strokeWidth: 0.8,
    dash: true,
    opacity: 0.5,
  });

  // Outer body silhouette (both halves)
  const rightProfile: Array<[number, number]> = [
    [flangeR, -280],
    [flangeR, -240],
    [58, -240],
    [58, -130],
    [95, -110],
    [95, 110],
    [58, 130],
    [58, 190],
    [75, 190],
    [75, 214],
    [64, 214],
    [64, 295],
    [44, 295],
    [44, 314],
    [36, 314],
    [36, 330],
  ];
  const silhouette = [
    ...rightProfile.map(([r, y]) => [px(r), py(y)] as const),
    ...rightProfile
      .slice()
      .reverse()
      .map(([r, y]) => [px(-r), py(y)] as const),
    [px(-flangeR), py(-280)],
  ];
  shapes.push({
    kind: "polygon",
    points: silhouette
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" "),
    tone: "metal",
    fillTone: "metal",
    opacity: 0.85,
    strokeWidth: 1.3,
  });

  // Outlet neck + flange (+X, upper chamber elevation y = +54)
  const outletY = 54;
  shapes.push(
    {
      kind: "rect",
      x: px(86),
      y: py(outletY + 44),
      w: (190 - 86) * s,
      h: 88 * s,
      tone: "metal",
      fillTone: "metal",
      opacity: 0.85,
    },
    {
      kind: "rect",
      x: px(190),
      y: py(outletY + flangeR),
      w: (230 - 190) * s,
      h: flangeR * 2 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    }
  );

  // Internal cavities (drawn as background cutouts over the metal)
  const cavity = (x: number, yTopModel: number, w: number, hModel: number) => {
    shapes.push({
      kind: "rect",
      x: px(x),
      y: py(yTopModel),
      w: w * s,
      h: hModel * s,
      tone: "metalDark",
      fillTone: "bg",
      opacity: 1,
      strokeWidth: 0.8,
    });
  };
  cavity(-boreR, -100, boreR * 2, 180);
  cavity(-50, -10, 100, 85);
  cavity(-47, 18, 94, 28);
  cavity(-50, 90, 100, 72);
  cavity(-30, 190, 60, 100);
  cavity(-18, 295, 36, 105);
  cavity(-14, 330, 28, 35);
  // Outlet bore from upper chamber through body wall and side outlet
  cavity(45, outletY + 24, 185, 48);

  // Flow arrows (schematic)
  shapes.push(
    ...flowPath(
      [
        [cx, py(-270)],
        [cx, py(-130)],
      ],
      "production"
    ),
    ...flowPath(
      [
        [cx, py(54)],
        [px(214), py(54)],
      ],
      "production"
    )
  );

  // Seat ring (sectioned left/right of the throat)
  shapes.push(
    {
      kind: "rect",
      x: px(-46),
      y: py(16),
      w: 28 * s,
      h: 26 * s,
      tone: "machined",
      fillTone: "machined",
      opacity: 0.9,
    },
    {
      kind: "rect",
      x: px(18),
      y: py(16),
      w: 28 * s,
      h: 26 * s,
      tone: "machined",
      fillTone: "machined",
      opacity: 0.9,
    }
  );

  // Tapered needle (solid profile)
  const needleProfile: Array<[number, number]> = [
    [0.6, -4],
    [3, -1],
    [11, 14],
    [15, 30],
    [15, 58],
    [11, 84],
    [12, 96],
  ];
  const needlePoints = [
    ...needleProfile.map(([r, y]) => [px(r), py(y)] as const),
    ...needleProfile
      .slice()
      .reverse()
      .map(([r, y]) => [px(-r), py(y)] as const),
  ];
  shapes.push({
    kind: "polygon",
    points: needlePoints
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" "),
    tone: "machined",
    fillTone: "machined",
    opacity: 0.95,
    strokeWidth: 1.2,
  });

  // Stem
  shapes.push({
    kind: "rect",
    x: px(-12),
    y: py(360),
    w: 24 * s,
    h: 264 * s,
    tone: "machined",
    fillTone: "machined",
    opacity: 0.95,
  });

  // Stem packing stack
  for (const pyBand of [236, 256, 276]) {
    shapes.push(
      {
        kind: "rect",
        x: px(-18),
        y: py(pyBand + 18),
        w: 6 * s,
        h: 18 * s,
        tone: "elastomer",
        fillTone: "elastomer",
      },
      {
        kind: "rect",
        x: px(12),
        y: py(pyBand + 18),
        w: 6 * s,
        h: 18 * s,
        tone: "elastomer",
        fillTone: "elastomer",
      }
    );
  }

  // Gland nut section
  for (const side of [-1, 1] as const) {
    const pts = [
      [14 * side, 295],
      [44 * side, 295],
      [44 * side, 314],
      [36 * side, 314],
      [36 * side, 330],
      [14 * side, 330],
    ];
    if (pts[0][0] > pts[1][0]) pts.reverse();
    shapes.push({
      kind: "polygon",
      points: pts
        .map(([r, y]) => `${px(r).toFixed(1)},${py(y).toFixed(1)}`)
        .join(" "),
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    });
  }

  // Handwheel hub + edge-on wheel bar
  shapes.push(
    {
      kind: "rect",
      x: px(-24),
      y: py(374),
      w: 48 * s,
      h: 30 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "rect",
      x: px(-102),
      y: py(382),
      w: 204 * s,
      h: 20 * s,
      rx: 3,
      tone: "accent",
      fillTone: "accent",
      opacity: 0.85,
    }
  );

  // Pressure taps
  shapes.push(
    {
      kind: "rect",
      x: px(-145),
      y: py(-35),
      w: 55 * s,
      h: 40 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "rect",
      x: px(-171),
      y: py(-41),
      w: 26 * s,
      h: 28 * s,
      tone: "accent",
      fillTone: "accent",
      opacity: 0.85,
    },
    {
      kind: "rect",
      x: px(132),
      y: py(137),
      w: 36 * s,
      h: 39 * s,
      tone: "metalDark",
      fillTone: "metalDark",
      opacity: 0.9,
    },
    {
      kind: "rect",
      x: px(137),
      y: py(152),
      w: 26 * s,
      h: 15 * s,
      tone: "accent",
      fillTone: "accent",
      opacity: 0.85,
    }
  );

  // Throttling zone highlight ring
  shapes.push({
    kind: "circle",
    cx: px(10),
    cy: py(4),
    r: 13,
    tone: "accent",
    fillTone: "none",
    strokeWidth: 1.2,
    dash: true,
  });

  const labels: CompletionSchematicLabel[] = [
    {
      textKey: "completionModels.parts.handwheel",
      x: 228,
      y: 28,
      anchor: "end",
      leader: { x1: 232, y1: 28, x2: px(-102) + 4, y2: py(372) },
    },
    {
      textKey: "completionModels.parts.stem",
      x: 228,
      y: 54,
      anchor: "end",
      leader: { x1: 232, y1: 54, x2: px(-10), y2: py(315) },
    },
    {
      textKey: "completionModels.parts.bonnet",
      x: 228,
      y: 76,
      anchor: "end",
      leader: { x1: 232, y1: 76, x2: px(-58), y2: py(230) },
    },
    {
      textKey: "completionModels.parts.needle",
      x: 228,
      y: 110,
      anchor: "end",
      leader: { x1: 232, y1: 110, x2: px(-14), y2: py(48) },
    },
    {
      textKey: "completionModels.parts.seat",
      x: 228,
      y: 136,
      anchor: "end",
      leader: { x1: 232, y1: 136, x2: px(-32), y2: py(4) },
    },
    {
      textKey: "completionModels.parts.upstreamTap",
      x: 228,
      y: 160,
      anchor: "end",
      leader: { x1: 232, y1: 160, x2: px(-171) + 3, y2: py(-55) },
    },
    {
      textKey: "completionModels.schematic.inletFlow",
      x: 228,
      y: 214,
      anchor: "end",
      leader: { x1: 232, y1: 214, x2: px(-boreR), y2: py(-240) },
    },
    {
      textKey: "completionModels.parts.packing",
      x: 456,
      y: 54,
      anchor: "start",
      leader: { x1: 452, y1: 54, x2: px(17), y2: py(275) },
    },
    {
      textKey: "completionModels.parts.downstreamTap",
      x: 456,
      y: 88,
      anchor: "start",
      leader: { x1: 452, y1: 88, x2: px(168), y2: py(140) },
    },
    {
      textKey: "completionModels.schematic.throttlingZone",
      x: 456,
      y: 118,
      anchor: "start",
      leader: { x1: 452, y1: 118, x2: px(16), y2: py(4) },
    },
    {
      textKey: "completionModels.schematic.outletFlow",
      x: 456,
      y: 170,
      anchor: "start",
      leader: { x1: 452, y1: 170, x2: px(212), y2: py(54) },
    },
  ];

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendProductionFlow",
      "completionModels.schematic.legendThrottleGap",
    ],
  };
}

function buildPermanentPackerSchematic(): CompletionSchematicData {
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

function buildRetrievablePackerSchematic(): CompletionSchematicData {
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

function buildSlottedLinerSchematic(): CompletionSchematicData {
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

function buildWireWrappedScreenSchematic(): CompletionSchematicData {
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

function buildSwellablePackerSchematic(): CompletionSchematicData {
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

function buildSpmGasLiftSchematic(): CompletionSchematicData {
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

function buildScssvValveSchematic(): CompletionSchematicData {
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

function buildSsdSleeveSchematic(): CompletionSchematicData {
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

function buildLandingNippleSchematic(): CompletionSchematicData {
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

function buildMuleShoeSchematic(): CompletionSchematicData {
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

function buildPerforatingGunSchematic(): CompletionSchematicData {
  const dims = COMPLETION_MODEL_METADATA.perforating_gun.referenceDimensions;
  const cx = 340;
  const s = 0.16;
  const px = (mm: number) => cx + mm * s;
  const py = (mm: number) => 232 - mm * s;
  const shapes: SchematicShape[] = [];
  const labels: CompletionSchematicLabel[] = [];
  const len = dims.overallLength;
  const bodyR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const connR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;
  const cementR = casingOuterR + 18;
  const formationR = cementR + 40;

  // Centerline
  axisLine(shapes, cx, py(len + 10), py(-10));

  // Formation (outermost layer)
  sectionWalls(shapes, px, py, -10, len + 10, formationR, cementR, "metalDark", "metalDark", 0, 0.25);

  // Cement sheath
  sectionWalls(shapes, px, py, -10, len + 10, cementR, casingOuterR, "metal", "metalDark", 0, 0.6);

  // Casing reference
  sectionWalls(shapes, px, py, -10, len + 10, casingOuterR, casingIdR, "metal", "metalDark", 0, 0.8);

  // Carrier tube body
  sectionWalls(shapes, px, py, connLen, len - connLen, bodyR, boreR, "machined", "metalDark", 0);

  // Tandem sub connections
  sectionWalls(shapes, px, py, 0, connLen, connR, boreR, "metal", "metalDark", 0);
  sectionWalls(shapes, px, py, len - connLen, len, connR, boreR, "metal", "metalDark", 0);

  // Phased ports (representative 60° spiral - show 3 ports on one side)
  const portY = [340, 540, 740, 940];
  for (const y of portY) {
    shapes.push({
      kind: "circle",
      cx: px(bodyR),
      cy: py(y),
      r: 6 * s,
      tone: "bore",
      fillTone: "bore",
      strokeWidth: 0.8,
    });
    shapes.push({
      kind: "circle",
      cx: px(bodyR + 8),
      cy: py(y),
      r: 4 * s,
      tone: "copper",
      fillTone: "copper",
      strokeWidth: 0.6,
    });
  }

  // Detonating cord in bore
  shapes.push({
    kind: "line",
    x1: cx,
    y1: py(connLen),
    x2: cx,
    y2: py(len - connLen),
    tone: "copper",
    strokeWidth: 2.5,
    dash: true,
    opacity: 0.9,
  });

  // Charge jet arrows (schematic - not to scale)
  for (const y of [540, 740]) {
    shapes.push(
      ...flowPath(
        [
          [px(bodyR), py(y)],
          [px(formationR), py(y)],
        ],
        "accent",
        true
      )
    );
  }

  // Labels
  schematicLabel(
    labels,
    "completionModels.parts.tandemSubUpper",
    160,
    40,
    "end",
    px(-connR),
    py(len - 40)
  );
  schematicLabel(
    labels,
    "completionModels.parts.carrierTube",
    160,
    80,
    "end",
    px(-bodyR),
    py(900)
  );
  schematicLabel(
    labels,
    "completionModels.parts.phasedPorts",
    160,
    120,
    "end",
    px(-bodyR),
    py(740)
  );
  schematicLabel(
    labels,
    "completionModels.parts.shapedChargeCases",
    160,
    150,
    "end",
    px(-bodyR - 10),
    py(540)
  );
  schematicLabel(
    labels,
    "completionModels.parts.detonatingCord",
    160,
    190,
    "end",
    px(-8),
    py(640)
  );
  schematicLabel(
    labels,
    "completionModels.parts.tandemSubLower",
    160,
    230,
    "end",
    px(-connR),
    py(60)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.chargeJet",
    500,
    60,
    "start",
    px(formationR - 20),
    py(740),
    undefined,
    "accent"
  );
  schematicLabel(
    labels,
    "completionModels.schematic.formation",
    500,
    100,
    "start",
    px(formationR),
    py(200)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.cementSheath",
    500,
    140,
    "start",
    px(cementR),
    py(200)
  );
  schematicLabel(
    labels,
    "completionModels.parts.casingReference",
    500,
    180,
    "start",
    px(casingIdR),
    py(200)
  );
  schematicLabel(
    labels,
    "completionModels.schematic.notToScale",
    500,
    230,
    "start"
  );

  return {
    viewBox: VIEWBOX,
    shapes,
    labels,
    flowLegendKeys: [
      "completionModels.schematic.legendChargeJet",
      "completionModels.schematic.legendDetonatingCord",
    ],
  };
}

function buildProductionTubingSchematic(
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

function buildStormChokeSscsvSchematic(): CompletionSchematicData {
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

function buildBpvWellheadPlugSchematic(): CompletionSchematicData {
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

export function buildCompletionSchematic(
  key: CompletionModelKey,
  variant?: string
): CompletionSchematicData {
  switch (key) {
    case "wellhead_spool":
      return buildWellheadSchematic();
    case "xmas_tree":
      return buildXmasTreeSchematic();
    case "prod_choke":
      return buildProdChokeSchematic();
    case "permanent_packer":
      return buildPermanentPackerSchematic();
    case "retrievable_packer":
      return buildRetrievablePackerSchematic();
    case "slotted_liner":
      return buildSlottedLinerSchematic();
    case "wire_wrapped_screen":
      return buildWireWrappedScreenSchematic();
    case "swellable_packer":
      return buildSwellablePackerSchematic();
    case "spm_gas_lift":
      return buildSpmGasLiftSchematic();
    case "scssv_valve":
      return buildScssvValveSchematic();
    case "ssd_sleeve":
      return buildSsdSleeveSchematic();
    case "landing_nipple":
      return buildLandingNippleSchematic();
    case "mule_shoe":
      return buildMuleShoeSchematic();
    case "perforating_gun":
      return buildPerforatingGunSchematic();
    case "production_tubing":
      return buildProductionTubingSchematic(variant);
    case "storm_choke_sscsv":
      return buildStormChokeSscsvSchematic();
    case "bpv_wellhead_plug":
      return buildBpvWellheadPlugSchematic();
  }
}
