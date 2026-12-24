/**
 * constants.ts — Shared Completion Scene Geometry Constants
 * --------------------------------------------------------
 * Shared +Y wellbore axis mapping constants used by the 3D Well Completion
 * assembly viewport (strata, casings, tubing, and tool placement).
 */
export const Y_SURFACE = 0.0;
export const Y_TD = -5.2;
export const RADIAL_SEG = 14;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
