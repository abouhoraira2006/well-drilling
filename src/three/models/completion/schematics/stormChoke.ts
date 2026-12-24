import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls } from "./shared";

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

