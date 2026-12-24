import { physicsBridge } from "./physicsBridge";
import { canonicalizeValue, isValidPvtFluidModel } from "./workspacePvt";
import type { PvtFluidModel } from "../types/pvt";
import type { CampaignState, KillSheetResult } from "../types/physics";
import type { CompletionState } from "../types/completion";
import {
  CURRENT_WDR_SCHEMA_VERSION,
  DEFAULT_TARGET_DEPTH_M,
  DEFAULT_WELL_PROFILE_ID,
  VALID_CAMPAIGN_OP_STATES,
  VALID_COMPLETION_PHASES,
  VALID_COMPLETION_SCENARIOS,
  VALID_COMPLETION_SLOTS,
  VALID_LOG_KINDS,
  VALID_WC_SCENARIOS,
  WDR_FORMAT,
  createEmptyWorkspaceModules,
  type ActiveWorkspaceModule,
  type CampaignLogEntry,
  type RecentProjectEntry,
  type WdrParseResult,
  type WdrProjectFile,
  type WellCompletionPayload,
  type WellControlPayload,
  type WellDrillingPayload,
  type WorkspaceModules,
} from "../types/workspace";
import type { UnitSystem } from "../utils/units";

export const RECENT_PROJECTS_KEY = "wd_recent_projects_v1";
export const WDR_STORAGE_PREFIX = "wd_project_v1_";
export const SEEDED_PROJECT_ID = "seeded-hassi-pre-trias-2350";
export const MAX_WDR_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_CAMPAIGN_LOG_ENTRIES = 2000;
const MAX_RECENT_PROJECTS = 20;

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function isValidProjectId(id: unknown): id is string {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(id);
}

export function sanitizeProjectId(id: string): string {
  const cleaned = id
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return cleaned || `wdr-${Date.now()}`;
}

export function sanitizeFileName(name: string): string {
  const base = name
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 64);
  const safe = base || "well-project";
  return safe.toLowerCase().endsWith(".wdr") ? safe : `${safe}.wdr`;
}

