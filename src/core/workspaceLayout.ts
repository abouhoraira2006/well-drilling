import { computed, reactive } from "vue";

export type DockDensity = "compact" | "normal" | "expanded";
export type ScreenProfile = "laptop" | "desktop" | "large";

export interface WorkspaceLayoutState {
  viewportWidth: number;
  viewportHeight: number;

  // Drilling & Well Control bottom dock
  drillingBottomHeightPx: number | null;
  drillingBottomCollapsed: boolean;
  drillingKpiCollapsed: boolean;
  drillingTimelineCollapsed: boolean;
  drillingFooterCollapsed: boolean;

  // Well Completion bottom dock & chrome
  completionBottomHeightPx: number | null;
  completionBottomCollapsed: boolean;
  completionKpiCollapsed: boolean;
}

const STORAGE_KEY = "wd_workspace_layout_v1";

export const DRILLING_DOCK_MIN = 78;
export const DRILLING_DOCK_MAX = 300;
export const COMPLETION_DOCK_MIN = 74;
export const COMPLETION_DOCK_MAX = 320;
export const DOCK_COLLAPSE_SNAP_PX = 52;

interface PersistedLayout {
  drillingBottomHeightPx?: number | null;
  drillingBottomCollapsed?: boolean;
  drillingKpiCollapsed?: boolean;
  drillingTimelineCollapsed?: boolean;
  drillingFooterCollapsed?: boolean;
  completionBottomHeightPx?: number | null;
  completionBottomCollapsed?: boolean;
  completionKpiCollapsed?: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function readViewport(): { w: number; h: number } {
  if (typeof window === "undefined") return { w: 1440, h: 900 };
  return { w: window.innerWidth, h: window.innerHeight };
}

function loadPersisted(): PersistedLayout {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedLayout;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function sanitizeHeight(val: unknown, min: number, max: number): number | null {
  if (typeof val !== "number" || !Number.isFinite(val)) return null;
  return clamp(Math.round(val), min, max);
}

const vp = readViewport();
const saved = loadPersisted();

const state = reactive<WorkspaceLayoutState>({
  viewportWidth: vp.w,
  viewportHeight: vp.h,
  drillingBottomHeightPx: sanitizeHeight(
    saved.drillingBottomHeightPx,
    DRILLING_DOCK_MIN,
    DRILLING_DOCK_MAX
  ),
  drillingBottomCollapsed: Boolean(saved.drillingBottomCollapsed),
  drillingKpiCollapsed: Boolean(saved.drillingKpiCollapsed),
  drillingTimelineCollapsed: Boolean(saved.drillingTimelineCollapsed),
  drillingFooterCollapsed: Boolean(saved.drillingFooterCollapsed),
  completionBottomHeightPx: sanitizeHeight(
    saved.completionBottomHeightPx,
    COMPLETION_DOCK_MIN,
    COMPLETION_DOCK_MAX
  ),
  completionBottomCollapsed: Boolean(saved.completionBottomCollapsed),
  completionKpiCollapsed: Boolean(saved.completionKpiCollapsed),
});

let resizeBound = false;
function handleViewportResize() {
  state.viewportWidth = window.innerWidth;
  state.viewportHeight = window.innerHeight;
}

export function ensureLayoutResizeListener() {
  if (resizeBound || typeof window === "undefined") return;
  resizeBound = true;
  window.addEventListener("resize", handleViewportResize, { passive: true });
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    const payload: PersistedLayout = {
      drillingBottomHeightPx: state.drillingBottomHeightPx,
      drillingBottomCollapsed: state.drillingBottomCollapsed,
      drillingKpiCollapsed: state.drillingKpiCollapsed,
      drillingTimelineCollapsed: state.drillingTimelineCollapsed,
      drillingFooterCollapsed: state.drillingFooterCollapsed,
      completionBottomHeightPx: state.completionBottomHeightPx,
      completionBottomCollapsed: state.completionBottomCollapsed,
      completionKpiCollapsed: state.completionKpiCollapsed,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function computeScreenProfile(w: number, h: number): ScreenProfile {
  if (w <= 1366 || h <= 780) return "laptop";
  if (w >= 1900 && h >= 1000) return "large";
  return "desktop";
}

export function computeDensity(heightPx: number): DockDensity {
  if (heightPx <= 102) return "compact";
  if (heightPx >= 176) return "expanded";
  return "normal";
}

/**
 * Smart auto height for the Drilling / Well Control bottom dock based on screen size.
 * Ensures the 3D/2D simulation viewport keeps generous vertical room on every display.
 */
export function computeAutoDrillingBottomHeight(w: number, h: number): number {
  const profile = computeScreenProfile(w, h);
  if (profile === "laptop") return clamp(Math.round(h * 0.145), 96, 118);
  if (profile === "large") return clamp(Math.round(h * 0.115), 110, 134);
  return clamp(Math.round(h * 0.132), 108, 128);
}

/**
 * Smart auto height for the Well Completion bottom dock based on screen size.
 */
export function computeAutoCompletionBottomHeight(w: number, h: number): number {
  const profile = computeScreenProfile(w, h);
  if (profile === "laptop") return clamp(Math.round(h * 0.17), 118, 148);
  if (profile === "large") return clamp(Math.round(h * 0.145), 138, 170);
  return clamp(Math.round(h * 0.16), 132, 162);
}

export function useWorkspaceLayout() {
  ensureLayoutResizeListener();

  const screenProfile = computed<ScreenProfile>(() =>
    computeScreenProfile(state.viewportWidth, state.viewportHeight)
  );

  const effectiveDrillingBottomHeight = computed<number>(() => {
    const maxAllowed = Math.max(
      DRILLING_DOCK_MIN,
      Math.min(DRILLING_DOCK_MAX, Math.round(state.viewportHeight * 0.42))
    );
    const raw =
      state.drillingBottomHeightPx ??
      computeAutoDrillingBottomHeight(state.viewportWidth, state.viewportHeight);
    return clamp(raw, DRILLING_DOCK_MIN, maxAllowed);
  });

  const drillingDockDensity = computed<DockDensity>(() =>
    computeDensity(effectiveDrillingBottomHeight.value)
  );

  const effectiveCompletionBottomHeight = computed<number>(() => {
    const maxAllowed = Math.max(
      COMPLETION_DOCK_MIN,
      Math.min(COMPLETION_DOCK_MAX, Math.round(state.viewportHeight * 0.45))
    );
    const raw =
      state.completionBottomHeightPx ??
      computeAutoCompletionBottomHeight(state.viewportWidth, state.viewportHeight);
    return clamp(raw, COMPLETION_DOCK_MIN, maxAllowed);
  });

  const completionDockDensity = computed<DockDensity>(() =>
    computeDensity(effectiveCompletionBottomHeight.value)
  );

  function setDrillingBottomHeight(px: number | null) {
    if (px === null) {
      state.drillingBottomHeightPx = null;
      persist();
      return;
    }
    const maxAllowed = Math.max(
      DRILLING_DOCK_MIN,
      Math.min(DRILLING_DOCK_MAX, Math.round(state.viewportHeight * 0.42))
    );
    state.drillingBottomHeightPx = clamp(Math.round(px), DRILLING_DOCK_MIN, maxAllowed);
    persist();
  }

  function setDrillingBottomCollapsed(val: boolean) {
    state.drillingBottomCollapsed = val;
    persist();
  }

  function toggleDrillingBottom() {
    state.drillingBottomCollapsed = !state.drillingBottomCollapsed;
    persist();
  }

  function setCompletionBottomHeight(px: number | null) {
    if (px === null) {
      state.completionBottomHeightPx = null;
      persist();
      return;
    }
    const maxAllowed = Math.max(
      COMPLETION_DOCK_MIN,
      Math.min(COMPLETION_DOCK_MAX, Math.round(state.viewportHeight * 0.45))
    );
    state.completionBottomHeightPx = clamp(Math.round(px), COMPLETION_DOCK_MIN, maxAllowed);
    persist();
  }

  function setCompletionBottomCollapsed(val: boolean) {
    state.completionBottomCollapsed = val;
    persist();
  }

  function toggleCompletionBottom() {
    state.completionBottomCollapsed = !state.completionBottomCollapsed;
    persist();
  }

  function toggleDrillingKpi() {
    state.drillingKpiCollapsed = !state.drillingKpiCollapsed;
    persist();
  }

  function toggleDrillingTimeline() {
    state.drillingTimelineCollapsed = !state.drillingTimelineCollapsed;
    persist();
  }

  function toggleDrillingFooter() {
    state.drillingFooterCollapsed = !state.drillingFooterCollapsed;
    persist();
  }

  function toggleCompletionKpi() {
    state.completionKpiCollapsed = !state.completionKpiCollapsed;
    persist();
  }

  function resetAllWorkspaceLayouts() {
    state.drillingBottomHeightPx = null;
    state.drillingBottomCollapsed = false;
    state.drillingKpiCollapsed = false;
    state.drillingTimelineCollapsed = false;
    state.drillingFooterCollapsed = false;
    state.completionBottomHeightPx = null;
    state.completionBottomCollapsed = false;
    state.completionKpiCollapsed = false;
    persist();
  }

  return {
    layout: state,
    screenProfile,
    effectiveDrillingBottomHeight,
    drillingDockDensity,
    effectiveCompletionBottomHeight,
    completionDockDensity,
    setDrillingBottomHeight,
    setDrillingBottomCollapsed,
    toggleDrillingBottom,
    setCompletionBottomHeight,
    setCompletionBottomCollapsed,
    toggleCompletionBottom,
    toggleDrillingKpi,
    toggleDrillingTimeline,
    toggleDrillingFooter,
    toggleCompletionKpi,
    resetAllWorkspaceLayouts,
  };
}
