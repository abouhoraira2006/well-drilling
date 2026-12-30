<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  Box,
  CheckCircle2,
  Layers,
  RotateCcw,
  ShieldCheck,
} from "lucide-vue-next";
import { useCompletionStore } from "../../stores/completionStore";
import { useSim3dStore } from "../../stores/sim3dStore";
import { fmtPressure } from "../../utils/units";
import type { CompletionEvent, CompletionScenarioId, CompletionSlotType } from "../../types/completion";
import { type CompletionPaletteEntry } from "./catalogMap";
import CompletionEquipmentPalette from "./components/CompletionEquipmentPalette.vue";
import CompletionWellbore2D from "./components/CompletionWellbore2D.vue";
import CompletionWellbore3D from "./components/CompletionWellbore3D.vue";
import CompletionControlDock from "./components/CompletionControlDock.vue";
import CompletionAdvisorPanel from "./components/CompletionAdvisorPanel.vue";
import DockSplitter from "../../components/layout/DockSplitter.vue";
import ToolWindowEdge from "../../components/layout/ToolWindowEdge.vue";
import WorkspaceLayoutMenu, {
  type LayoutToggleItem,
} from "../../components/layout/WorkspaceLayoutMenu.vue";
import {
  DOCK_COLLAPSE_SNAP_PX,
  useWorkspaceLayout,
} from "../../core/workspaceLayout";

const { t } = useI18n();
const completion = useCompletionStore();
const { s3d, markWorkspaceDirty } = useSim3dStore();
const {
  layout,
  effectiveCompletionBottomHeight,
  completionDockDensity,
  setCompletionBottomHeight,
  setCompletionBottomCollapsed,
  toggleCompletionBottom,
  toggleCompletionKpi,
  resetAllWorkspaceLayouts,
} = useWorkspaceLayout();

const PALETTE_WIDTH_KEY = "wc_palette_width_px";
const ADVISOR_WIDTH_KEY = "wc_advisor_width_px";
const PALETTE_DEFAULT_WIDTH = 252;
const PALETTE_MIN_WIDTH = 200;
const PALETTE_MAX_WIDTH = 380;
const ADVISOR_DEFAULT_WIDTH = 310;
const ADVISOR_MIN_WIDTH = 240;
const ADVISOR_MAX_WIDTH = 480;

function clampWidth(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function loadPersistedWidth(key: string, fallback: number, min: number, max: number): number {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampWidth(parsed, min, max) : fallback;
  } catch {
    return fallback;
  }
}

