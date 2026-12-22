import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import {
  VIEWBOX,
  flowPath,
} from "./shared";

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

export function buildXmasTreeSchematic(): CompletionSchematicData {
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

export function buildProdChokeSchematic(): CompletionSchematicData {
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

