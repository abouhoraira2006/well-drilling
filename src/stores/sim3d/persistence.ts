import type { AppTheme, PrimaryModule, UiFontScale, ViewportMode } from "./types";
import type { UnitSystem } from "../../utils/units";

export function loadSavedTheme(): AppTheme {
  if (typeof window === "undefined") return "dark";
  return window.localStorage.getItem("wd_theme") === "light" ? "light" : "dark";
}

export function loadSavedUnits(): UnitSystem {
  if (typeof window === "undefined") return "metric";
  return window.localStorage.getItem("wd_units") === "us_oilfield" ? "us_oilfield" : "metric";
}

export function loadSavedAutoMitigate(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("wd_auto_mitigate") === "true";
}

export function loadSavedShowPlaybook(): boolean {
  if (typeof window === "undefined") return true;
  const saved = window.localStorage.getItem("wd_show_playbook");
  return saved === null ? true : saved === "true";
}

export function loadSavedHighlightControls(): boolean {
  if (typeof window === "undefined") return true;
  const saved = window.localStorage.getItem("wd_highlight_controls");
  return saved === null ? true : saved === "true";
}

export function loadSavedFontScale(): UiFontScale {
  if (typeof window === "undefined") return "normal";
  const v = window.localStorage.getItem("wd_font_scale");
  return v === "large" || v === "xlarge" ? v : "normal";
}

export function applyFontScale(scale: UiFontScale) {
  if (typeof document === "undefined") return;
  document.documentElement.style.fontSize =
    scale === "xlarge" ? "18.5px" : scale === "large" ? "17px" : "16px";
}

export function loadSavedSidePanelWidth(): number | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem("wd_side_panel_width");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 240 && n <= 520 ? n : null;
}

export function loadSavedViewportModes(): Record<PrimaryModule, ViewportMode> {
  const defaults: Record<PrimaryModule, ViewportMode> = {
    drilling: "3d",
    well_control: "3d",
  };
  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem("wd_viewport_mode_by_module");
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<PrimaryModule, unknown>>;
    return {
      drilling: parsed?.drilling === "2d" ? "2d" : "3d",
      well_control: parsed?.well_control === "2d" ? "2d" : "3d",
    };
  } catch {
    return defaults;
  }
}

export const initialTheme = loadSavedTheme();
export const initialFontScale = loadSavedFontScale();
if (typeof document !== "undefined") {
  document.documentElement.dataset.theme = initialTheme;
  applyFontScale(initialFontScale);
}
