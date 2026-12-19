import { computed, reactive } from "vue";
import { physicsBridge as physicsApi } from "../core/physicsBridge";
import type {
  CampaignEvent,
  CampaignState,
  CampaignStepOutput,
  KillSheetResult,
} from "../types/physics";
import type { CameraPreset } from "../three/RigScene";
import type { SuiteModuleId } from "../modules/registry";
import type { UnitSystem } from "../utils/units";

export type AppTheme = "dark" | "light";

export type PrimaryModule = "drilling" | "well_control";
export type WellControlScenario = "guided_driller" | "guided_swab" | "guided_lot" | "free_wc";
export type MainSubTab = "rig_3d" | "bop_choke" | "equipment" | "lab";
export type AutoBuildSpeed = "slow" | "medium" | "fast";
export type WellControlSpeed = "slow" | "normal";
export type SidePanelTab = "geology" | "telemetry" | "custom" | "playbook";
export type UiFontScale = "normal" | "large" | "xlarge";

export interface PressureHistoryPoint {
  t: number;
  spp: number;
  sicp: number;
  target: number;
}

export interface ChecklistItem {
  id: string;
  labelAr: string;
  done: boolean;
  failed?: boolean;
}

export type CampaignLogKind = "milestone" | "hazard" | "mitigation" | "blowout" | "complete";

export interface CampaignLogEntry {
  id: number;
  timeSec: number;
  depthM: number;
  kind: CampaignLogKind;
  title: string;
  detail: string;
}

interface Sim3DState {
  initialized: boolean;
  isRunning: boolean;
  autoBuildActive: boolean;
  autoBuildSpeed: AutoBuildSpeed;
  autoBuildElapsedSec: number;
  primaryModule: PrimaryModule;
  activeModuleId: "hub" | SuiteModuleId;
  wcScenario: WellControlScenario;
  speedMultiplier: 1 | 5 | 20 | 50;
  activeSubTab: MainSubTab;
  simFullscreen: boolean;
  theme: AppTheme;
  unitSystem: UnitSystem;
  showSettingsPage: boolean;
  randomGeohazards: boolean;
  realisticLagTime: boolean;
  autoMitigateHazards: boolean;
  showPlaybook: boolean;
  highlightGuidedControls: boolean;
  uiFontScale: UiFontScale;
  sidePanelWidthPx: number | null;
  wcSpeed: WellControlSpeed;
  sidePanelOpen: boolean;
  sidePanelTab: SidePanelTab;
  reportModalOpen: boolean;
  campaignLog: CampaignLogEntry[];
  hazardCount: number;
  mitigatedCount: number;
  bitSwapCount: number;
  targetMwSg: number;
  chokeOpeningPct: number;
  totalStrokes: number;
  cameraPreset: CameraPreset;
  autoRotate: boolean;
  autoCameraFollow: boolean;

  campaignState: CampaignState | null;
  lastOutput: CampaignStepOutput | null;
  killSheet: KillSheetResult | null;
  checkpoint: CampaignState | null;
  pressureHistory: PressureHistoryPoint[];

  // 3D Mechanical Animation States
  slipsSet: boolean;
  roughneckExtended: boolean;
  blockNormalizedY: number;
  standInTransitProgress: number;
  cementProgress: number;
  cementShoeM: number;
  autoPhase: "none" | "casing" | "cementing" | "lot" | "bit_pooh" | "bit_rih";
  autoPhaseTimer: number;
  autoSlowdownActive: boolean;
  narrationAr: string | null;
  connectionStatusText: string | null;

  // Scorecard tracking (Well Control)
  responsePenalty: number;
  shoeFractured: boolean;
  properShutInDone: boolean;
  wellSecured: boolean;
  error: string | null;
}

function loadSavedTheme(): AppTheme {
  if (typeof window === "undefined") return "dark";
  return window.localStorage.getItem("wd_theme") === "light" ? "light" : "dark";
}

function loadSavedUnits(): UnitSystem {
  if (typeof window === "undefined") return "metric";
  return window.localStorage.getItem("wd_units") === "us_oilfield" ? "us_oilfield" : "metric";
}

