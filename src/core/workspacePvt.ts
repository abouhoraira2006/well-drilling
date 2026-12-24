import type { PvtFluidModel } from "../types/pvt";

function isFiniteInRange(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

export function isValidPvtFluidModel(value: unknown): value is PvtFluidModel {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const v = value as Record<string, unknown>;
  if (
    typeof v.id !== "string" ||
    v.id.trim().length === 0 ||
    v.id.length > 80 ||
    typeof v.name !== "string" ||
    v.name.trim().length === 0 ||
    v.name.length > 120
  ) {
    return false;
  }
  if (v.correlation !== "standing" && v.correlation !== "vasquez_beggs") {
    return false;
  }
  return (
    isFiniteInRange(v.api_gravity, 5, 80) &&
    isFiniteInRange(v.gas_sg, 0.5, 2.0) &&
    isFiniteInRange(v.initial_gor_sm3_sm3, 0, 2_000) &&
    isFiniteInRange(v.reservoir_temp_c, 0, 350) &&
    isFiniteInRange(v.water_salinity_ppm, 0, 400_000) &&
    isFiniteInRange(v.water_cut_pct, 0, 100)
  );
}

export function canonicalizeValue(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map(canonicalizeValue);
  }
  if (typeof val === "object" && val !== null) {
    const record = val as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const child = record[key];
      if (child !== undefined) {
        sorted[key] = canonicalizeValue(child);
      }
    }
    return sorted;
  }
  return val;
}
