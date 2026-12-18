export type UnitSystem = "metric" | "us_oilfield";

export function fmtDepth(meters: number, sys: UnitSystem, decimals = 1): string {
  if (sys === "us_oilfield") {
    return `${(meters * 3.28084).toFixed(decimals)} ft`;
  }
  return `${meters.toFixed(decimals)} m`;
}

export function fmtPressure(bar: number, sys: UnitSystem, decimals = 0): string {
  if (sys === "us_oilfield") {
    return `${(bar * 14.5038).toFixed(decimals)} psi`;
  }
  return `${bar.toFixed(decimals)} bar`;
}

export function fmtMw(sg: number, sys: UnitSystem): string {
  if (sys === "us_oilfield") {
    return `${(sg * 8.3454).toFixed(2)} ppg`;
  }
  return `${sg.toFixed(2)} g/cm³`;
}

export function fmtFlow(lpm: number, sys: UnitSystem): string {
  if (sys === "us_oilfield") {
    return `${(lpm * 0.264172).toFixed(0)} gpm`;
  }
  return `${lpm.toFixed(0)} L/m`;
}

export function fmtRop(mPerHr: number, sys: UnitSystem): string {
  if (sys === "us_oilfield") {
    return `${(mPerHr * 3.28084).toFixed(1)} ft/h`;
  }
  return `${mPerHr.toFixed(1)} m/h`;
}

export function fmtWeight(tons: number, sys: UnitSystem): string {
  if (sys === "us_oilfield") {
    return `${(tons * 2.20462).toFixed(1)} klbs`;
  }
  return `${tons.toFixed(1)} t`;
}

export function fmtVolume(m3: number, sys: UnitSystem): string {
  if (sys === "us_oilfield") {
    return `${(m3 * 6.28981).toFixed(2)} bbl`;
  }
  return `${m3.toFixed(2)} m³`;
}