export function generateProjectId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const rnd = Math.random().toString(36).slice(2, 10);
  return `wdr-${Date.now().toString(36)}-${rnd}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function inRange(value: unknown, min: number, max: number): value is number {
  return isFiniteNumber(value) && value >= min && value <= max;
}

function isOptionalBoundedString(value: unknown, maxLen: number): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.length <= maxLen)
  );
}

function isValidUtcTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.length < 20 || value.length > 35) {
    return false;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|\+00:00)$/.test(value)) {
    return false;
  }
  return !Number.isNaN(Date.parse(value));
}

function isValidCampaignState(value: unknown): value is CampaignState {
  if (!isPlainObject(value)) return false;
  if (
    typeof value.op_state !== "string" ||
    !(VALID_CAMPAIGN_OP_STATES as readonly string[]).includes(value.op_state)
  ) {
    return false;
  }
  if (value.bit_type !== "pdc" && value.bit_type !== "tri_cone") {
    return false;
  }
  if (!inRange(value.tvd_m, 0, 10_000)) return false;
  if (!inRange(value.bit_depth_m, 0, value.tvd_m + 50)) return false;
  if (!inRange(value.next_casing_depth_m, 0, 10_000)) return false;
  if (!inRange(value.last_casing_shoe_m, 0, 10_000)) return false;
  if (!inRange(value.lot_completed_for_shoe_m, -10, 10_000)) return false;
  if (!inRange(value.stands_in_hole, 0, 10_000)) return false;
  if (!inRange(value.rig_time_hrs, 0, 100_000)) return false;
  if (!inRange(value.bit_hours, 0, 100_000)) return false;
  if (!inRange(value.bit_health_pct, 0, 100)) return false;
  if (!inRange(value.pipe_fatigue_pct, 0, 100)) return false;
  if (!inRange(value.mud_weight_sg, 0.5, 3.5)) return false;
  if (!inRange(value.flow_in_lpm, 0, 10_000)) return false;
  if (!inRange(value.flow_out_lpm, 0, 20_000)) return false;
  if (!inRange(value.flow_out_pct, 0, 500)) return false;
  if (!inRange(value.wob_tons, 0, 100)) return false;
  if (!inRange(value.rpm, 0, 500)) return false;
  if (!inRange(value.pv_cp, 0, 200)) return false;
  if (!inRange(value.yp_lb_100ft2, 0, 200)) return false;
  if (!inRange(value.hole_diameter_in, 1, 48)) return false;
  if (!inRange(value.pipe_od_in, 1, 20)) return false;
  if (!inRange(value.pipe_id_in, 0.5, value.pipe_od_in)) return false;
  if (!inRange(value.tripping_speed_m_min, 0, 200)) return false;
  if (!inRange(value.swab_surge_bar, -500, 500)) return false;
  if (!inRange(value.bhp_bar, 0, 3_000)) return false;
  if (!inRange(value.lot_emw_sg, 0.5, 4.0)) return false;
  if (!inRange(value.maasp_bar, 0, 2_000)) return false;
  if (!inRange(value.lot_volume_pumped_l, 0, 100_000)) return false;
  if (!inRange(value.influx_volume_m3, 0, 500)) return false;
  if (!inRange(value.gas_top_depth_m, 0, 10_000)) return false;
  if (!inRange(value.pit_gain_m3, 0, 500)) return false;
  if (!inRange(value.gas_units_ppm, 0, 1_000_000)) return false;
  if (!inRange(value.sidpp_bar, 0, 2_000)) return false;
  if (!inRange(value.sicp_bar, 0, 2_000)) return false;
  if (!inRange(value.next_connection_at_m, 0, 10_000)) return false;
  if (!inRange(value.connection_timer_sec, 0, 3_600)) return false;
  if (!inRange(value.kick_open_seconds, 0, 86_400)) return false;

  const boolFields = [
    "pipe_washout_active",
    "bop_closed",
    "choke_open",
    "kick_active",
    "pumping_kill_mud",
    "salt_creep_active",
    "lost_circulation_active",
    "pack_off_active",
    "stuck_pipe_active",
  ];
  for (const key of boolFields) {
    if (typeof value[key] !== "boolean") return false;
  }

  if (
    !isOptionalBoundedString(value.guided_hint_en, 512) ||
    !isOptionalBoundedString(value.guided_hint_ar, 512) ||
    !isOptionalBoundedString(value.blowout_reason_en, 512) ||
    !isOptionalBoundedString(value.blowout_reason_ar, 512)
  ) {
    return false;
  }
  return true;
}

function isValidCampaignLog(value: unknown): value is CampaignLogEntry[] {
  if (!Array.isArray(value) || value.length > MAX_CAMPAIGN_LOG_ENTRIES) return false;
  return value.every((entry) => {
    if (!isPlainObject(entry)) return false;
    return (
      isFiniteNumber(entry.id) &&
      inRange(entry.timeSec, 0, 1_000_000) &&
      inRange(entry.depthM, 0, 10_000) &&
      typeof entry.kind === "string" &&
      (VALID_LOG_KINDS as readonly string[]).includes(entry.kind) &&
      typeof entry.title === "string" &&
      entry.title.length <= 160 &&
      typeof entry.detail === "string" &&
      entry.detail.length <= 512
    );
  });
}

function isValidKillSheet(value: unknown): value is KillSheetResult | null {
  if (value === null || value === undefined) return true;
  if (!isPlainObject(value)) return false;
  return (
    inRange(value.current_mw_sg, 0.5, 3.5) &&
    inRange(value.kill_mud_weight_sg, 0.5, 4.0) &&
    inRange(value.slow_pump_pressure_bar, 0, 1_000) &&
    inRange(value.icp_bar, 0, 2_000) &&
    inRange(value.fcp_bar, 0, 2_000) &&
    inRange(value.surface_to_bit_strokes, 0, 1_000_000) &&
    inRange(value.bit_to_surface_strokes, 0, 1_000_000) &&
    inRange(value.total_circulation_strokes, 0, 2_000_000)
  );
}

function isValidDrillingPayload(value: unknown): value is WellDrillingPayload {
  if (!isPlainObject(value)) return false;
  return (
    isValidCampaignState(value.campaignState) &&
    isValidCampaignLog(value.campaignLog) &&
    inRange(value.hazardCount, 0, 100_000) &&
    inRange(value.mitigatedCount, 0, 100_000) &&
    inRange(value.bitSwapCount, 0, 100_000) &&
    inRange(value.targetMwSg, 0.5, 3.5) &&
    inRange(value.totalStrokes, 0, 100_000_000) &&
    inRange(value.autoBuildElapsedSec, 0, 10_000_000)
  );
}

function isValidWellControlPayload(value: unknown): value is WellControlPayload {
  if (!isPlainObject(value)) return false;
  return (
    typeof value.scenario === "string" &&
    (VALID_WC_SCENARIOS as readonly string[]).includes(value.scenario) &&
    isValidCampaignState(value.campaignState) &&
    isValidCampaignLog(value.campaignLog) &&
    isValidKillSheet(value.killSheet) &&
    inRange(value.targetMwSg, 0.5, 3.5) &&
    inRange(value.chokeOpeningPct, 0, 100) &&
    inRange(value.totalStrokes, 0, 100_000_000) &&
    inRange(value.responsePenalty, 0, 1_000) &&
    typeof value.shoeFractured === "boolean" &&
    typeof value.properShutInDone === "boolean" &&
    typeof value.wellSecured === "boolean"
  );
}

function isValidCompletionState(value: unknown): value is CompletionState {
  if (!isPlainObject(value)) return false;
  if (
    typeof value.scenario !== "string" ||
    !(VALID_COMPLETION_SCENARIOS as readonly string[]).includes(value.scenario)
  ) {
    return false;
  }
  if (
    typeof value.phase !== "string" ||
    !(VALID_COMPLETION_PHASES as readonly string[]).includes(value.phase)
  ) {
    return false;
  }
  if (!isPlainObject(value.well_profile)) return false;
  const wp = value.well_profile;
  if (
    !inRange(wp.target_depth_m, 1, 20_000) ||
    !inRange(wp.reservoir_pressure_bar, 0, 3_000) ||
    !inRange(wp.productivity_index_m3_d_bar, 0, 500) ||
    !inRange(wp.casing_id_mm, 10, 1_000) ||
    typeof wp.formation_sand_risk !== "boolean" ||
    typeof wp.requires_gas_lift !== "boolean" ||
    typeof wp.open_hole !== "boolean"
  ) {
    return false;
  }
  if (!Array.isArray(value.string_items) || value.string_items.length > 100) {
    return false;
  }
  for (const item of value.string_items) {
    if (!isPlainObject(item)) return false;
    if (
      !isOptionalBoundedString(item.id, 128) ||
      typeof item.slot !== "string" ||
      !(VALID_COMPLETION_SLOTS as readonly string[]).includes(item.slot) ||
      typeof item.model_key !== "string" ||
      item.model_key.length === 0 ||
      item.model_key.length > 64 ||
      !isOptionalBoundedString(item.variant, 32) ||
      !inRange(item.depth_m, 0, 20_000) ||
      !inRange(item.od_mm, 0, 2_000)
    ) {
      return false;
    }
  }
  if (
    !isOptionalBoundedString(value.selected_tubing_size, 32) ||
    !inRange(value.choke_opening_pct, 0, 100) ||
    !inRange(value.gas_lift_rate_setpoint_m3_d, 0, 100_000) ||
    !inRange(value.elapsed_time_sec, 0, 100_000_000) ||
    !inRange(value.cumulative_oil_m3, 0, 100_000_000) ||
    !isOptionalBoundedString(value.failure_reason, 512)
  ) {
    return false;
  }
  const boolFields = [
    "scssv_open",
    "tree_wing_open",
    "packer_set",
    "pressure_test_passed",
    "perforated",
    "isolation_verified",
    "packer_integrity_ok",
  ];
  for (const key of boolFields) {
    if (typeof value[key] !== "boolean") return false;
  }
  return true;
}

function isValidCompletionPayload(value: unknown): value is WellCompletionPayload {
  if (!isPlainObject(value)) return false;
  if (!isValidCompletionState(value.completionState)) return false;
  if (typeof value.importedFromDrilling !== "boolean") return false;
  if (value.lastOutput !== null && value.lastOutput !== undefined) {
    if (!isPlainObject(value.lastOutput)) return false;
    const o = value.lastOutput;
    if (
      !isValidCompletionState(o.state) ||
      !inRange(o.oil_rate_m3_d, 0, 100_000) ||
      !inRange(o.whp_bar, 0, 3_000) ||
      !inRange(o.bhp_bar, 0, 3_000) ||
      !inRange(o.drawdown_bar, 0, 3_000) ||
      !inRange(o.annulus_pressure_bar, 0, 3_000) ||
      !inRange(o.gas_lift_rate_m3_d, 0, 100_000) ||
      typeof o.sand_production_active !== "boolean" ||
      typeof o.isolation_verified !== "boolean" ||
      !Array.isArray(o.validation_errors) ||
      o.validation_errors.length > 100
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Validates a decoded JSON value as a strict v1 `.wdr` project envelope.
 * Rejects malformed payloads and refuses future/unknown schema versions.
 */
export function validateWdrObject(data: unknown): WdrParseResult {
  if (!isPlainObject(data)) {
    return { ok: false, code: "invalid_root" };
  }

  if (data.format !== WDR_FORMAT) {
    return {
      ok: false,
      code: "invalid_format",
      detail: typeof data.format === "string" ? data.format : String(data.format ?? ""),
    };
  }

  if (
    typeof data.schemaVersion !== "number" ||
    !Number.isInteger(data.schemaVersion) ||
    data.schemaVersion < 1
  ) {
    return {
      ok: false,
      code: "invalid_schema_version",
      detail: String(data.schemaVersion ?? ""),
    };
  }

  if (data.schemaVersion > CURRENT_WDR_SCHEMA_VERSION) {
    return {
      ok: false,
      code: "unsupported_future_version",
      foundVersion: data.schemaVersion,
    };
  }

  if (
    !isValidProjectId(data.projectId) ||
    typeof data.name !== "string" ||
    data.name.trim().length === 0 ||
    data.name.trim().length > 120 ||
    !isValidUtcTimestamp(data.createdAt) ||
    !isValidUtcTimestamp(data.updatedAt)
  ) {
    return { ok: false, code: "missing_metadata" };
  }

  if (!isPlainObject(data.workspace)) {
    return { ok: false, code: "missing_workspace" };
  }
  const activeModule = data.workspace.activeModule;
  const unitSystem = data.workspace.unitSystem;
  if (
    (activeModule !== "well-drilling" && activeModule !== "well-control" && activeModule !== "well-completion") ||
    (unitSystem !== "metric" && unitSystem !== "us_oilfield")
  ) {
    return { ok: false, code: "missing_workspace" };
  }

  if (!isPlainObject(data.well)) {
    return { ok: false, code: "missing_well" };
  }
  if (
    typeof data.well.profileId !== "string" ||
    data.well.profileId.trim().length === 0 ||
    data.well.profileId.trim().length > 80 ||
    !inRange(data.well.targetDepthM, 1, 20_000)
  ) {
    return { ok: false, code: "missing_well" };
  }

  if (!isPlainObject(data.modules)) {
    return { ok: false, code: "missing_modules" };
  }
  if (!("well-drilling" in data.modules) || !("well-control" in data.modules)) {
    return { ok: false, code: "missing_modules" };
  }

  const rawDrilling = data.modules["well-drilling"];
  if (rawDrilling !== null && !isValidDrillingPayload(rawDrilling)) {
    return { ok: false, code: "invalid_module_payload", detail: "well-drilling" };
  }

  const rawWc = data.modules["well-control"];
  if (rawWc !== null && !isValidWellControlPayload(rawWc)) {
    return { ok: false, code: "invalid_module_payload", detail: "well-control" };
  }

  const rawCompletion = data.modules["well-completion"];
  if (
    rawCompletion !== undefined &&
    rawCompletion !== null &&
    !isValidCompletionPayload(rawCompletion)
  ) {
    return { ok: false, code: "invalid_module_payload", detail: "well-completion" };
  }

  const placeholderKeys = ["well-testing", "reservoir-sim"] as const;
  for (const key of placeholderKeys) {
    const val = data.modules[key];
    if (val !== undefined && val !== null && !isPlainObject(val)) {
      return { ok: false, code: "invalid_module_payload", detail: key };
    }
  }

  if (data.pvtFluid !== undefined && data.pvtFluid !== null && !isValidPvtFluidModel(data.pvtFluid)) {
    return { ok: false, code: "invalid_module_payload", detail: "pvtFluid" };
  }

  const project: WdrProjectFile = {
    format: WDR_FORMAT,
    schemaVersion: CURRENT_WDR_SCHEMA_VERSION,
    projectId: data.projectId,
    name: data.name.trim(),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    workspace: {
      activeModule: activeModule as ActiveWorkspaceModule,
      unitSystem: unitSystem as UnitSystem,
    },
    well: {
      profileId: data.well.profileId.trim(),
      targetDepthM: data.well.targetDepthM,
    },
    ...(data.pvtFluid ? { pvtFluid: cloneValue(data.pvtFluid) } : {}),
    modules: {
      "well-drilling": rawDrilling ? cloneValue(rawDrilling) : null,
      "well-control": rawWc ? cloneValue(rawWc) : null,
      "well-completion": rawCompletion ? cloneValue(rawCompletion) : null,
      "well-testing": isPlainObject(data.modules["well-testing"])
        ? cloneValue(data.modules["well-testing"])
        : null,
      "reservoir-sim": isPlainObject(data.modules["reservoir-sim"])
        ? cloneValue(data.modules["reservoir-sim"])
        : null,
    },
  };

  return { ok: true, project };
}

export function parseAndValidateWdr(raw: string): WdrParseResult {
  if (typeof raw !== "string") {
    return { ok: false, code: "invalid_json" };
  }
  if (raw.length > MAX_WDR_FILE_BYTES) {
    return {
      ok: false,
      code: "file_too_large",
      detail: String(raw.length),
    };
  }
  if (raw.trim().length === 0) {
    return { ok: false, code: "invalid_json" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return {
      ok: false,
      code: "invalid_json",
      detail: err instanceof Error ? err.message : undefined,
    };
  }
  return validateWdrObject(parsed);
}

export function serializeWdrProject(project: WdrProjectFile): string {
  return JSON.stringify(project, null, 2);
}

export function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Built-in seeded example project so users can immediately test reopening a
 * realistic mid-campaign well right before entering Trias Salifere (2,400 m).
 */
export function createSeededExampleProject(): WdrProjectFile {
  const depthM = 2350;
  const shoeM = 1650;
  const mwSg = 1.38;
  const lotEmw = 1.72;
  const bhpBar = Number((mwSg * 0.0981 * depthM).toFixed(2));
  const maaspBar = Number(((lotEmw - mwSg) * 0.0981 * shoeM).toFixed(2));
  const seededTime = "2026-12-19T12:00:00.000Z";

  const campaignState: CampaignState = {
    op_state: "drilling",
    tvd_m: depthM,
    bit_depth_m: depthM,
    next_casing_depth_m: 3200,
    last_casing_shoe_m: shoeM,
    lot_completed_for_shoe_m: shoeM,
    stands_in_hole: 82,
    rig_time_hrs: 96.5,
    bit_hours: 34.2,
    bit_health_pct: 74,
    pipe_fatigue_pct: 18,
    pipe_washout_active: false,
    mud_weight_sg: mwSg,
    flow_in_lpm: 2400,
    flow_out_lpm: 2400,
    flow_out_pct: 100,
    wob_tons: 14,
    rpm: 110,
    pv_cp: 20,
    yp_lb_100ft2: 16,
    hole_diameter_in: 12.25,
    pipe_od_in: 5.0,
    pipe_id_in: 4.276,
    bit_type: "pdc",
    tripping_speed_m_min: 18,
    swab_surge_bar: 0,
    bhp_bar: bhpBar,
    lot_emw_sg: lotEmw,
    maasp_bar: maaspBar,
    lot_volume_pumped_l: 240,
    bop_closed: false,
    choke_open: false,
    kick_active: false,
    pumping_kill_mud: false,
    influx_volume_m3: 0,
    gas_top_depth_m: depthM,
    pit_gain_m3: 0,
    gas_units_ppm: 185,
    sidpp_bar: 0,
    sicp_bar: 0,
    next_connection_at_m: 2378.5,
    connection_timer_sec: 0,
    salt_creep_active: false,
    lost_circulation_active: false,
    pack_off_active: false,
    stuck_pipe_active: false,
    kick_open_seconds: 0,
    guided_hint_en:
      "Approaching Trias Salifere (2,400 m) — raise MW above 1.90 g/cm3 before entering the salt section.",
    guided_hint_ar:
      "اقتراب من طبقة الملح الثلاثي (2,400 م) — ارفع كثافة الطين فوق 1.90 جم/سم³ قبل دخول الملح.",
    blowout_reason_en: null,
    blowout_reason_ar: null,
  };

  const campaignLog: CampaignLogEntry[] = [
    {
      id: 1,
      timeSec: 0,
      depthM: 50,
      kind: "milestone",
      title: "Surface Drilling Started",
      detail: "Mio-Pliocene (0–250 m), 26\" hole, WBM 1.08 g/cm³",
    },
    {
      id: 2,
      timeSec: 18,
      depthM: 100,
      kind: "milestone",
      title: "18-5/8\" Surface Casing & Cement",
      detail: "Shoe set and cemented at 100 m TVD",
    },
    {
      id: 3,
      timeSec: 52,
      depthM: 1650,
      kind: "milestone",
      title: "13-3/8\" Intermediate Casing + LOT",
      detail: "Shoe cemented at 1,650 m TVD — LOT EMW 1.72 g/cm³",
    },
    {
      id: 4,
      timeSec: 88,
      depthM: 2350,
      kind: "milestone",
      title: "Pre-Trias Salt Checkpoint",
      detail: "Jurassic / Liassic carbonate section (2,350 m) — prepare OBM weight-up",
    },
  ];

  const modules: WorkspaceModules = createEmptyWorkspaceModules();
  modules["well-drilling"] = {
    campaignState,
    campaignLog,
    hazardCount: 0,
    mitigatedCount: 0,
    bitSwapCount: 1,
    targetMwSg: mwSg,
    totalStrokes: 4200,
    autoBuildElapsedSec: 88,
  };

  return {
    format: WDR_FORMAT,
    schemaVersion: CURRENT_WDR_SCHEMA_VERSION,
    projectId: SEEDED_PROJECT_ID,
    name: "Hassi Messaoud — Pre-Trias Salt (2,350 m)",
    createdAt: seededTime,
    updatedAt: seededTime,
    workspace: {
      activeModule: "well-drilling",
      unitSystem: "metric",
    },
    well: {
      profileId: DEFAULT_WELL_PROFILE_ID,
      targetDepthM: DEFAULT_TARGET_DEPTH_M,
    },
    modules,
  };
}

export function extractCurrentDepthFromProject(project: WdrProjectFile): number {
  const active = project.workspace.activeModule;
  const activePayload = project.modules[active];
  if (activePayload && "campaignState" in activePayload) {
    return Math.round(activePayload.campaignState.tvd_m);
  }
  if (activePayload && "completionState" in activePayload) {
    return Math.round(activePayload.completionState.well_profile.target_depth_m);
  }
  const drilling = project.modules["well-drilling"];
  if (drilling) return Math.round(drilling.campaignState.tvd_m);
  const wc = project.modules["well-control"];
  if (wc) return Math.round(wc.campaignState.tvd_m);
  const completion = project.modules["well-completion"];
  if (completion) return Math.round(completion.completionState.well_profile.target_depth_m);
  return 0;
}

export function projectToRecentEntry(
  project: WdrProjectFile,
  fileName?: string,
  filePath?: string | null
): RecentProjectEntry {
  return {
    projectId: project.projectId,
    name: project.name,
    activeModule: project.workspace.activeModule,
    targetDepthM: project.well.targetDepthM,
    currentDepthM: extractCurrentDepthFromProject(project),
    updatedAt: project.updatedAt,
    isSeeded: project.projectId === SEEDED_PROJECT_ID,
    fileName: fileName ?? sanitizeFileName(project.name),
    filePath: filePath ?? undefined,
  };
}

function readRecentIndexRaw(): RecentProjectEntry[] | null {
  const storage = getStorage();
  if (!storage) return null;
  const raw = storage.getItem(RECENT_PROJECTS_KEY);
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is RecentProjectEntry => {
      return (
        isPlainObject(item) &&
        typeof item.projectId === "string" &&
        typeof item.name === "string" &&
        (item.activeModule === "well-drilling" || item.activeModule === "well-control" || item.activeModule === "well-completion") &&
        isFiniteNumber(item.targetDepthM) &&
        isFiniteNumber(item.currentDepthM) &&
        typeof item.updatedAt === "string"
      );
    });
  } catch {
    return [];
  }
}

function writeRecentIndex(entries: RecentProjectEntry[]): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(entries.slice(0, MAX_RECENT_PROJECTS)));
}

export function listRecentProjects(): RecentProjectEntry[] {
  const existing = readRecentIndexRaw();
  if (existing !== null) {
    return existing;
  }
  // Seed one built-in example project on first boot
  const seeded = createSeededExampleProject();
  const initial = [projectToRecentEntry(seeded)];
  try {
    writeRecentIndex(initial);
    if (!isTauriRuntime()) {
      const storage = getStorage();
      if (storage && !storage.getItem(`${WDR_STORAGE_PREFIX}${SEEDED_PROJECT_ID}`)) {
        storage.setItem(
          `${WDR_STORAGE_PREFIX}${SEEDED_PROJECT_ID}`,
          serializeWdrProject(seeded)
        );
      }
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return initial;
}

export function upsertRecentProject(entry: RecentProjectEntry): RecentProjectEntry[] {
  const list = listRecentProjects().filter((p) => p.projectId !== entry.projectId);
  const next = [entry, ...list].slice(0, MAX_RECENT_PROJECTS);
  writeRecentIndex(next);
  return next;
}

export function removeRecentProject(projectId: string): RecentProjectEntry[] {
  const next = listRecentProjects().filter((p) => p.projectId !== projectId);
  writeRecentIndex(next);
  return next;
}

function readLocalRawProject(projectId: string): string | null {
  const storage = getStorage();
  if (!storage) return null;
  return storage.getItem(`${WDR_STORAGE_PREFIX}${sanitizeProjectId(projectId)}`);
}

function inspectExistingSchemaVersion(raw: string | null): number | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (isPlainObject(parsed) && typeof parsed.schemaVersion === "number") {
      return parsed.schemaVersion;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Persists a validated v1 `.wdr` project to Tauri native filesystem storage
 * (or localStorage strictly for browser & Vitest). Never duplicates full
 * payloads into localStorage in Tauri runtime, and isolates recent-index errors.
 */
export async function saveWdrProject(
  project: WdrProjectFile,
  options?: string | { fileName?: string; targetPath?: string | null }
): Promise<{ savedPath: string | null; recent: RecentProjectEntry[] }> {
  const opts = typeof options === "string" ? { fileName: options } : (options ?? {});
  const check = validateWdrObject(project);
  if (!check.ok) {
    throw new Error(`Refusing to save invalid .wdr project (${check.code})`);
  }

  const safeId = check.project.projectId;
  const normalized: WdrProjectFile = check.project;
  const json = serializeWdrProject(normalized);
  let savedPath: string | null = null;

  if (isTauriRuntime()) {
    if (opts.targetPath) {
      savedPath = await physicsBridge.saveWdrToPath(opts.targetPath, json);
    } else {
      savedPath = await physicsBridge.saveWdrProject(safeId, json);
    }
  } else {
    const existingLocalVer = inspectExistingSchemaVersion(readLocalRawProject(safeId));
    if (existingLocalVer !== null && existingLocalVer > CURRENT_WDR_SCHEMA_VERSION) {
      throw new Error(
        `Refusing to overwrite future schema version v${existingLocalVer} for project ${safeId}`
      );
    }
    const storage = getStorage();
    if (storage) {
      storage.setItem(`${WDR_STORAGE_PREFIX}${safeId}`, json);
    }
  }

  let recent: RecentProjectEntry[];
  try {
    recent = upsertRecentProject(
      projectToRecentEntry(normalized, opts.fileName, savedPath ?? opts.targetPath ?? undefined)
    );
  } catch {
    recent = listRecentProjects();
  }
  return { savedPath, recent };
}

/**
 * Loads and strictly validates a `.wdr` project by ID or explicit file path.
 * In Tauri runtime, reads authoritatively from the native filesystem.
 */
export async function loadWdrProjectById(
  projectId: string,
  filePath?: string | null
): Promise<WdrParseResult> {
  if (!isValidProjectId(projectId)) {
    return { ok: false, code: "missing_metadata", detail: "Invalid projectId" };
  }

  if (isTauriRuntime()) {
    if (projectId === SEEDED_PROJECT_ID && !filePath) {
      return { ok: true, project: createSeededExampleProject() };
    }
    try {
      const raw = filePath
        ? await physicsBridge.loadWdrFromPath(filePath)
        : await physicsBridge.loadWdrProject(projectId);
      return parseAndValidateWdr(raw);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      if (detail.includes("Unauthorized")) {
        return { ok: false, code: "unauthorized_path", detail };
      }
      return {
        ok: false,
        code: "invalid_json",
        detail,
      };
    }
  }

  const raw = readLocalRawProject(projectId);
  if (raw === null) {
    if (projectId === SEEDED_PROJECT_ID) {
      return { ok: true, project: createSeededExampleProject() };
    }
    return { ok: false, code: "invalid_json", detail: "Project file not found" };
  }

  return parseAndValidateWdr(raw);
}

export async function loadWdrFromPath(path: string): Promise<WdrParseResult> {
  try {
    const raw = await physicsBridge.loadWdrFromPath(path);
    return parseAndValidateWdr(raw);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    if (detail.includes("Unauthorized")) {
      return { ok: false, code: "unauthorized_path", detail };
    }
    if (detail.includes("maximum") || detail.includes("MAX_WDR_FILE_BYTES")) {
      return { ok: false, code: "file_too_large", detail };
    }
    if (detail.toLowerCase().includes("future schemaversion")) {
      return { ok: false, code: "unsupported_future_version" };
    }
    return { ok: false, code: "invalid_json", detail };
  }
}

export async function deleteWdrProjectStorage(
  projectId: string
): Promise<RecentProjectEntry[]> {
  if (isTauriRuntime()) {
    if (isValidProjectId(projectId)) {
      await physicsBridge.deleteWdrProject(projectId);
    }
  } else {
    const storage = getStorage();
    if (storage && isValidProjectId(projectId)) {
      storage.removeItem(`${WDR_STORAGE_PREFIX}${projectId}`);
    }
  }
  return removeRecentProject(projectId);
}

export async function checkWdrEntryExists(entry: RecentProjectEntry): Promise<boolean> {
  if (entry.isSeeded) return true;
  if (isTauriRuntime()) {
    try {
      return await physicsBridge.checkWdrExists(entry.projectId, entry.filePath ?? null);
    } catch {
      return false;
    }
  }
  return readLocalRawProject(entry.projectId) !== null;
}

export async function readWdrFromFile(file: File): Promise<WdrParseResult> {
  if (file.size > MAX_WDR_FILE_BYTES) {
    return {
      ok: false,
      code: "file_too_large",
      detail: String(file.size),
    };
  }
  try {
    const text = await file.text();
    return parseAndValidateWdr(text);
  } catch (err) {
    return {
      ok: false,
      code: "invalid_json",
      detail: err instanceof Error ? err.message : undefined,
    };
  }
}

export function exportWdrToDownload(project: WdrProjectFile, fileName?: string): string {
  const targetName = sanitizeFileName(fileName ?? project.name);
  if (typeof document === "undefined" || typeof URL === "undefined") {
    return targetName;
  }
  const blob = new Blob([serializeWdrProject(project)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = targetName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return targetName;
}

/**
 * Generates a canonical dirty-state fingerprint from the full persisted
 * workspace payload (excluding timestamps and transient UI state).
 */
export function computeWorkspaceFingerprint(payload: {
  name: string;
  workspace: WdrProjectFile["workspace"];
  well: WdrProjectFile["well"];
  pvtFluid?: PvtFluidModel | null;
  modules: WorkspaceModules;
}): string {
  return JSON.stringify(
    canonicalizeValue({
      name: payload.name.trim(),
      workspace: payload.workspace,
      well: payload.well,
      pvtFluid: payload.pvtFluid ?? null,
      modules: payload.modules,
    })
  );
}
