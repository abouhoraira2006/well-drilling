import { TUBING_VARIANTS } from "../productionTubing";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import { VIEWBOX, axisLine, flowPath, schematicLabel, sectionWalls } from "./shared";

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

