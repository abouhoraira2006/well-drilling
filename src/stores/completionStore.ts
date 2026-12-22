import { computed, reactive, toRaw, watch } from "vue";
import { physicsBridge } from "../core/physicsBridge";
import type {
  CompletionEvent,
  CompletionScenarioId,
  CompletionSlotType,
  CompletionState,
  CompletionStepOutput,
  CompletionStringItem,
  CompletionWellProfile,
} from "../types/completion";
import type { WellCompletionPayload } from "../types/workspace";
import type { Formation } from "../types/physics";
import { useSim3dStore } from "./sim3dStore";
import { useSimulatorStore } from "./simulatorStore";
import {
  defaultDepthForSlot,
  findPaletteEntry,
  paletteVariantsForModel,
  type CompletionPaletteEntry,
} from "../modules/well-completion/catalogMap";
import {
  classifyCompletionError,
  type CompletionActionError,
} from "../modules/well-completion/completionErrors";

export type CompletionViewportMode = "2d" | "3d";

interface CompletionStoreState {
  state: CompletionState | null;
  output: CompletionStepOutput | null;
  selectedScenario: CompletionScenarioId;
  viewportMode: CompletionViewportMode;
  validationErrors: string[];
  actionError: CompletionActionError | null;
  importedFromDrilling: boolean;
  initialized: boolean;
  busy: boolean;
}

const COMPLETION_TICK_MS = 700;
const COMPLETION_TICK_DT_SEC = 60;

const store = reactive<CompletionStoreState>({
  state: null,
  output: null,
  selectedScenario: "natural_flow",
  viewportMode: "2d",
  validationErrors: [],
  actionError: null,
  importedFromDrilling: false,
  initialized: false,
  busy: false,
});

let tickTimer: ReturnType<typeof setInterval> | null = null;
let tickInFlight = false;
let mounted = false;
let visibilityBound = false;
let itemIdCounter = 0;

function nextItemId(modelKey: string): string {
  itemIdCounter += 1;
  return `${modelKey}-${Date.now().toString(36)}-${itemIdCounter}`;
}

