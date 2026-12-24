import { computed } from "vue";
import { physicsBridge as physicsApi } from "../core/physicsBridge";
import type { CampaignEvent } from "../types/physics";
import type { WellControlScenario } from "../types/workspace";
import type { AutoBuildSpeed, ChecklistItem, PrimaryModule } from "./sim3d/types";
import { s3d } from "./sim3d/state";
import { resetCampaignTracking } from "./sim3d/campaignRuntime";
import { clearWorkspaceNotice, refreshDirtyFlag } from "./sim3d/workspaceHelpers";
import { refreshKillSheet, stepOnce } from "./sim3d/engineActions";
import { createProjectActions } from "./sim3d/projectActions";
import {
  activeViewportMode,
  setAutoMitigateHazards,
  setHighlightGuidedControls,
  setShowPlaybook,
  setSidePanelTab,
  setSidePanelWidth,
  setUiFontScale,
  setViewportMode,
  setWcSpeed,
  toggleSidePanel,
} from "./sim3d/uiActions";

export type { CampaignLogEntry, CampaignLogKind, WellControlScenario } from "../types/workspace";
export type {
  AppTheme,
  AutoBuildSpeed,
  ChecklistItem,
  MainSubTab,
  PressureHistoryPoint,
  PrimaryModule,
  SidePanelTab,
  UiFontScale,
  ViewportMode,
  WellControlSpeed,
  WorkspaceNotice,
} from "./sim3d/types";

let tickHandle: number | null = null;

