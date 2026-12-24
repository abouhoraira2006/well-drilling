import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls } from "./shared";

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