function persistWidth(key: string, value: number) {
  try {
    window.localStorage.setItem(key, String(Math.round(value)));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

const draggingEntry = ref<CompletionPaletteEntry | null>(null);
const paletteCollapsed = ref(false);
const advisorCollapsed = ref(false);
const paletteWidth = ref(
  loadPersistedWidth(PALETTE_WIDTH_KEY, PALETTE_DEFAULT_WIDTH, PALETTE_MIN_WIDTH, PALETTE_MAX_WIDTH)
);
const advisorWidth = ref(
  loadPersistedWidth(ADVISOR_WIDTH_KEY, ADVISOR_DEFAULT_WIDTH, ADVISOR_MIN_WIDTH, ADVISOR_MAX_WIDTH)
);

interface ResizeSession {
  startX: number;
  startWidth: number;
  isRtl: boolean;
}
let paletteResize: ResizeSession | null = null;
let advisorResize: ResizeSession | null = null;

function startPaletteResize(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  paletteResize = {
    startX: event.clientX,
    startWidth: paletteWidth.value,
    isRtl: document.documentElement.dir === "rtl",
  };
  window.addEventListener("pointermove", onPaletteResizeMove);
  window.addEventListener("pointerup", endPaletteResize);
  window.addEventListener("pointercancel", endPaletteResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function onPaletteResizeMove(event: PointerEvent) {
  if (!paletteResize) return;
  const dx = event.clientX - paletteResize.startX;
  const delta = paletteResize.isRtl ? -dx : dx;
  paletteWidth.value = clampWidth(
    paletteResize.startWidth + delta,
    PALETTE_MIN_WIDTH,
    PALETTE_MAX_WIDTH
  );
}

function endPaletteResize() {
  if (!paletteResize) return;
  paletteResize = null;
  window.removeEventListener("pointermove", onPaletteResizeMove);
  window.removeEventListener("pointerup", endPaletteResize);
  window.removeEventListener("pointercancel", endPaletteResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
  persistWidth(PALETTE_WIDTH_KEY, paletteWidth.value);
}

function resetPaletteWidth() {
  paletteWidth.value = PALETTE_DEFAULT_WIDTH;
  persistWidth(PALETTE_WIDTH_KEY, paletteWidth.value);
}

function onPaletteResizerKeydown(event: KeyboardEvent) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const rtl = document.documentElement.dir === "rtl";
  const grow = event.key === "ArrowRight" ? !rtl : rtl;
  paletteWidth.value = clampWidth(
    paletteWidth.value + (grow ? 16 : -16),
    PALETTE_MIN_WIDTH,
    PALETTE_MAX_WIDTH
  );
  persistWidth(PALETTE_WIDTH_KEY, paletteWidth.value);
  event.preventDefault();
}

function startAdvisorResize(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  advisorResize = {
    startX: event.clientX,
    startWidth: advisorWidth.value,
    isRtl: document.documentElement.dir === "rtl",
  };
  window.addEventListener("pointermove", onAdvisorResizeMove);
  window.addEventListener("pointerup", endAdvisorResize);
  window.addEventListener("pointercancel", endAdvisorResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function onAdvisorResizeMove(event: PointerEvent) {
  if (!advisorResize) return;
  const dx = event.clientX - advisorResize.startX;
  const delta = advisorResize.isRtl ? dx : -dx;
  advisorWidth.value = clampWidth(
    advisorResize.startWidth + delta,
    ADVISOR_MIN_WIDTH,
    ADVISOR_MAX_WIDTH
  );
}

function endAdvisorResize() {
  if (!advisorResize) return;
  advisorResize = null;
  window.removeEventListener("pointermove", onAdvisorResizeMove);
  window.removeEventListener("pointerup", endAdvisorResize);
  window.removeEventListener("pointercancel", endAdvisorResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
  persistWidth(ADVISOR_WIDTH_KEY, advisorWidth.value);
}

function resetAdvisorWidth() {
  advisorWidth.value = ADVISOR_DEFAULT_WIDTH;
  persistWidth(ADVISOR_WIDTH_KEY, advisorWidth.value);
}

function onAdvisorResizerKeydown(event: KeyboardEvent) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const rtl = document.documentElement.dir === "rtl";
  const grow = event.key === "ArrowLeft" ? !rtl : rtl;
  advisorWidth.value = clampWidth(
    advisorWidth.value + (grow ? 16 : -16),
    ADVISOR_MIN_WIDTH,
    ADVISOR_MAX_WIDTH
  );
  persistWidth(ADVISOR_WIDTH_KEY, advisorWidth.value);
  event.preventDefault();
}

function onWorkspaceKeydown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA")) {
    return;
  }
  const anyOpen = !paletteCollapsed.value || !advisorCollapsed.value;
  paletteCollapsed.value = anyOpen;
  advisorCollapsed.value = anyOpen;
}

const scenarios: CompletionScenarioId[] = [
  "natural_flow",
  "gas_lift",
  "sand_control",
  "free_workbench",
];

const out = computed(() => completion.output.value);
const phase = computed(() => completion.phase.value);
const state = computed(() => completion.store.state);
const unitSystem = computed(() => s3d.unitSystem);

function pressure(bar: number | undefined): string {
  return fmtPressure(bar ?? 0, unitSystem.value, 0);
}

function onDragStart(entry: CompletionPaletteEntry) {
  draggingEntry.value = entry;
}

function onDragEnd() {
  draggingEntry.value = null;
}

async function addEntry(entry: CompletionPaletteEntry) {
  const ok = await completion.addItemToSlot(entry.primarySlot, entry);
  if (ok) markWorkspaceDirty();
}

async function dropEntry(slot: CompletionSlotType, entry: CompletionPaletteEntry) {
  draggingEntry.value = null;
  const ok = await completion.addItemToSlot(slot, entry);
  if (ok) markWorkspaceDirty();
}

async function onRemoveItem(slot: CompletionSlotType) {
  const ok = await completion.removeItemFromSlot(slot);
  if (ok) markWorkspaceDirty();
}

async function onRemoveItemById(id: string) {
  const ok = await completion.removeItemById(id);
  if (ok) markWorkspaceDirty();
}

async function onUpdateItem(slot: CompletionSlotType, patch: { depth_m?: number; variant?: string | null; od_mm?: number }) {
  const ok = await completion.updateItemDepthOrVariant(slot, patch);
  if (ok) markWorkspaceDirty();
}

async function onUpdateItemById(id: string, patch: { depth_m?: number }) {
  const ok = await completion.updateItemById(id, patch);
  if (ok) markWorkspaceDirty();
}

async function onSetTubingSize(size: string) {
  const ok = await completion.setTubingSize(size);
  if (ok) markWorkspaceDirty();
}

async function onValidate() {
  await completion.validateString();
  markWorkspaceDirty();
}

async function onTrigger(event: CompletionEvent) {
  const ok = await completion.triggerEvent(event);
  if (ok) markWorkspaceDirty();
}

async function onSetChoke(v: number) {
  await completion.setChokePct(v);
  markWorkspaceDirty();
}

async function onSetGasLift(v: number) {
  await completion.setGasLiftRate(v);
  markWorkspaceDirty();
}

async function onResetCompletion() {
  await completion.resetCompletion();
  markWorkspaceDirty();
}

let completionDockStartH = 150;
function onCompletionDockDragStart() {
  completionDockStartH = effectiveCompletionBottomHeight.value;
}
function onCompletionDockDragDelta(dy: number) {
  const next = completionDockStartH - dy;
  if (next < DOCK_COLLAPSE_SNAP_PX) {
    setCompletionBottomCollapsed(true);
    return;
  }
  if (layout.completionBottomCollapsed) setCompletionBottomCollapsed(false);
  setCompletionBottomHeight(next);
}
function onCompletionDockKeyNudge(dy: number) {
  setCompletionBottomHeight(effectiveCompletionBottomHeight.value - dy);
}
const completionLayoutItems = computed<LayoutToggleItem[]>(() => [
  { id: "kpi", label: t("layout.kpiStrip"), visible: !layout.completionKpiCollapsed },
  { id: "palette", label: t("layout.equipmentPalette"), visible: !paletteCollapsed.value },
  { id: "advisor", label: t("layout.advisorPanel"), visible: !advisorCollapsed.value },
  { id: "dock", label: t("layout.bottomDock"), visible: !layout.completionBottomCollapsed },
]);
function onToggleCompletionLayoutItem(id: string) {
  if (id === "kpi") toggleCompletionKpi();
  else if (id === "palette") paletteCollapsed.value = !paletteCollapsed.value;
  else if (id === "advisor") advisorCollapsed.value = !advisorCollapsed.value;
  else if (id === "dock") toggleCompletionBottom();
}
function onResetCompletionLayout() {
  resetAllWorkspaceLayouts();
  paletteCollapsed.value = false;
  advisorCollapsed.value = false;
  resetPaletteWidth();
  resetAdvisorWidth();
}

async function switchScenario(id: CompletionScenarioId) {
  if (id === completion.scenario.value) return;
  await completion.initScenario(id);
  markWorkspaceDirty();
}

onMounted(async () => {
  completion.onMount();
  window.addEventListener("keydown", onWorkspaceKeydown);
  // If opened from a .wdr with a completion payload, the store was already hydrated.
  if (!completion.store.initialized) {
    await completion.initScenario(completion.store.selectedScenario);
  } else {
    // Ensure live output/validation is in sync after hydration.
    await completion.validateString();
  }
});

onUnmounted(() => {
  window.removeEventListener("keydown", onWorkspaceKeydown);
  endPaletteResize();
  endAdvisorResize();
  completion.dispose();
});
</script>

<template>
  <div class="wc-shell">
    <!-- Top Bar: Scenario Switcher, Tubing Size, 2D | 3D, Validate & Reset -->
    <header class="wc-topbar">
      <div class="wc-top-left">
        <div class="wc-title">
          <Layers :size="15" />
          <strong>{{ t("modules.well-completion.title") }}</strong>
          <span class="badge badge-cyan">{{ t("app.betaBadge") }}</span>
        </div>
      </div>

      <div class="scenario-switch" role="group" :aria-label="t('completion.scenarioLabel')">
        <button
          v-for="id in scenarios"
          :key="id"
          type="button"
          class="scenario-btn"
          :class="{ active: completion.scenario.value === id }"
          :aria-pressed="completion.scenario.value === id"
          @click="switchScenario(id)"
        >
          {{ t(`completion.scenarios.${id}`) }}
        </button>
      </div>

      <div class="wc-top-right">
        <WorkspaceLayoutMenu
          :items="completionLayoutItems"
          @toggle="onToggleCompletionLayoutItem"
          @reset="onResetCompletionLayout"
        />
        <div class="view-toggle" role="group" :aria-label="t('completion.viewLabel')">
          <button
            type="button"
            class="view-btn"
            :class="{ active: completion.store.viewportMode === '2d' }"
            :aria-pressed="completion.store.viewportMode === '2d'"
            @click="completion.setViewportMode('2d')"
          >
            <Layers :size="13" />
            <span>{{ t("completion.view2d") }}</span>
          </button>
          <button
            type="button"
            class="view-btn"
            :class="{ active: completion.store.viewportMode === '3d' }"
            :aria-pressed="completion.store.viewportMode === '3d'"
            @click="completion.setViewportMode('3d')"
          >
            <Box :size="13" />
            <span>{{ t("completion.view3d.label") }}</span>
          </button>
        </div>

        <button
          type="button"
          class="top-action validate"
          :title="t('completion.control.validate')"
          @click="completion.validateString()"
        >
          <ShieldCheck :size="13" />
          <span>{{ t("completion.validate") }}</span>
          <CheckCircle2 v-if="completion.validationErrors.value.length === 0 && state?.string_items.length" :size="12" class="ok-ico" />
        </button>
        <button
          type="button"
          class="top-action"
          :title="t('completion.reset')"
          @click="onResetCompletion"
        >
          <RotateCcw :size="13" />
          <span>{{ t("completion.reset") }}</span>
        </button>
      </div>
    </header>

    <!-- Live KPI Strip -->
    <section v-if="!layout.completionKpiCollapsed" class="wc-kpi-strip" aria-label="Completion telemetry">
      <div class="kpi-cell">
        <span class="kpi-lbl">{{ t("completion.kpi.qo") }}</span>
        <span class="kpi-val mono">{{ (out?.oil_rate_m3_d ?? 0).toFixed(1) }} <small>m³/d</small></span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-lbl">{{ t("completion.kpi.whp") }}</span>
        <span class="kpi-val mono">{{ pressure(out?.whp_bar) }}</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-lbl">{{ t("completion.kpi.bhp") }}</span>
        <span class="kpi-val mono">{{ pressure(out?.bhp_bar) }}</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-lbl">{{ t("completion.kpi.drawdown") }}</span>
        <span class="kpi-val mono">{{ (out?.drawdown_bar ?? 0).toFixed(1) }} <small>bar</small></span>
      </div>
      <div class="kpi-cell" :class="{ alert: (out?.annulus_pressure_bar ?? 0) > 0 }">
        <span class="kpi-lbl">{{ t("completion.kpi.annulusP") }}</span>
        <span class="kpi-val mono">{{ pressure(out?.annulus_pressure_bar) }}</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-lbl">{{ t("completion.kpi.gasLiftRate") }}</span>
        <span class="kpi-val mono">{{ (out?.gas_lift_rate_m3_d ?? 0).toFixed(0) }} <small>m³/d</small></span>
      </div>
      <div class="kpi-cell phase-cell">
        <span class="kpi-lbl">{{ t("completion.kpi.phase") }}</span>
        <span class="phase-badge" :class="phase">{{ t(`completion.phase.${phase}`) }}</span>
      </div>
    </section>

    <!-- Well Card: reservoir & casing constraints -->
    <section v-if="completion.wellProfile.value" class="wc-well-card">
      <span class="well-card-tag mono ltr-inline">
        {{ completion.store.importedFromDrilling ? t("completion.importedProfile") : t("completion.defaultProfile") }}
      </span>
      <span class="wc-chip mono ltr-inline">
        {{ t("completion.wellCard.tvd") }}: {{ completion.wellProfile.value.target_depth_m.toFixed(0) }} m
      </span>
      <span class="wc-chip mono ltr-inline">
        {{ t("completion.wellCard.pr") }}: {{ pressure(completion.wellProfile.value.reservoir_pressure_bar) }}
      </span>
      <span class="wc-chip mono ltr-inline">
        {{ t("completion.wellCard.pi") }}: {{ completion.wellProfile.value.productivity_index_m3_d_bar.toFixed(1) }} m³/d/bar
      </span>
      <span class="wc-chip mono ltr-inline">
        {{ t("completion.schematic.casingId") }}: {{ completion.wellProfile.value.casing_id_mm.toFixed(1) }} mm
      </span>
      <span v-if="completion.wellProfile.value.formation_sand_risk" class="wc-chip warn">
        {{ t("completion.schematic.sandRisk") }}
      </span>
      <span v-if="completion.wellProfile.value.requires_gas_lift" class="wc-chip cyan">
        {{ t("completion.schematic.gasLiftRequired") }}
      </span>
      <span v-if="completion.wellProfile.value.open_hole" class="wc-chip cyan">
        {{ t("completion.wellCard.openHole") }}
      </span>
    </section>

    <!-- 3-Column Resizable Desktop Workbench -->
    <div class="wc-workspace">
      <CompletionEquipmentPalette
        :collapsed="paletteCollapsed"
        :style="{
          width: paletteCollapsed ? '34px' : `${paletteWidth}px`,
          flexShrink: 0,
        }"
        :string-items="state?.string_items ?? []"
        :selected-tubing-size="completion.selectedTubingSize.value"
        :is-designing="completion.isDesigning.value"
        :max-depth="completion.wellProfile.value?.target_depth_m ?? 3500"
        @toggle-collapse="paletteCollapsed = !paletteCollapsed"
        @add="addEntry"
        @drag-start="onDragStart"
        @drag-end="onDragEnd"
        @set-tubing-size="onSetTubingSize"
        @remove-by-id="onRemoveItemById"
        @update-by-id="onUpdateItemById"
      />

      <div
        v-if="!paletteCollapsed"
        class="side-resizer resizer-start"
        role="separator"
        aria-orientation="vertical"
        tabindex="0"
        :aria-label="t('completion.resizePalette')"
        :title="t('completion.resizePalette')"
        @pointerdown="startPaletteResize"
        @dblclick="resetPaletteWidth"
        @keydown="onPaletteResizerKeydown"
      />

      <div class="wc-center">
        <CompletionWellbore2D
          v-if="completion.store.viewportMode === '2d'"
          :state="state"
          :output="out"
          :dragging-entry="draggingEntry"
          :unit-system="unitSystem"
          @drop-item="dropEntry"
          @remove="onRemoveItem"
          @remove-by-id="onRemoveItemById"
          @update="onUpdateItem"
          @update-by-id="onUpdateItemById"
        />
        <CompletionWellbore3D
          v-else
          :state="state"
          :theme="s3d.theme"
        />

        <DockSplitter
          v-if="!layout.completionBottomCollapsed"
          orientation="horizontal"
          :label="t('layout.resizeBottomDock')"
          :title="t('layout.dragSplitterHint')"
          @drag-start="onCompletionDockDragStart"
          @drag-delta="onCompletionDockDragDelta"
          @reset="setCompletionBottomHeight(null)"
          @key-nudge="onCompletionDockKeyNudge"
        />
        <CompletionControlDock
          v-if="!layout.completionBottomCollapsed"
          :state="state"
          :output="out"
          :validation-errors="completion.validationErrors.value"
          :action-error="completion.actionError.value"
          :has-spm="completion.hasSpm.value"
          :has-sand-screen="completion.hasSandScreen.value"
          :density="completionDockDensity"
          :height-px="effectiveCompletionBottomHeight"
          @validate="onValidate"
          @trigger="(e) => onTrigger(e as CompletionEvent)"
          @set-choke="onSetChoke"
          @set-gas-lift="onSetGasLift"
        />
        <ToolWindowEdge
          v-else
          :label="t('layout.bottomDock')"
          :restore-hint="t('layout.restoreDockHint')"
          :summary="t(`completion.phase.${phase}`)"
          @restore="setCompletionBottomCollapsed(false)"
        />
      </div>

      <div
        v-if="!advisorCollapsed"
        class="side-resizer resizer-end"
        role="separator"
        aria-orientation="vertical"
        tabindex="0"
        :aria-label="t('completion.resizeAdvisor')"
        :title="t('completion.resizeAdvisor')"
        @pointerdown="startAdvisorResize"
        @dblclick="resetAdvisorWidth"
        @keydown="onAdvisorResizerKeydown"
      />

      <CompletionAdvisorPanel
        :collapsed="advisorCollapsed"
        :style="{
          width: advisorCollapsed ? '34px' : `${advisorWidth}px`,
          flexShrink: 0,
        }"
        :state="state"
        :validation-errors="completion.validationErrors.value"
        :is-guided-scenario="completion.isGuidedScenario.value"
        @toggle-collapse="advisorCollapsed = !advisorCollapsed"
      />
    </div>
  </div>
</template>

<style scoped>
.wc-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  background: var(--bg-primary);
  color: var(--text-primary);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

.wc-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 7px 12px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.wc-top-left,
.wc-top-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.back-btn,
.top-action,
.view-btn,
.scenario-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  padding: 5px 9px;
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.back-btn:hover,
.top-action:hover,
.scenario-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.wc-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--accent-gold);
  font-size: 0.84rem;
}