export function useSim3dStore() {
    const st = computed(() => s3d.campaignState);
    const out = computed(() => s3d.lastOutput);
    const isBlowout = computed(() => s3d.campaignState?.op_state === "blowout");
    const isCompleted = computed(
      () =>
        (s3d.campaignState?.tvd_m ?? 0) >= 3500 &&
        (s3d.campaignState?.last_casing_shoe_m ?? 0) >= 3500
    );
    const isNotStarted = computed(
      () =>
        !s3d.isRunning &&
        (s3d.campaignState?.tvd_m ?? 0) <= 55 &&
        s3d.autoBuildElapsedSec === 0 &&
        s3d.totalStrokes === 0
    );

    // Module A: 8-Stage Well Construction Step Index (0..7)
    const constructionStepIndex = computed<number>(() => {
      const c = s3d.campaignState;
      if (!c) return 0;
      if (c.tvd_m >= 3500) return 7;
      if (c.last_casing_shoe_m >= 3200) return 6;
      if (c.tvd_m >= 3200) return 5;
      if (c.last_casing_shoe_m >= 1650) return 4;
      if (c.tvd_m >= 1650) return 3;
      if (c.last_casing_shoe_m >= 100) return 2;
      if (c.tvd_m >= 100) return 1;
      return 0;
    });

    // Module B: 8-Stage Well Control Step Index (0..7)
    const wellControlStepIndex = computed<number>(() => {
      const c = s3d.campaignState;
      if (!c) return 0;
      if (s3d.wellSecured && !c.kick_active) return 7;
      if (c.pumping_kill_mud) return c.mud_weight_sg >= (s3d.killSheet?.kill_mud_weight_sg ?? 1.5) - 0.02 ? 6 : 5;
      if (c.bop_closed && c.kick_active && s3d.killSheet) return 4;
      if (c.bop_closed && c.kick_active) return 3;
      if (c.bop_closed) return 2;
      if (c.kick_active) return 1;
      return 0;
    });

    const currentStepIndex = computed(() =>
      s3d.primaryModule === "drilling" ? constructionStepIndex.value : wellControlStepIndex.value
    );

    // Live Performance Scorecard (%)
    const scorePct = computed<number>(() => {
      let score = 100 - s3d.responsePenalty;
      const c = s3d.campaignState;
      if (s3d.shoeFractured || c?.op_state === "blowout") score -= 40;
      if (c && c.last_casing_shoe_m > 0 && c.sicp_bar > c.maasp_bar) score -= 25;
      if (c && c.bhp_bar < (s3d.lastOutput?.well_control.pore_pressure_bar ?? 0) && !c.kick_active) score -= 10;
      return Math.max(0, Math.min(100, Math.round(score)));
    });

    const checklist = computed<ChecklistItem[]>(() => {
      const c = s3d.campaignState;
      return [
        {
          id: "shut_in",
          labelAr: "إغلاق الـ BOP بالترتيب الصحيح عند الـ Kick",
          done: s3d.properShutInDone || Boolean(c?.bop_closed && c?.kick_active),
        },
        {
          id: "bhp",
          labelAr: "الحفاظ على BHP ≥ Pp",
          done: Boolean(c && c.bhp_bar >= (s3d.lastOutput?.well_control.pore_pressure_bar ?? 0)),
        },
        {
          id: "maasp",
          labelAr: "إبقاء ضغط التغليف أقل من MAASP",
          done: Boolean(c && c.sicp_bar <= c.maasp_bar) && !s3d.shoeFractured,
          failed: s3d.shoeFractured || Boolean(c && c.last_casing_shoe_m > 0 && c.sicp_bar > c.maasp_bar),
        },
        {
          id: "no_blowout",
          labelAr: "تجنب تشقق حذاء التغليف أو الانفجار",
          done: c?.op_state !== "blowout" && !s3d.shoeFractured,
          failed: c?.op_state === "blowout",
        },
      ];
    });

    async function init() {
      if (s3d.initialized && s3d.campaignState) return;
      try {
        await switchPrimaryModule("drilling");
        s3d.initialized = true;
        startLoop();
      } catch (err) {
        s3d.error = err instanceof Error ? err.message : "Failed to initialize 3D simulator";
      }
    }

    function togglePlayPause() {
      s3d.isRunning = !s3d.isRunning;
      if (!s3d.isRunning) s3d.autoBuildActive = false;
    }

    function toggleAutoBuild() {
      if (s3d.primaryModule !== "drilling") return;
      s3d.autoBuildActive = !s3d.autoBuildActive;
      if (s3d.autoBuildActive) {
        s3d.isRunning = true;
        if ((s3d.campaignState?.tvd_m ?? 0) <= 55) {
          s3d.autoBuildElapsedSec = 0;
        }
        s3d.narrationAr = "بدء البناء التلقائي للبئر...";
      } else {
        s3d.narrationAr = null;
      }
    }

    function setAutoBuildSpeed(spd: AutoBuildSpeed) {
      s3d.autoBuildSpeed = spd;
    }

    async function switchPrimaryModule(mod: PrimaryModule) {
      s3d.showSettingsPage = false;
      s3d.primaryModule = mod;
      s3d.autoBuildActive = false;
      s3d.autoPhase = "none";
      s3d.cementProgress = 0;
      s3d.narrationAr = null;
      resetCampaignTracking();

      if (mod === "drilling") {
        s3d.activeSubTab = "rig_3d";
        const base = await physicsApi.initCampaignState();
        s3d.campaignState = base;
        s3d.targetMwSg = base.mud_weight_sg;
        s3d.checkpoint = JSON.parse(JSON.stringify(base));
        s3d.killSheet = null;
        s3d.pressureHistory = [];
        s3d.totalStrokes = 0;
        s3d.isRunning = false;
        await stepOnce(0.1);
      } else {
        await loadWellControlScenario(s3d.wcScenario);
      }
    }

    async function loadWellControlScenario(scenario: WellControlScenario) {
      s3d.wcScenario = scenario;
      s3d.primaryModule = "well_control";
      s3d.autoBuildActive = false;
      s3d.responsePenalty = 0;
      s3d.shoeFractured = false;
      s3d.properShutInDone = false;
      s3d.wellSecured = false;
      s3d.killSheet = null;
      s3d.pressureHistory = [];
      s3d.totalStrokes = 0;

      const base = await physicsApi.initCampaignState();
      if (scenario === "guided_driller") {
        base.tvd_m = 3340;
        base.bit_depth_m = 3340;
        base.last_casing_shoe_m = 3200;
        base.next_casing_depth_m = 3500;
        base.hole_diameter_in = 8.5;
        base.mud_weight_sg = 1.32;
        base.flow_in_lpm = 1600;
        base.wob_tons = 15;
        base.rpm = 95;
        base.lot_emw_sg = 1.95;
        base.maasp_bar = (1.95 - 1.32) * 0.0981 * 3200;
      } else if (scenario === "guided_swab") {
        base.tvd_m = 2900;
        base.bit_depth_m = 2900;
        base.last_casing_shoe_m = 1650;
        base.next_casing_depth_m = 3200;
        base.hole_diameter_in = 12.25;
        base.mud_weight_sg = 1.36;
        base.tripping_speed_m_min = 34;
        base.op_state = "tripping_out";
        base.wob_tons = 0;
        base.rpm = 0;
      } else if (scenario === "guided_lot") {
        base.tvd_m = 3205;
        base.bit_depth_m = 3205;
        base.last_casing_shoe_m = 3200;
        base.next_casing_depth_m = 3500;
        base.hole_diameter_in = 8.5;
        base.mud_weight_sg = 1.48;
        base.op_state = "leak_off_test";
        base.bop_closed = true;
      } else {
        base.tvd_m = 3380;
        base.bit_depth_m = 3380;
        base.last_casing_shoe_m = 3200;
        base.next_casing_depth_m = 3500;
        base.hole_diameter_in = 8.5;
        base.mud_weight_sg = 1.48;
        base.flow_in_lpm = 1800;
        base.wob_tons = 14;
        base.rpm = 95;
      }

      s3d.campaignState = base;
      s3d.targetMwSg = base.mud_weight_sg;
      s3d.checkpoint = JSON.parse(JSON.stringify(base));
      s3d.isRunning = true;
      await stepOnce(0.1);
    }

    async function sendEvent(event: CampaignEvent) {
      if (!s3d.campaignState) return;
      if (event === "run_casing_and_cement" && s3d.primaryModule === "drilling") {
        s3d.autoPhase = "cementing";
        s3d.autoPhaseTimer = 0;
        s3d.cementShoeM = s3d.campaignState.tvd_m;
        s3d.cementProgress = 0.05;
        return;
      }
      const updated = await physicsApi.triggerCampaignEvent(s3d.campaignState, event);
      s3d.campaignState = updated;
      if (event === "shut_in_bop" && updated.kick_active) {
        s3d.properShutInDone = true;
      }
      await stepOnce(0.1);
      if (updated.kick_active) {
        await refreshKillSheet();
      }
    }

    async function resetToSafe() {
      if (!s3d.campaignState) return;
      const safe = await physicsApi.resetCampaignToSafe(s3d.campaignState);
      s3d.targetMwSg = safe.mud_weight_sg;
      s3d.campaignState = safe;
      s3d.autoPhase = "none";
      s3d.cementProgress = 0;
      s3d.narrationAr = null;
      if (s3d.primaryModule === "well_control") {
        s3d.wellSecured = true;
      }
      await stepOnce(0.1);
    }

    async function restartCampaignFromScratch() {
      s3d.autoBuildElapsedSec = 0;
      await switchPrimaryModule(s3d.primaryModule);
      refreshDirtyFlag();
    }

    async function replaceAssets(replaceBit: boolean, replacePipe: boolean) {
      if (!s3d.campaignState) return;
      s3d.campaignState = await physicsApi.replaceBitOrPipe(
        s3d.campaignState,
        replaceBit,
        replacePipe
      );
      await stepOnce(0.1);
    }

    function startLoop() {
      if (tickHandle !== null) window.clearInterval(tickHandle);
      tickHandle = window.setInterval(() => {
        if (s3d.isRunning) stepOnce();
      }, 350);
    }

  const projectActions = createProjectActions(switchPrimaryModule);

  return {
    s3d,
    st,
    out,
    isBlowout,
    isCompleted,
    isNotStarted,
    currentStepIndex,
    activeViewportMode,
    scorePct,
    checklist,
    init,
    stepOnce,
    togglePlayPause,
    toggleAutoBuild,
    setAutoBuildSpeed,
    setAutoMitigateHazards,
    setShowPlaybook,
    setHighlightGuidedControls,
    setUiFontScale,
    setSidePanelWidth,
    setWcSpeed,
    setViewportMode,
    toggleSidePanel,
    setSidePanelTab,
    switchPrimaryModule,
    openSuiteModule: projectActions.openSuiteModule,
    goToHub: projectActions.goToHub,
    loadWellControlScenario,
    sendEvent,
    resetToSafe,
    restartCampaignFromScratch,
    replaceAssets,
    refreshKillSheet,
    refreshRecentProjects: projectActions.refreshRecentProjects,
    clearWorkspaceNotice,
    renameCurrentProject: projectActions.renameCurrentProject,
    createNewProject: projectActions.createNewProject,
    saveCurrentProject: projectActions.saveCurrentProject,
    saveProjectAs: projectActions.saveProjectAs,
    openSeededExample: projectActions.openSeededExample,
    openProjectFromRecent: projectActions.openProjectFromRecent,
    openProjectWithDialog: projectActions.openProjectWithDialog,
    openProjectFromStartupPath: projectActions.openProjectFromStartupPath,
    openProjectFromFile: projectActions.openProjectFromFile,
    removeRecentProjectEntry: projectActions.removeRecentProjectEntry,
    deleteProjectFileEntry: projectActions.deleteProjectFileEntry,
    markWorkspaceDirty: refreshDirtyFlag,
  };
}
