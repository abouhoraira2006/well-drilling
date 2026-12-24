import { computed } from "vue";
import { s3d } from "./state";
import { applyFontScale } from "./persistence";
import type {
  PrimaryModule,
  SidePanelTab,
  UiFontScale,
  ViewportMode,
  WellControlSpeed,
} from "./types";

  export const activeViewportMode = computed<ViewportMode>(
    () => s3d.viewportModeByModule[s3d.primaryModule] ?? "3d"
  );

  export function setViewportMode(mode: ViewportMode, module: PrimaryModule = s3d.primaryModule) {
    s3d.viewportModeByModule[module] = mode;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          "wd_viewport_mode_by_module",
          JSON.stringify(s3d.viewportModeByModule)
        );
      } catch {
        // Ignore storage quota errors in restricted environments
      }
    }
  }

  export function setAutoMitigateHazards(val: boolean) {
    s3d.autoMitigateHazards = val;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_auto_mitigate", String(val));
    }
  }

  export function setShowPlaybook(val: boolean) {
    s3d.showPlaybook = val;
    if (!val && s3d.sidePanelTab === "playbook") {
      s3d.sidePanelTab = "geology";
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_show_playbook", String(val));
    }
  }

  export function setHighlightGuidedControls(val: boolean) {
    s3d.highlightGuidedControls = val;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_highlight_controls", String(val));
    }
  }

  export function setUiFontScale(scale: UiFontScale) {
    s3d.uiFontScale = scale;
    applyFontScale(scale);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_font_scale", scale);
    }
  }

  export function setSidePanelWidth(px: number | null) {
    if (px === null) {
      s3d.sidePanelWidthPx = null;
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("wd_side_panel_width");
      }
      return;
    }
    const maxW = typeof window !== "undefined" ? Math.min(520, Math.round(window.innerWidth * 0.42)) : 520;
    const clamped = Math.min(maxW, Math.max(240, Math.round(px)));
    s3d.sidePanelWidthPx = clamped;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_side_panel_width", String(clamped));
    }
  }

  export function setWcSpeed(spd: WellControlSpeed) {
    s3d.wcSpeed = spd;
  }

  export function toggleSidePanel() {
    s3d.sidePanelOpen = !s3d.sidePanelOpen;
  }

  export function setSidePanelTab(tab: SidePanelTab) {
    s3d.sidePanelTab = tab;
  }