.wc-title strong {
  color: var(--text-primary);
  font-weight: 700;
}

.scenario-switch {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px;
  padding: 2px;
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
}

.scenario-switch .scenario-btn {
  border-color: transparent;
  background: transparent;
  padding: 4px 8px;
  font-size: 0.69rem;
}

.scenario-switch .scenario-btn.active {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.14);
}

.view-toggle {
  display: inline-flex;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.view-btn {
  border: none;
  border-radius: 0;
}

.view-btn + .view-btn {
  border-inline-start: 1px solid var(--border-subtle);
}

.view-btn.active {
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.16);
}

.top-tubing-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  padding: 2px 6px;
}

.top-tubing-lbl {
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--text-muted);
}

.top-tubing-select {
  background: transparent;
  border: none;
  color: var(--accent-gold);
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 2px;
}

.top-action.validate {
  color: var(--status-safe);
  border-color: rgba(34, 197, 94, 0.4);
}

.ws-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.hidden-file-input {
  display: none;
}

.top-action.is-dirty {
  border-color: rgba(245, 158, 11, 0.55);
  color: var(--accent-gold);
}

.dirty-dot {
  color: var(--accent-gold);
  font-size: 0.9rem;
  line-height: 1;
}

.ok-ico {
  color: var(--status-safe);
}

