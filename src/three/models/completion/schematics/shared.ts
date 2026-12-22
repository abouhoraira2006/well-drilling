import type {
  CompletionSchematicLabel,
  SchematicShape,
  SchematicTone,
} from "../types";

export const VIEWBOX = "0 0 680 260";

export function flowPath(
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
      fillTone: "none",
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

export function sectionWalls(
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

export function sidePolygon(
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

export function schematicLabel(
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

export function axisLine(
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

