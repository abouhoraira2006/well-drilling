import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, flowPath } from "./shared";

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

