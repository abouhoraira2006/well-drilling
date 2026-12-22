import { COMPLETION_MODEL_METADATA } from "../metadata";
import type {
  CompletionSchematicData,
  CompletionSchematicLabel,
  SchematicShape,
} from "../types";
import {
  VIEWBOX,
  axisLine,
  flowPath,
  schematicLabel,
  sectionWalls,
} from "./shared";

export function buildPerforatingGunSchematic(): CompletionSchematicData {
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

