import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, flowPath } from "./shared";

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