.wc-kpi-strip {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.kpi-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 10px;
  border-inline-end: 1px solid var(--border-subtle);
  min-width: 0;
}

.kpi-cell:last-child {
  border-inline-end: none;
}

.kpi-lbl {
  font-size: 0.62rem;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.kpi-val {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  direction: ltr;
  text-align: start;
  white-space: nowrap;
}

.kpi-val small {
  font-size: 0.62rem;
  color: var(--text-muted);
  font-weight: 500;
}

.kpi-cell.alert .kpi-val {
  color: var(--status-danger);
}

.phase-badge {
  align-self: flex-start;
  padding: 1px 6px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  font-size: 0.66rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.phase-badge.producing {
  color: var(--status-safe);
  border-color: var(--status-safe);
}

.phase-badge.failed {
  color: var(--status-danger);
  border-color: var(--status-danger);
}

.wc-well-card {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 12px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.66rem;
  flex-shrink: 0;
}

.well-card-tag {
  padding: 1px 6px;
  border: 1px solid var(--accent-gold);
  border-radius: var(--radius-xs);
  color: var(--accent-gold);
  font-variant-numeric: tabular-nums;
}

.wc-chip {
  padding: 1px 6px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.wc-chip.warn {
  color: var(--status-warn);
  border-color: var(--status-warn);
}

.wc-chip.cyan {
  color: var(--status-info);
  border-color: var(--status-info);
}

.wc-workspace {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: stretch;
  gap: 4px;
  padding: 8px 10px;
}

.side-resizer {
  position: relative;
  flex: 0 0 6px;
  width: 6px;
  cursor: col-resize;
  touch-action: none;
  background: transparent;
  outline: none;
}

.side-resizer::before {
  content: "";
  position: absolute;
  inset-block: 0;
  width: 1px;
  background: var(--border-subtle);
  transition: background 0.12s ease, width 0.12s ease;
}

.resizer-start::before {
  inset-inline-start: 2px;
}

.resizer-end::before {
  inset-inline-end: 2px;
}

.side-resizer:hover::before,
.side-resizer:focus-visible::before {
  width: 2px;
  background: var(--accent-gold);
}

.wc-center {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  gap: 8px;
}

.wc-3d-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  text-align: center;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--svg-plot-bg);
  color: var(--text-muted);
  padding: 20px;
}

.wc-3d-placeholder h2 {
  font-size: 0.95rem;
  color: var(--text-primary);
}

.wc-3d-placeholder p {
  font-size: 0.74rem;
  max-width: 440px;
  line-height: 1.5;
}

@media (max-width: 1360px) {
  .wc-workspace {
    gap: 4px;
    padding: 6px 8px;
  }

  .wc-kpi-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 1100px) {
  .wc-workspace {
    flex-direction: column;
    overflow-y: auto;
  }

  .side-resizer {
    display: none;
  }

  :deep(.palette-pane),
  :deep(.palette-collapsed),
  :deep(.advisor-panel),
  :deep(.advisor-collapsed) {
    width: 100% !important;
    min-height: 220px;
  }
}
</style>
