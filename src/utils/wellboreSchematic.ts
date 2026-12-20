import type { CampaignState, CasingStage } from "../types/physics";

export const SCHEMATIC_VIEWBOX = {
  width: 780,
  height: 640,
  axisX: 86,
  plotRight: 764,
  plotTop: 98,
  plotBottom: 612,
  wellCx: 320,
  maxDepthM: 3500,
} as const;

export const SCHEMATIC_PLOT_HEIGHT =
  SCHEMATIC_VIEWBOX.plotBottom - SCHEMATIC_VIEWBOX.plotTop;

export interface CasingVisualSpec {
  stage: number;
  holeHalfW: number;
  casingHalfW: number;
  cementThickness: number;
  isLiner: boolean;
}

const STAGE_GEOMETRY: Record<number, CasingVisualSpec> = {
  1: { stage: 1, holeHalfW: 44, casingHalfW: 36, cementThickness: 7, isLiner: false },
  2: { stage: 2, holeHalfW: 34, casingHalfW: 27, cementThickness: 6.5, isLiner: false },
  3: { stage: 3, holeHalfW: 24, casingHalfW: 18, cementThickness: 5.5, isLiner: false },
  4: { stage: 4, holeHalfW: 16, casingHalfW: 11.5, cementThickness: 4, isLiner: true },
};

export interface DepthTick {
  depthM: number;
  y: number;
  major: boolean;
}

export interface ComputedCasingVisual extends CasingVisualSpec {
  stageData: CasingStage;
  yTop: number;
  yBottom: number;
  installed: boolean;
  activelyCementing: boolean;
  cementTopY: number;
  cementBottomY: number;
  cementInsideHeight: number;
  cementInsideY: number;
}

export interface GasBubblePoint {
  cx: number;
  cy: number;
  r: number;
}

export interface KickZoneVisual {
  active: boolean;
  yTop: number;
  yBottom: number;
  bubbles: GasBubblePoint[];
}

export function clampDepthM(depthM: number, maxDepthM = SCHEMATIC_VIEWBOX.maxDepthM): number {
  if (!Number.isFinite(depthM)) return 0;
  return Math.min(maxDepthM, Math.max(0, depthM));
}

export function depthMToSvgY(
  depthM: number,
  maxDepthM = SCHEMATIC_VIEWBOX.maxDepthM
): number {
  const ratio = clampDepthM(depthM, maxDepthM) / maxDepthM;
  return SCHEMATIC_VIEWBOX.plotTop + ratio * SCHEMATIC_PLOT_HEIGHT;
}

export function buildDepthTicks(maxDepthM = SCHEMATIC_VIEWBOX.maxDepthM): DepthTick[] {
  const ticks: DepthTick[] = [];
  for (let d = 0; d <= maxDepthM; d += 100) {
    ticks.push({
      depthM: d,
      y: depthMToSvgY(d, maxDepthM),
      major: d % 500 === 0,
    });
  }
  return ticks;
}

export function getCasingVisualSpec(stage: number): CasingVisualSpec {
  return (
    STAGE_GEOMETRY[stage] ?? {
      stage,
      holeHalfW: 16,
      casingHalfW: 11.5,
      cementThickness: 4,
      isLiner: stage >= 4,
    }
  );
}

/**
 * Computes pure visual casing geometry from live Rust CampaignState and casing schedule.
 * No physics calculations are performed or duplicated here.
 */
export function computeCasingVisuals(
  casingProgram: CasingStage[],
  state: Pick<CampaignState, "tvd_m" | "last_casing_shoe_m"> | null,
  cementShoeM: number,
  cementProgress: number
): ComputedCasingVisual[] {
  const lastShoe = state?.last_casing_shoe_m ?? 0;
  const clampedProg = Math.min(1, Math.max(0, cementProgress));

  return casingProgram.map((stageData) => {
    const spec = getCasingVisualSpec(stageData.stage);
    const yTop = depthMToSvgY(stageData.top_m);
    const yBottom = depthMToSvgY(stageData.bottom_m);
    const height = Math.max(2, yBottom - yTop);

    const installed = lastShoe >= stageData.bottom_m;
    const activelyCementing =
      clampedProg > 0.01 && Math.abs(cementShoeM - stageData.bottom_m) <= 60;

    let cementTopY = yTop;
    let cementBottomY = yBottom;
    let cementInsideY = yTop;
    let cementInsideHeight = 0;

    if (activelyCementing) {
      if (clampedProg < 0.5) {
        cementInsideHeight = height * (clampedProg / 0.5);
        cementInsideY = yTop;
        cementTopY = yBottom;
      } else {
        const annFrac = (clampedProg - 0.5) / 0.5;
        cementTopY = yBottom - height * annFrac;
        cementBottomY = yBottom;
      }
    }

    return {
      ...spec,
      stageData,
      yTop,
      yBottom,
      installed,
      activelyCementing,
      cementTopY,
      cementBottomY,
      cementInsideHeight,
      cementInsideY,
    };
  });
}

/**
 * Computes deterministic annular gas bubble positions for an active kick/blowout.
 */
export function computeKickZoneVisual(
  state: Pick<
    CampaignState,
    "kick_active" | "influx_volume_m3" | "gas_top_depth_m" | "tvd_m" | "op_state"
  > | null
): KickZoneVisual {
  const active =
    Boolean(state) &&
    (state!.op_state === "blowout" || (state!.kick_active && state!.influx_volume_m3 > 0.01));

  if (!active || !state) {
    return { active: false, yTop: 0, yBottom: 0, bubbles: [] };
  }

  const bottomDepth = clampDepthM(Math.max(10, state.tvd_m));
  const rawTop =
    state.op_state === "blowout"
      ? 0
      : Math.min(bottomDepth - 40, state.gas_top_depth_m);
  const topDepth = clampDepthM(Math.max(0, rawTop));

  const yTop = depthMToSvgY(topDepth);
  const yBottom = depthMToSvgY(bottomDepth);
  const spanY = Math.max(18, yBottom - yTop);
  const count = Math.min(14, Math.max(4, Math.round(4 + state.influx_volume_m3 * 2.5)));

  const bubbles: GasBubblePoint[] = [];
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0.5 : i / (count - 1);
    const side = i % 2 === 0 ? -1 : 1;
    const cy = yTop + frac * spanY;
    // Slight expansion closer to surface
    const r = Math.min(4.8, Math.max(2.1, 2.2 + (1 - frac) * 2.1));
    const offset = 10.5 + (i % 3) * 1.4;
    bubbles.push({
      cx: SCHEMATIC_VIEWBOX.wellCx + side * offset,
      cy,
      r,
    });
  }

  return { active: true, yTop, yBottom, bubbles };
}

/**
 * Determines open-hole visual half-width based on active Rust hole diameter.
 */
export function holeDiameterToHalfWidth(holeDiameterIn: number): number {
  if (holeDiameterIn >= 22) return 44;
  if (holeDiameterIn >= 15) return 34;
  if (holeDiameterIn >= 10) return 24;
  return 16;
}