function loadSavedAutoMitigate(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem("wd_auto_mitigate") === "true";
}

function loadSavedShowPlaybook(): boolean {
  if (typeof window === "undefined") return true;
  const saved = window.localStorage.getItem("wd_show_playbook");
  return saved === null ? true : saved === "true";
}

function loadSavedHighlightControls(): boolean {
  if (typeof window === "undefined") return true;
  const saved = window.localStorage.getItem("wd_highlight_controls");
  return saved === null ? true : saved === "true";
}

function loadSavedFontScale(): UiFontScale {
  if (typeof window === "undefined") return "normal";
  const v = window.localStorage.getItem("wd_font_scale");
  return v === "large" || v === "xlarge" ? v : "normal";
}

function applyFontScale(scale: UiFontScale) {
  if (typeof document === "undefined") return;
  document.documentElement.style.fontSize =
    scale === "xlarge" ? "18.5px" : scale === "large" ? "17px" : "16px";
}

function loadSavedSidePanelWidth(): number | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem("wd_side_panel_width");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 240 && n <= 520 ? n : null;
}

const initialTheme = loadSavedTheme();
const initialFontScale = loadSavedFontScale();
if (typeof document !== "undefined") {
  document.documentElement.dataset.theme = initialTheme;
  applyFontScale(initialFontScale);
}

const s3d = reactive<Sim3DState>({
  initialized: false,
  isRunning: false,
  autoBuildActive: false,
  autoBuildSpeed: "fast",
  autoBuildElapsedSec: 0,
  primaryModule: "drilling",
  activeModuleId: "hub",
  wcScenario: "guided_driller",
  speedMultiplier: 1,
  activeSubTab: "rig_3d",
  simFullscreen: false,
  theme: initialTheme,
  unitSystem: loadSavedUnits(),
  showSettingsPage: false,
  randomGeohazards: false,
  realisticLagTime: false,
  autoMitigateHazards: loadSavedAutoMitigate(),
  showPlaybook: loadSavedShowPlaybook(),
  highlightGuidedControls: loadSavedHighlightControls(),
  uiFontScale: initialFontScale,
  sidePanelWidthPx: loadSavedSidePanelWidth(),
  wcSpeed: "normal",
  sidePanelOpen: true,
  sidePanelTab: "geology",
  reportModalOpen: false,
  campaignLog: [],
  hazardCount: 0,
  mitigatedCount: 0,
  bitSwapCount: 0,
  targetMwSg: 1.08,
  chokeOpeningPct: 35,
  totalStrokes: 0,
  cameraPreset: "overview",
  autoRotate: false,
  autoCameraFollow: true,

  campaignState: null,
  lastOutput: null,
  killSheet: null,
  checkpoint: null,
  pressureHistory: [],

  slipsSet: false,
  roughneckExtended: false,
  blockNormalizedY: 0.5,
  standInTransitProgress: 0,
  cementProgress: 0,
  cementShoeM: 0,
  autoPhase: "none",
  autoPhaseTimer: 0,
  autoSlowdownActive: false,
  narrationAr: null,
  connectionStatusText: null,

  responsePenalty: 0,
  shoeFractured: false,
  properShutInDone: false,
  wellSecured: false,
  error: null,
});

let logSeq = 0;
let lastFormationId = "";
let prevKick = false;
let prevSalt = false;
let prevLost = false;
let prevPack = false;
let prevBlowout = false;
let prevCompleted = false;
let autoMitigateTimerSec = 0;

function pushCampaignLog(kind: CampaignLogKind, title: string, detail: string) {
  const depthM = Math.round(s3d.campaignState?.tvd_m ?? 50);
  const last = s3d.campaignLog[s3d.campaignLog.length - 1];
  if (last && last.kind === kind && last.title === title && Math.abs(last.depthM - depthM) < 5) {
    return;
  }
  s3d.campaignLog.push({
    id: ++logSeq,
    timeSec: Math.round(s3d.autoBuildElapsedSec),
    depthM,
    kind,
    title,
    detail,
  });
}