function normalizeStringItems(items: CompletionStringItem[]): CompletionStringItem[] {
  return items.map((item) => ({
    ...item,
    id: item.id && item.id.trim().length > 0 ? item.id : nextItemId(item.model_key),
  }));
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function formationAtDepth(formations: Formation[], depthM: number): Formation | null {
  if (!formations.length) return null;
  return (
    formations.find((f) => depthM >= f.top_m && depthM <= f.bottom_m) ??
    formations[formations.length - 1]
  );
}

function casingIdFromOdIn(odIn: number | undefined): number {
  switch (odIn) {
    case 7:
      return 154.8;
    case 9.625:
      return 216.8;
    case 13.375:
      return 311.0;
    case 18.625:
      return 472.0;
    default:
      return 154.8;
  }
}

/**
 * Derives a completion well card from the currently drilled campaign in sim3dStore.
 * Returns null when no drilled profile exists so Rust applies the scenario default.
 */
export function deriveDrilledWellProfile(): CompletionWellProfile | null {
  const sim3d = useSim3dStore();
  const sim = useSimulatorStore();
  const campaign =
    sim3d.s3d.campaignState ??
    sim3d.s3d.currentProjectModules["well-drilling"]?.campaignState ??
    null;

  if (!campaign || !Number.isFinite(campaign.tvd_m) || campaign.tvd_m < 200) {
    return null;
  }

  const targetDepthM = clamp(campaign.tvd_m, 200, 10_000);
  const formation = formationAtDepth(sim.state.formations, targetDepthM);
  const poreEmw = formation
    ? formation.pore_pressure_emw_top +
      ((formation.pore_pressure_emw_bottom - formation.pore_pressure_emw_top) *
        clamp(
          (targetDepthM - formation.top_m) /
            Math.max(1, formation.bottom_m - formation.top_m),
          0,
          1
        ))
    : 1.25;
  const reservoirPressureBar = clamp(poreEmw * 0.0980665 * targetDepthM, 20, 1500);

  const casingProgram = sim.state.casingProgram;
  const deepestCasing = [...casingProgram]
    .filter((stage) => stage.bottom_m <= targetDepthM + 50)
    .sort((a, b) => b.bottom_m - a.bottom_m)[0];
  const casingIdMm = deepestCasing
    ? casingIdFromOdIn(deepestCasing.casing_od_in)
    : 154.8;

  const hydrostaticOilBar = 0.83 * 0.0980665 * targetDepthM;
  const requiresGasLift = reservoirPressureBar <= hydrostaticOilBar + 10;

  return {
    target_depth_m: targetDepthM,
    reservoir_pressure_bar: Number(reservoirPressureBar.toFixed(2)),
    productivity_index_m3_d_bar: 3.0,
    casing_id_mm: casingIdMm,
    formation_sand_risk: Boolean(
      formation && /unconsolidated/i.test(formation.lithology_en)
    ),
    requires_gas_lift: requiresGasLift,
    open_hole: campaign.last_casing_shoe_m < targetDepthM - 50,
  };
}

function stopTicking() {
  if (tickTimer !== null) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

async function stepOnce(dtSec: number) {
  if (!store.state) return;
  const out = await physicsBridge.stepCompletionTick(toRaw(store.state), dtSec);
  store.output = out;
  store.state = out.state;
  store.validationErrors = out.validation_errors;
  if (out.state.phase !== "producing") {
    stopTicking();
  }
}

async function tickOnce() {
  if (!mounted || tickInFlight || !store.state || store.state.phase !== "producing") {
    stopTicking();
    return;
  }
  if (typeof document !== "undefined" && document.hidden) {
    stopTicking();
    return;
  }
  tickInFlight = true;
  try {
    await stepOnce(COMPLETION_TICK_DT_SEC);
  } catch (err) {
    store.actionError = classifyCompletionError(
      err instanceof Error ? err.message : String(err)
    );
    stopTicking();
  } finally {
    tickInFlight = false;
  }
}

function startTicking() {
  if (!mounted || tickTimer !== null || !store.state || store.state.phase !== "producing") {
    return;
  }
  if (typeof document !== "undefined" && document.hidden) return;
  tickTimer = setInterval(() => {
    void tickOnce();
  }, COMPLETION_TICK_MS);
}

function syncTickForPhase() {
  if (mounted && store.state?.phase === "producing") {
    startTicking();
  } else {
    stopTicking();
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    stopTicking();
  } else {
    syncTickForPhase();
  }
}

/** Watches the Rust phase so production ticks start and stop without manual calls. */
watch(
  () => store.state?.phase,
  () => syncTickForPhase()
);

export function getCompletionWorkspacePayload(): WellCompletionPayload | null {
  if (!store.state) return null;
  return {
    completionState: toRaw(store.state),
    lastOutput: store.output ? toRaw(store.output) : null,
    importedFromDrilling: store.importedFromDrilling,
  };
}

export function resetCompletionWorkspace(): void {
  stopTicking();
  store.state = null;
  store.output = null;
  store.validationErrors = [];
  store.actionError = null;
  store.importedFromDrilling = false;
  store.initialized = false;
}

export function applyCompletionWorkspacePayload(payload: WellCompletionPayload): void {
  stopTicking();
  store.selectedScenario = payload.completionState.scenario;
  store.state = {
    ...payload.completionState,
    selected_tubing_size: payload.completionState.selected_tubing_size ?? '3-1/2"',
    string_items: normalizeStringItems(payload.completionState.string_items),
  };
  store.output = payload.lastOutput;
  store.importedFromDrilling = payload.importedFromDrilling;
  store.validationErrors = payload.lastOutput?.validation_errors ?? [];
  store.actionError = null;
  store.initialized = true;
}

export function useCompletionStore() {
  const phase = computed(() => store.state?.phase ?? "designing");
  const scenario = computed(() => store.selectedScenario);
  const wellProfile = computed(() => store.state?.well_profile ?? null);
  const output = computed(() => store.output);
  const validationErrors = computed(() => store.validationErrors);
  const actionError = computed(() => store.actionError);
  const isGuidedScenario = computed(() => store.selectedScenario !== "free_workbench");
  const isDesigning = computed(() => phase.value === "designing");
  const selectedTubingSize = computed(
    () => store.state?.selected_tubing_size ?? '3-1/2"'
  );
  const hasSpm = computed(() =>
    Boolean(store.state?.string_items.some((i) => i.model_key === "spm_gas_lift"))
  );
  const hasSandScreen = computed(() =>
    Boolean(
      store.state?.string_items.some(
        (i) => i.model_key === "slotted_liner" || i.model_key === "wire_wrapped_screen"
      )
    )
  );
  const itemForSlot = computed(() => (slot: CompletionSlotType) =>
    store.state?.string_items.find((i) => i.slot === slot) ?? null
  );

  function onMount() {
    mounted = true;
    if (typeof document !== "undefined" && !visibilityBound) {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = true;
    }
    syncTickForPhase();
  }

  function dispose() {
    mounted = false;
    stopTicking();
    if (typeof document !== "undefined" && visibilityBound) {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      visibilityBound = false;
    }
  }

  async function initScenario(
    nextScenario: CompletionScenarioId,
    options?: { importDrilledProfile?: boolean }
  ): Promise<CompletionState | null> {
    stopTicking();
    store.busy = true;
    try {
      const shouldImport =
        nextScenario === "free_workbench" && options?.importDrilledProfile !== false;
      const drilled = shouldImport ? deriveDrilledWellProfile() : null;
      const initial = await physicsBridge.initCompletionState(nextScenario, drilled);
      store.selectedScenario = nextScenario;
      store.importedFromDrilling = Boolean(drilled);
      store.state = initial;
      store.actionError = null;
      store.initialized = true;
      await stepOnce(0);
      return store.state;
    } catch (err) {
      store.actionError = classifyCompletionError(
        err instanceof Error ? err.message : String(err)
      );
      return null;
    } finally {
      store.busy = false;
    }
  }

  async function validateString(): Promise<string[]> {
    if (!store.state) return [];
    const errors = await physicsBridge.validateCompletionString(toRaw(store.state));
    store.validationErrors = errors;
    return errors;
  }

  function guardDesignEditable(): boolean {
    if (!store.state) return false;
    if (store.state.phase === "designing") return true;
    store.actionError = {
      key: "completion.errors.stringLocked",
      raw: "String editing is locked after Run In Hole.",
    };
    return false;
  }

  function smartDefaultDepth(slot: CompletionSlotType, entry: CompletionPaletteEntry): number {
    if (!store.state) return defaultDepthForSlot(slot, 3500);
    const targetDepth = store.state.well_profile.target_depth_m;
    const packer = store.state.string_items.find((i) => i.slot === "packer");
    const packerDepth = packer ? packer.depth_m : Math.max(200, targetDepth - 200);

    if (entry.modelKey === "spm_gas_lift") {
      const spmCount = store.state.string_items.filter((i) => i.model_key === "spm_gas_lift").length;
      const ratios = [0.35, 0.55, 0.72, 0.84];
      const ratio = ratios[spmCount % ratios.length];
      return Math.round(clamp(packerDepth * ratio, 150, packerDepth - 40));
    }
    if (entry.modelKey === "landing_nipple" && entry.variant === "XN") {
      return Math.round(clamp(packerDepth + 40, packerDepth + 10, targetDepth - 20));
    }
    if (entry.modelKey === "landing_nipple" && entry.variant === "X") {
      return Math.round(clamp(packerDepth - 40, 100, packerDepth - 10));
    }
    return Math.round(defaultDepthForSlot(slot, targetDepth));
  }

  async function setTubingSize(size: string): Promise<boolean> {
    if (!guardDesignEditable() || !store.state) return false;
    store.state.selected_tubing_size = size;
    // Remove any legacy manual tubing items since auto-tubing now spans the string
    store.state.string_items = store.state.string_items.filter((i) => i.slot !== "tubing");
    store.actionError = null;
    await stepOnce(0);
    return true;
  }

  async function addItemToSlot(
    slot: CompletionSlotType,
    entry: CompletionPaletteEntry
  ): Promise<boolean> {
    if (!guardDesignEditable() || !store.state) return false;
    if (!entry.allowedSlots.includes(slot)) return false;

    const multiInstanceSlot = slot === "downhole_accessory";
    const multiDistinctWellhead = slot === "wellhead_tree";

    const existing = multiInstanceSlot
      ? undefined
      : multiDistinctWellhead
        ? store.state.string_items.find((i) => i.slot === slot && i.model_key === entry.modelKey)
        : store.state.string_items.find((i) => i.slot === slot);

    const nextItem: CompletionStringItem = {
      id: existing?.id && existing.id.length > 0 ? existing.id : nextItemId(entry.modelKey),
      slot,
      model_key: entry.modelKey,
      variant: entry.variant,
      depth_m: existing ? existing.depth_m : smartDefaultDepth(slot, entry),
      od_mm: existing && existing.model_key === entry.modelKey
        ? existing.od_mm
        : entry.defaultOdMm,
    };

    if (multiInstanceSlot) {
      store.state.string_items = [...store.state.string_items, nextItem];
    } else if (multiDistinctWellhead) {
      store.state.string_items = [
        ...store.state.string_items.filter(
          (i) => !(i.slot === slot && i.model_key === entry.modelKey)
        ),
        nextItem,
      ];
    } else {
      store.state.string_items = [
        ...store.state.string_items.filter((i) => i.slot !== slot),
        nextItem,
      ];
    }
    store.actionError = null;
    await stepOnce(0);
    return true;
  }

  async function removeItemById(id: string): Promise<boolean> {
    if (!guardDesignEditable() || !store.state) return false;
    const before = store.state.string_items.length;
    store.state.string_items = store.state.string_items.filter((i) => i.id !== id);
    if (store.state.string_items.length === before) return false;
    store.actionError = null;
    await stepOnce(0);
    return true;
  }

  async function removeItemFromSlot(slot: CompletionSlotType): Promise<boolean> {
    if (!guardDesignEditable() || !store.state) return false;
    store.state.string_items = store.state.string_items.filter((i) => i.slot !== slot);
    store.actionError = null;
    await stepOnce(0);
    return true;
  }

  async function updateItemById(
    id: string,
    patch: { depth_m?: number; variant?: string | null; od_mm?: number }
  ): Promise<boolean> {
    if (!guardDesignEditable() || !store.state) return false;
    const idx = store.state.string_items.findIndex((i) => i.id === id);
    if (idx < 0) return false;

    const items = [...store.state.string_items];
    const current = items[idx];
    let nextOd = patch.od_mm ?? current.od_mm;
    if (patch.variant !== undefined && patch.variant !== current.variant) {
      const variantEntry = paletteVariantsForModel(current.model_key).find(
        (e) => e.variant === patch.variant
      );
      if (variantEntry) nextOd = variantEntry.defaultOdMm;
      else if (patch.od_mm === undefined) {
        const base = findPaletteEntry(current.model_key);
        if (base) nextOd = base.defaultOdMm;
      }
    }

    items[idx] = {
      ...current,
      depth_m:
        patch.depth_m !== undefined
          ? clamp(patch.depth_m, 0, store.state.well_profile.target_depth_m)
          : current.depth_m,
      variant: patch.variant !== undefined ? patch.variant : current.variant,
      od_mm: clamp(nextOd, 1, 600),
    };
    store.state.string_items = items;
    store.actionError = null;
    await stepOnce(0);
    return true;
  }

  async function updateItemDepthOrVariant(
    slot: CompletionSlotType,
    patch: { depth_m?: number; variant?: string | null; od_mm?: number }
  ): Promise<boolean> {
    if (!store.state) return false;
    const target = store.state.string_items.find((i) => i.slot === slot);
    if (!target?.id) return false;
    return updateItemById(target.id, patch);
  }

  async function triggerEvent(event: CompletionEvent): Promise<boolean> {
    if (!store.state || store.busy) return false;
    store.busy = true;
    try {
      const next = await physicsBridge.triggerCompletionEvent(toRaw(store.state), event);
      store.state = next;
      store.actionError = null;
      await stepOnce(0);
      return true;
    } catch (err) {
      store.actionError = classifyCompletionError(
        err instanceof Error ? err.message : String(err)
      );
      return false;
    } finally {
      store.busy = false;
    }
  }

  async function setChokePct(pct: number): Promise<void> {
    if (!store.state) return;
    store.state.choke_opening_pct = clamp(pct, 0, 100);
    await stepOnce(0);
  }

  async function setGasLiftRate(rateM3D: number): Promise<void> {
    if (!store.state) return;
    store.state.gas_lift_rate_setpoint_m3_d = clamp(rateM3D, 0, 50_000);
    await stepOnce(0);
  }

  async function resetCompletion(): Promise<void> {
    await initScenario(store.selectedScenario, {
      importDrilledProfile: store.selectedScenario === "free_workbench",
    });
  }

  function setViewportMode(mode: CompletionViewportMode) {
    store.viewportMode = mode;
  }

  return {
    store,
    phase,
    scenario,
    wellProfile,
    output,
    validationErrors,
    actionError,
    isGuidedScenario,
    isDesigning,
    selectedTubingSize,
    hasSpm,
    hasSandScreen,
    itemForSlot,
    onMount,
    dispose,
    initScenario,
    validateString,
    setTubingSize,
    addItemToSlot,
    removeItemById,
    removeItemFromSlot,
    updateItemById,
    updateItemDepthOrVariant,
    triggerEvent,
    setChokePct,
    setGasLiftRate,
    resetCompletion,
    setViewportMode,
  };
}