function resetCampaignTracking() {
  s3d.campaignLog = [];
  s3d.hazardCount = 0;
  s3d.mitigatedCount = 0;
  s3d.bitSwapCount = 0;
  s3d.reportModalOpen = false;
  lastFormationId = "";
  prevKick = false;
  prevSalt = false;
  prevLost = false;
  prevPack = false;
  prevBlowout = false;
  prevCompleted = false;
  autoMitigateTimerSec = 0;
}

let tickHandle: number | null = null;
let ticking = false;
let sampleCounter = 0;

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

  async function refreshKillSheet() {
    const c = s3d.campaignState;
    const o = s3d.lastOutput;
    if (!c || !o) return;
    s3d.killSheet = await physicsApi.calculateKillSheet({
      tvdM: c.tvd_m,
      currentMwSg: c.mud_weight_sg,
      sidppBar: c.sidpp_bar,
      slowPumpPressureBar: Math.max(25, o.hydraulics.standpipe_pressure_bar * 0.45),
      holeDiameterIn: c.hole_diameter_in,
      pipeOdIn: c.pipe_od_in,
      pipeIdIn: c.pipe_id_in,
    });
  }

  async function handleAutoBuildOrchestration() {
    const c = s3d.campaignState;
    if (!c || !s3d.autoBuildActive || s3d.primaryModule !== "drilling") return;

    // 1. Handle active Casing / Cementing / LOT / Bit Swap animated phases at 1x speed
    if (s3d.autoPhase !== "none") {
      s3d.autoPhaseTimer += 0.35;
      if (s3d.autoPhase === "cementing") {
        s3d.cementProgress = Math.min(1, s3d.autoPhaseTimer / 3.5);
        s3d.narrationAr = `جاري ضخ ملاط الأسمنت الرمادي لتثبيت تغليف ${s3d.cementShoeM} م وعزل الطبقات...`;
        if (s3d.cementProgress >= 1) {
          pushCampaignLog(
            "milestone",
            `تغليف وتسميت (${s3d.cementShoeM} م)`,
            `إنزال عمود التغليف وضخ الإسمنت بنجاح عند ${s3d.cementShoeM} م`
          );
          const updated = await physicsApi.triggerCampaignEvent(c, "run_casing_and_cement");
          s3d.campaignState = updated;
          s3d.targetMwSg = updated.mud_weight_sg;
          s3d.cementProgress = 0;
          if (s3d.cementShoeM >= 1650 && s3d.autoBuildSpeed !== "fast") {
            s3d.autoPhase = "lot";
            s3d.autoPhaseTimer = 0;
            s3d.narrationAr = `إجراء اختبار التسرب (LOT) أسفل حذاء التغليف ${s3d.cementShoeM} م لتحديد MAASP...`;
          } else {
            s3d.autoPhase = "none";
            s3d.narrationAr = "استئناف الحفر نحو المرحلة التالية...";
          }
          // In Slow (5m) mode, showcase Make Connection once per stage; in Fast/Medium, skip connection pauses
          if (s3d.autoBuildSpeed === "slow") {
            if (s3d.cementShoeM >= 3200) {
              s3d.campaignState.next_connection_at_m = 3350;
            } else if (s3d.cementShoeM >= 1650) {
              s3d.campaignState.next_connection_at_m = 2400;
            } else {
              s3d.campaignState.next_connection_at_m = 850;
            }
          } else {
            s3d.campaignState.next_connection_at_m = 9999;
          }
        }
      } else if (s3d.autoPhase === "lot") {
        const res = await physicsApi.runLotStep(c, 80);
        s3d.campaignState = res.state;
        if (res.leaked_off || s3d.autoPhaseTimer > 2.8) {
          s3d.campaignState = await physicsApi.triggerCampaignEvent(res.state, "start_drilling");
          s3d.autoPhase = "none";
          s3d.narrationAr = `اكتمل اختبار LOT (MAASP = ${res.maasp_bar.toFixed(0)} bar) — استئناف الحفر.`;
        }
      } else if (s3d.autoPhase === "bit_pooh") {
        s3d.narrationAr = `سحب المواسير بالكامل لتبديل الـ BIT المتآكل (POOH: ${c.bit_depth_m.toFixed(0)} م)...`;
        if (c.bit_depth_m <= 15) {
          s3d.bitSwapCount++;
          pushCampaignLog("milestone", "تبديل الـ BIT", `تم سحب المواسير وتبديل الـ BIT عند عمق ${c.tvd_m.toFixed(0)} م`);
          s3d.campaignState = await physicsApi.replaceBitOrPipe(c, true, true);
          s3d.campaignState = await physicsApi.triggerCampaignEvent(s3d.campaignState, "start_rih");
          s3d.autoPhase = "bit_rih";
          s3d.narrationAr = "تم تركيب BIT جديد — جاري إنزال المواسير إلى القاع (RIH)...";
        }
      } else if (s3d.autoPhase === "bit_rih") {
        s3d.narrationAr = `إنزال المواسير إلى القاع (RIH: ${c.bit_depth_m.toFixed(0)} / ${c.tvd_m.toFixed(0)} م)...`;
        if (c.bit_depth_m >= c.tvd_m - 15) {
          s3d.campaignState = await physicsApi.triggerCampaignEvent(c, "start_drilling");
          s3d.autoPhase = "none";
          s3d.narrationAr = "وصل الـ BIT إلى القاع — استئناف الحفر!";
        }
      }
      return;
    }

    // 2. Trigger Casing & Cementing at 100m, 1,650m, 3,200m
    if (c.op_state === "casing_and_cementing") {
      s3d.autoPhase = "cementing";
      s3d.autoPhaseTimer = 0;
      s3d.cementShoeM = c.tvd_m;
      s3d.cementProgress = 0.05;
      return;
    }

    // 3. Auto-weight up to 1.98 OBM when entering Trias Salifère (2,400m)
    if (c.tvd_m >= 2400 && c.tvd_m < 3150 && c.mud_weight_sg < 1.95) {
      c.mud_weight_sg = 1.98;
      s3d.targetMwSg = 1.98;
      s3d.narrationAr = "دخول طبقة الملح الثلاثي (2,400 م) — رفع كثافة الطين الزيتي إلى 1.98 جم/سم³ لمنع زحف الملح.";
    }

    // 4. Bit Wear handling by speed tier:
    // - Fast (75s): instant swap without POOH/RIH delay
    // - Medium (3m) & Slow (5m): full-depth realistic POOH -> swap -> RIH
    if (c.bit_health_pct <= 22) {
      if (s3d.autoBuildSpeed === "fast") {
        s3d.bitSwapCount++;
        pushCampaignLog("milestone", "تبديل الـ BIT", `تبديل سريع للـ BIT عند عمق ${c.tvd_m.toFixed(0)} م`);
        s3d.campaignState = await physicsApi.replaceBitOrPipe(c, true, true);
      } else {
        s3d.autoPhase = "bit_pooh";
        s3d.autoPhaseTimer = 0;
        s3d.campaignState = await physicsApi.triggerCampaignEvent(c, "start_pooh");
      }
      return;
    }

    // 4. Final 7" Production Liner at 3,500m
    if (c.tvd_m >= 3500 && c.last_casing_shoe_m < 3500) {
      c.last_casing_shoe_m = 3500;
      s3d.autoBuildActive = false;
      s3d.isRunning = false;
      s3d.narrationAr = "🎉 تم الوصول إلى 3,500 م وإتمام إنزال بطانة الإنتاج 7\" في مكمن الكمبري بنجاح!";
      if (!prevCompleted) {
        prevCompleted = true;
        pushCampaignLog(
          "complete",
          "اكتمال حفر البئر (3,500 م)",
          `وصول البئر للعمق النهائي وتركيب بطانة الإنتاج 7" في مكمن الكمبري`
        );
        s3d.reportModalOpen = true;
      }
    }
  }

  async function stepOnce(dtOverride?: number) {
    if (!s3d.campaignState || ticking) return;
    ticking = true;
    try {
      await handleAutoBuildOrchestration();

      if (s3d.realisticLagTime) {
        const diff = s3d.targetMwSg - s3d.campaignState.mud_weight_sg;
        if (Math.abs(diff) > 0.004) {
          s3d.campaignState.mud_weight_sg += Math.sign(diff) * Math.min(Math.abs(diff), 0.025);
        }
      }

      if (
        s3d.primaryModule === "well_control" &&
        s3d.randomGeohazards &&
        s3d.campaignState.op_state === "drilling" &&
        !s3d.campaignState.kick_active &&
        Math.random() < 0.008
      ) {
        s3d.campaignState = await physicsApi.triggerCampaignEvent(
          s3d.campaignState,
          "trigger_gas_kick"
        );
      }

      // Smart Adaptive Time-Warp (2–3 min full well) + Automatic 1x Slowdown on Key Events / Hazards
      const hasHazard =
        s3d.campaignState.kick_active ||
        s3d.campaignState.salt_creep_active ||
        s3d.campaignState.lost_circulation_active ||
        s3d.campaignState.pack_off_active ||
        Math.abs(s3d.campaignState.swab_surge_bar) > 10;

      const isMilestone =
        s3d.autoPhase !== "none" ||
        s3d.campaignState.op_state === "connection" ||
        s3d.campaignState.op_state === "casing_and_cementing" ||
        s3d.campaignState.op_state === "tripping_out" ||
        s3d.campaignState.op_state === "tripping_in";

      s3d.autoSlowdownActive =
        (s3d.autoBuildActive || s3d.speedMultiplier > 1) && (isMilestone || hasHazard);

      let dtSec = dtOverride ?? 0.35 * s3d.speedMultiplier;
      if (s3d.autoPhase === "bit_pooh" || s3d.autoPhase === "bit_rih") {
        // Visually pull/run full drill string smoothly over ~4-5 seconds
        dtSec = 60.0;
      } else if (s3d.autoSlowdownActive) {
        dtSec = 0.4; // 1x real-time slowdown so user can observe & intervene
      } else if (s3d.autoBuildActive && s3d.primaryModule === "drilling") {
        // Dedicated Auto-Build speeds: fast (~75s), medium (~3m), slow (~5m)
        const targetAdvancePerTick =
          s3d.autoBuildSpeed === "fast"
            ? 22.0
            : s3d.autoBuildSpeed === "medium"
              ? 8.0
              : 4.5;
        const rop = Math.max(4.0, s3d.lastOutput?.drilling.rop_m_hr ?? 25.0);
        const distToCasing = Math.max(1.0, s3d.campaignState.next_casing_depth_m - s3d.campaignState.tvd_m);
        const targetAdvanceM = Math.min(targetAdvancePerTick, distToCasing);
        dtSec = (targetAdvanceM / rop) * 3600.0;
      } else if (dtOverride === undefined && s3d.primaryModule === "well_control") {
        // Adaptive Pacing for Well Control (IWCF):
        // - Slow down during critical open-kick or underbalanced decision moments
        // - Speed up smoothly during long closed-in kill-mud circulation
        const baseScale = s3d.wcSpeed === "slow" ? 0.55 : 1.0;
        const c = s3d.campaignState;
        const pp = s3d.lastOutput?.well_control.pore_pressure_bar ?? 0;
        const criticalDecision =
          (c.kick_active && !c.bop_closed) || c.bhp_bar < pp - 1.0;
        const circulatingKill =
          c.bop_closed && c.kick_active && c.flow_in_lpm > 120;
        const adaptiveFactor = criticalDecision
          ? 0.45
          : circulatingKill
            ? 2.6
            : 1.0;
        dtSec = 0.35 * baseScale * adaptiveFactor;
      }

      if (s3d.autoBuildActive && s3d.isRunning) {
        s3d.autoBuildElapsedSec += 0.35;
      }

      const res = await physicsApi.stepCampaignTick(s3d.campaignState, dtSec);
      // In Fast (75s) & Medium (3m), skip connection micro-pauses; in Slow (5m), show once per stage
      if (s3d.autoBuildActive && res.state.op_state === "connection") {
        if (s3d.autoBuildSpeed === "slow") {
          res.state.next_connection_at_m = res.state.next_casing_depth_m + 500.0;
        } else {
          res.state.op_state = "drilling";
          res.state.next_connection_at_m = 9999;
        }
      }
      s3d.campaignState = res.state;
      s3d.lastOutput = res;

      // Track formations, hazards, resolutions, and blowout in campaignLog
      if (res.formation.id !== lastFormationId) {
        lastFormationId = res.formation.id;
        pushCampaignLog(
          "milestone",
          `دخول طبقة ${res.formation.name_ar}`,
          `${res.formation.name_en} (${res.formation.top_m}–${res.formation.bottom_m} m)`
        );
      }

      if (res.state.kick_active && !prevKick) {
        s3d.hazardCount++;
        pushCampaignLog(
          "hazard",
          "رفسة غازية (Gas Kick)",
          `MW = ${res.state.mud_weight_sg.toFixed(2)} g/cm³ — BHP أقل من ضغط المسام (${res.well_control.pore_pressure_bar.toFixed(0)} bar)`
        );
      } else if (!res.state.kick_active && prevKick && res.state.op_state !== "blowout") {
        s3d.mitigatedCount++;
        pushCampaignLog("mitigation", "السيطرة على الرفسة الغازية", "تم طرد الغاز وإعادة توازن البئر بنجاح");
      }
      prevKick = res.state.kick_active;

      if (res.state.salt_creep_active && !prevSalt) {
        s3d.hazardCount++;
        pushCampaignLog("hazard", "زحف الملح الثلاثي (Salt Creep)", `MW = ${res.state.mud_weight_sg.toFixed(2)} < 1.85 g/cm³`);
      } else if (!res.state.salt_creep_active && prevSalt) {
        s3d.mitigatedCount++;
        pushCampaignLog("mitigation", "معالجة زحف الملح", `تم رفع كثافة الطين إلى ${res.state.mud_weight_sg.toFixed(2)} g/cm³`);
      }
      prevSalt = res.state.salt_creep_active;

      if (res.state.lost_circulation_active && !prevLost) {
        s3d.hazardCount++;
        pushCampaignLog("hazard", "فقدان سائل الحفر (Lost Circulation)", `تجاوز الضغط تحمل الطبقة (${res.well_control.fracture_pressure_bar.toFixed(0)} bar)`);
      } else if (!res.state.lost_circulation_active && prevLost) {
        s3d.mitigatedCount++;
        pushCampaignLog("mitigation", "استعادة دورة الطين", "تم خفض الضغط/الضخ وإيقاف فقدان الطين");
      }
      prevLost = res.state.lost_circulation_active;

      if (res.state.pack_off_active && !prevPack) {
        s3d.hazardCount++;
        pushCampaignLog("hazard", "تراكم الفتات (Pack-off)", `تدفق منخفض (${res.state.flow_in_lpm.toFixed(0)} L/min)`);
      } else if (!res.state.pack_off_active && prevPack) {
        s3d.mitigatedCount++;
        pushCampaignLog("mitigation", "تنظيف البئر من الفتات", `تم رفع الضخ إلى ${res.state.flow_in_lpm.toFixed(0)} L/min`);
      }
      prevPack = res.state.pack_off_active;

      if (res.state.op_state === "blowout" && !prevBlowout) {
        prevBlowout = true;
        s3d.autoBuildActive = false;
        s3d.isRunning = false;
        pushCampaignLog(
          "blowout",
          "فشل البئر — انفجار (Blowout)",
          res.state.blowout_reason_ar ?? res.state.blowout_reason_en ?? "تصاعدت الرفسة الغازية دون إغلاق BOP"
        );
        s3d.reportModalOpen = true;
      }

      // Optional Auto-Mitigate mode during Auto-Build (waits ~3.5s so user observes alert first)
      const anyActiveHazard =
        res.state.kick_active ||
        res.state.salt_creep_active ||
        res.state.lost_circulation_active ||
        res.state.pack_off_active;

      if (s3d.autoBuildActive && s3d.autoMitigateHazards && anyActiveHazard && res.state.op_state !== "blowout") {
        autoMitigateTimerSec += 0.35;
        if (autoMitigateTimerSec >= 3.5) {
          autoMitigateTimerSec = 0;
          if (res.state.salt_creep_active) {
            res.state.mud_weight_sg = 1.98;
            s3d.targetMwSg = 1.98;
          }
          if (res.state.pack_off_active) {
            res.state.flow_in_lpm = 2256;
          }
          if (res.state.lost_circulation_active) {
            res.state.flow_in_lpm = 1400;
            if (res.state.mud_weight_sg > 1.35) {
              res.state.mud_weight_sg = Math.max(1.08, res.state.mud_weight_sg - 0.12);
              s3d.targetMwSg = res.state.mud_weight_sg;
            }
          }
          if (res.state.kick_active) {
            if (!res.state.bop_closed) {
              s3d.campaignState = await physicsApi.triggerCampaignEvent(res.state, "shut_in_bop");
            }
            if (s3d.campaignState && !s3d.campaignState.pumping_kill_mud) {
              s3d.campaignState = await physicsApi.triggerCampaignEvent(s3d.campaignState, "pump_kill_mud");
            }
          }
        }
      } else if (!anyActiveHazard) {
        autoMitigateTimerSec = 0;
      }

      // Continuous Live Arabic Narration during Drilling (including cascading states)
      if (s3d.primaryModule === "drilling" && s3d.autoPhase === "none" && !res.state.guided_hint_ar) {
        if (res.state.op_state === "connection") {
          s3d.narrationAr = `جاري تركيب وصلة أنابيب جديدة عند العمق ${res.state.tvd_m.toFixed(0)} م...`;
        } else if (res.state.op_state === "tripping_out" || res.state.op_state === "tripping_in") {
          s3d.narrationAr =
            res.state.op_state === "tripping_out"
              ? `جاري سحب المواسير (POOH) — عمق الـ BIT ${res.state.bit_depth_m.toFixed(0)} م (اضغط «حفر» للاستئناف).`
              : `جاري إنزال المواسير (RIH) — عمق الـ BIT ${res.state.bit_depth_m.toFixed(0)} م.`;
        } else if (res.state.op_state === "drilling") {
          if ((res.state.rpm < 5 || res.state.wob_tons < 0.5) && res.state.flow_in_lpm > 500) {
            s3d.narrationAr = "توقف الحفر والدوران مع استمرار ضخ السائل (تنظيف البئر فقط) — ارفع WOB/RPM أو اضغط «حفر».";
          } else {
            s3d.narrationAr = `جاري الحفر في طبقة ${res.formation.name_ar} (${res.state.tvd_m.toFixed(0)} م) — سرعة الحفر ${res.drilling.rop_m_hr.toFixed(1)} م/س.`;
          }
        }
      }

      const spm = res.state.flow_in_lpm / 18.8;
      if (spm > 1 && !res.state.bop_closed) {
        s3d.totalStrokes += Math.round((spm / 60) * Math.min(dtSec, 5));
      }

      if (s3d.primaryModule === "well_control") {
        if (res.state.kick_active && !res.state.bop_closed && res.state.kick_open_seconds > 8) {
          s3d.responsePenalty = Math.min(35, s3d.responsePenalty + 0.5);
        }
        if (res.state.op_state === "blowout") {
          s3d.shoeFractured = true;
        }
        if (res.state.bop_closed && res.state.kick_active) {
          s3d.properShutInDone = true;
        }
      }

      // Update 3D Mechanical Animation States
      if (res.state.op_state === "connection") {
        const rem = res.state.connection_timer_sec;
        s3d.slipsSet = true;
        s3d.blockNormalizedY = 0.85;
        if (rem > 2.4) {
          s3d.standInTransitProgress = Math.min(1, (4.0 - rem) / 1.4);
          s3d.roughneckExtended = false;
          s3d.connectionStatusText = "جاري إنزال أنبوب جديد من البرج...";
        } else if (rem > 0.8) {
          s3d.standInTransitProgress = 1;
          s3d.roughneckExtended = true;
          s3d.connectionStatusText = "جاري ربط أنبوب جديد...";
        } else {
          s3d.standInTransitProgress = 0;
          s3d.roughneckExtended = false;
          s3d.connectionStatusText = "استئناف الحفر...";
        }
      } else if (res.state.op_state === "tripping_out" || res.state.op_state === "tripping_in") {
        s3d.slipsSet = true;
        s3d.roughneckExtended = false;
        s3d.blockNormalizedY = 0.82;
        s3d.standInTransitProgress = (Math.sin(Date.now() / 450) + 1) * 0.5;
        s3d.connectionStatusText =
          res.state.op_state === "tripping_out"
            ? "جاري سحب المواسير وتفريغها (POOH)..."
            : "جاري إنزال المواسير في البئر (RIH)...";
      } else {
        s3d.slipsSet = false;
        s3d.roughneckExtended = false;
        s3d.standInTransitProgress = 0;
        s3d.connectionStatusText = null;
        s3d.blockNormalizedY = 0.88 - ((res.state.tvd_m % 28.5) / 28.5) * 0.65;
      }

      sampleCounter++;
      s3d.pressureHistory.push({
        t: sampleCounter,
        spp: res.hydraulics.standpipe_pressure_bar,
        sicp: res.state.sicp_bar,
        target: s3d.killSheet ? s3d.killSheet.icp_bar : res.hydraulics.standpipe_pressure_bar,
      });
      if (s3d.pressureHistory.length > 60) {
        s3d.pressureHistory.shift();
      }

      if (res.state.kick_active && !s3d.killSheet) {
        await refreshKillSheet();
      }
    } catch (err) {
      s3d.error = err instanceof Error ? err.message : "Simulation tick error";
    } finally {
      ticking = false;
    }
  }

  function startLoop() {
    if (tickHandle !== null) window.clearInterval(tickHandle);
    tickHandle = window.setInterval(() => {
      if (s3d.isRunning) stepOnce();
    }, 350);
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

  async function openSuiteModule(id: SuiteModuleId) {
    s3d.showSettingsPage = false;
    s3d.activeModuleId = id;
    if (id === "well-drilling") {
      await switchPrimaryModule("drilling");
    } else if (id === "well-control") {
      await switchPrimaryModule("well_control");
    } else {
      s3d.isRunning = false;
      s3d.autoBuildActive = false;
    }
  }

  function goToHub() {
    s3d.showSettingsPage = false;
    s3d.isRunning = false;
    s3d.autoBuildActive = false;
    s3d.activeModuleId = "hub";
  }

  function setAutoMitigateHazards(val: boolean) {
    s3d.autoMitigateHazards = val;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_auto_mitigate", String(val));
    }
  }

  function setShowPlaybook(val: boolean) {
    s3d.showPlaybook = val;
    if (!val && s3d.sidePanelTab === "playbook") {
      s3d.sidePanelTab = "geology";
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_show_playbook", String(val));
    }
  }

  function setHighlightGuidedControls(val: boolean) {
    s3d.highlightGuidedControls = val;
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_highlight_controls", String(val));
    }
  }

  function setUiFontScale(scale: UiFontScale) {
    s3d.uiFontScale = scale;
    applyFontScale(scale);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("wd_font_scale", scale);
    }
  }

  function setSidePanelWidth(px: number | null) {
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

  function setWcSpeed(spd: WellControlSpeed) {
    s3d.wcSpeed = spd;
  }

  function toggleSidePanel() {
    s3d.sidePanelOpen = !s3d.sidePanelOpen;
  }

  function setSidePanelTab(tab: SidePanelTab) {
    s3d.sidePanelTab = tab;
  }

  return {
    s3d,
    st,
    out,
    isBlowout,
    isCompleted,
    isNotStarted,
    currentStepIndex,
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
    toggleSidePanel,
    setSidePanelTab,
    switchPrimaryModule,
    openSuiteModule,
    goToHub,
    loadWellControlScenario,
    sendEvent,
    resetToSafe,
    restartCampaignFromScratch,
    replaceAssets,
    refreshKillSheet,
  };
}
