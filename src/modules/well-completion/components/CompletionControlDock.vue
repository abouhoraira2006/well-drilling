<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Gauge,
  Play,
  ShieldAlert,
  SlidersHorizontal,
  Square,
  Wrench,
} from "lucide-vue-next";
import type {
  CompletionEvent,
  CompletionState,
  CompletionStepOutput,
} from "../../../types/completion";
import type { CompletionActionError } from "../completionErrors";
import { classifyCompletionError } from "../completionErrors";
import type { DockDensity } from "../../../core/workspaceLayout";

const props = withDefaults(
  defineProps<{
    state: CompletionState | null;
    output: CompletionStepOutput | null;
    validationErrors: string[];
    actionError: CompletionActionError | null;
    hasSpm: boolean;
    hasSandScreen: boolean;
    density?: DockDensity;
    heightPx?: number | null;
  }>(),
  {
    density: "normal",
    heightPx: null,
  }
);

const dockStyle = computed(() =>
  props.heightPx ? { height: `${props.heightPx}px` } : undefined
);

const emit = defineEmits<{
  (event: "validate"): void;
  (event: "trigger", name: CompletionEvent): void;
  (event: "set-choke", pct: number): void;
  (event: "set-gas-lift", rate: number): void;
}>();

const { t } = useI18n();

interface SequenceAction {
  event: CompletionEvent | "validate";
  labelKey: string;
  enabled: boolean;
  done: boolean;
  active: boolean;
  hidden?: boolean;
}

const phase = computed(() => props.state?.phase ?? "designing");
const openHole = computed(() => Boolean(props.state?.well_profile.open_hole));
const validationErrors = computed(() =>
  props.validationErrors.map((raw) => classifyCompletionError(raw))
);

const sequence = computed<SequenceAction[]>(() => {
  const p = phase.value;
  const clean = props.validationErrors.length === 0;
  const failed = p === "failed";
  return [
    {
      event: "validate",
      labelKey: "completion.control.validate",
      enabled: !failed,
      done: clean && props.state !== null,
      active: !clean,
    },
    {
      event: "run_in_hole",
      labelKey: "completion.control.rih",
      enabled: p === "designing" && clean,
      done: ["running_in_hole", "packer_set", "pressure_tested", "perforated", "producing", "shut_in"].includes(p),
      active: p === "designing",
    },
    {
      event: "set_packer",
      labelKey: "completion.control.setPacker",
      enabled: p === "running_in_hole",
      done: ["packer_set", "pressure_tested", "perforated", "producing", "shut_in"].includes(p),
      active: p === "running_in_hole",
    },
    {
      event: "pressure_test",
      labelKey: "completion.control.pressureTest",
      enabled: p === "packer_set",
      done: ["pressure_tested", "perforated", "producing", "shut_in"].includes(p),
      active: p === "packer_set",
    },
    {
      event: "perforate",
      labelKey: "completion.control.perforate",
      enabled: p === "pressure_tested" && !openHole.value,
      done: ["perforated", "producing", "shut_in"].includes(p),
      active: p === "pressure_tested" && !openHole.value,
      hidden: openHole.value,
    },
    {
      event: "open_well",
      labelKey: "completion.control.openWell",
      enabled: p === "perforated" || p === "shut_in" || (p === "pressure_tested" && openHole.value),
      done: p === "producing",
      active: p === "perforated" || p === "shut_in" || (p === "pressure_tested" && openHole.value),
    },
    {
      event: "shut_in",
      labelKey: "completion.control.shutIn",
      enabled: p === "producing",
      done: p === "shut_in",
      active: p === "producing",
    },
  ];
});

const canTuneProduction = computed(() => phase.value === "producing");
const showSandRisk = computed(
  () =>
    Boolean(props.state?.well_profile.formation_sand_risk) &&
    !props.hasSandScreen &&
    (phase.value === "designing" || phase.value === "producing")
);
const showAnnulusLeak = computed(
  () =>
    phase.value === "producing" &&
    (Boolean(props.output && props.output.annulus_pressure_bar > 0) ||
      Boolean(props.output && !props.output.isolation_verified))
);
const showDeadWell = computed(
  () =>
    phase.value === "producing" &&
    Boolean(props.output && props.output.oil_rate_m3_d <= 0) &&
    Boolean(props.state?.well_profile.requires_gas_lift) &&
    !props.hasSpm
);
const failureError = computed(() =>
  props.state?.failure_reason ? classifyCompletionError(props.state.failure_reason) : null
);

function onClick(action: SequenceAction) {
  if (!action.enabled) return;
  if (action.event === "validate") emit("validate");
  else emit("trigger", action.event);
}

function onChokeInput(event: Event) {
  emit("set-choke", Number((event.target as HTMLInputElement).value));
}

function onGasLiftInput(event: Event) {
  emit("set-gas-lift", Number((event.target as HTMLInputElement).value));
}
</script>

<template>
  <section
    class="control-dock"
    :class="`density-${props.density}`"
    :style="dockStyle"
  >
    <div class="dock-head">
      <span class="dock-title"><Wrench :size="13" />{{ t("completion.control.sequenceTitle") }}</span>
      <span class="phase-pill" :class="phase">
        {{ t(`completion.phase.${phase}`) }}
      </span>
    </div>

    <div class="op-bar" role="toolbar" :aria-label="t('completion.control.sequenceTitle')">
      <button
        v-for="action in sequence.filter((a) => !a.hidden)"
        :key="action.event"
        type="button"
        class="op-btn"
        :class="{ active: action.active, done: action.done }"
        :disabled="!action.enabled"
        @click="onClick(action)"
      >
        <CheckCircle2 v-if="action.done" :size="13" />
        <CircleDashed v-else :size="13" />
        <span>{{ t(action.labelKey) }}</span>
      </button>
    </div>

    <div class="production-row">
      <div class="slider-block">
        <div class="slider-head">
          <label for="wc-choke"><Gauge :size="12" />{{ t("completion.control.chokeLabel") }}</label>
          <span class="slider-val mono">{{ (state?.choke_opening_pct ?? 50).toFixed(0) }} %</span>
        </div>
        <input
          id="wc-choke"
          type="range"
          min="0"
          max="100"
          step="1"
          :value="state?.choke_opening_pct ?? 50"
          :disabled="!canTuneProduction"
          @input="onChokeInput"
        />
      </div>

      <div class="slider-block" :class="{ locked: !hasSpm }">
        <div class="slider-head">
          <label for="wc-gaslift"><SlidersHorizontal :size="12" />{{ t("completion.control.gasLiftLabel") }}</label>
          <span class="slider-val mono">
            {{ (state?.gas_lift_rate_setpoint_m3_d ?? 0).toFixed(0) }} m³/d
          </span>
        </div>
        <input
          id="wc-gaslift"
          type="range"
          min="0"
          max="50000"
          step="500"
          :value="state?.gas_lift_rate_setpoint_m3_d ?? 0"
          :disabled="!canTuneProduction || !hasSpm"
          @input="onGasLiftInput"
        />
        <span v-if="!hasSpm" class="slider-note">{{ t("completion.control.gasLiftUnavailable") }}</span>
      </div>

      <button
        type="button"
        class="quick-action"
        :class="{ active: phase === 'producing' }"
        :disabled="phase !== 'producing' && phase !== 'shut_in'"
        @click="emit('trigger', phase === 'producing' ? 'shut_in' : 'open_well')"
      >
        <Square v-if="phase === 'producing'" :size="12" />
        <Play v-else :size="12" />
        <span>{{ t(phase === 'producing' ? 'completion.control.shutIn' : 'completion.control.openWell') }}</span>
      </button>
    </div>

    <!-- Localized engineering alerts -->
    <div v-if="validationErrors.length" class="banner error" role="alert">
      <ShieldAlert :size="14" />
      <div class="banner-body">
        <strong>{{ t("completion.control.validationErrorBanner") }} ({{ validationErrors.length }})</strong>
        <ul>
          <li v-for="(err, idx) in validationErrors" :key="idx">
            {{ t(err.key, err.params ?? {}) }}
          </li>
        </ul>
      </div>
    </div>

    <div v-if="actionError" class="banner error" role="alert">
      <ShieldAlert :size="14" />
      <span>{{ t(actionError.key, actionError.params ?? {}) }}</span>
    </div>

    <div v-if="failureError" class="banner error" role="alert">
      <ShieldAlert :size="14" />
      <span>{{ t("completion.control.failureBanner") }}: {{ t(failureError.key, failureError.params ?? {}) }}</span>
    </div>

    <div v-if="output?.sand_production_active || showSandRisk" class="banner warn" role="alert">
      <AlertTriangle :size="14" />
      <span>{{ t(output?.sand_production_active ? "completion.control.sandWarning" : "completion.control.sandRiskWarning") }}</span>
    </div>

    <div v-if="showAnnulusLeak" class="banner error" role="alert">
      <AlertTriangle :size="14" />
      <span>{{ t("completion.control.annulusLeakAlert") }}</span>
    </div>

    <div v-if="showDeadWell" class="banner warn" role="alert">
      <AlertTriangle :size="14" />
      <span>{{ t("completion.control.deadWellWarning") }}</span>
    </div>
  </section>
</template>

<style scoped>
.control-dock {
  flex-shrink: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  user-select: none;
  -webkit-user-select: none;
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
}

.control-dock.density-compact {
  padding: 5px 8px;
  gap: 5px;
}

.control-dock.density-compact .op-btn {
  padding: 3px 7px;
  font-size: 0.67rem;
}

.control-dock.density-compact .production-row {
  padding-top: 4px;
  gap: 7px;
}

.control-dock.density-compact .slider-note {
  display: none;
}

.control-dock.density-expanded {
  padding: 10px 12px;
  gap: 10px;
}

.control-dock.density-expanded .op-btn {
  padding: 6px 11px;
  font-size: 0.75rem;
}

.dock-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.dock-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--text-primary);
}

.phase-pill {
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-strong);
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--text-secondary);
  background: var(--bg-panel-elevated);
}

.phase-pill.producing {
  color: var(--status-safe);
  border-color: var(--status-safe);
}

.phase-pill.failed {
  color: var(--status-danger);
  border-color: var(--status-danger);
}

.phase-pill.pressure_tested,
.phase-pill.perforated,
.phase-pill.packer_set,
.phase-pill.running_in_hole {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
}

.op-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.op-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 600;
}

.op-btn.active:not(:disabled) {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.14);
}

.op-btn.done {
  color: var(--status-safe);
  border-color: rgba(34, 197, 94, 0.4);
}

.op-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.production-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  gap: 10px;
  align-items: end;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
}

.slider-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.slider-block.locked {
  opacity: 0.7;
}

.slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.slider-head label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.slider-val {
  font-size: 0.7rem;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  direction: ltr;
}

.slider-block input[type="range"] {
  width: 100%;
  accent-color: var(--accent-gold);
  height: 16px;
}

.slider-note {
  font-size: 0.62rem;
  color: var(--text-muted);
}

.quick-action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  background: var(--bg-control);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  color: var(--text-primary);
  font-size: 0.72rem;
  font-weight: 700;
  white-space: nowrap;
}

.quick-action.active {
  color: var(--status-danger);
  border-color: var(--status-danger);
}

.quick-action:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.banner {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 8px;
  border-radius: var(--radius-xs);
  border: 1px solid;
  font-size: 0.7rem;
  line-height: 1.4;
}

.banner.error {
  background: var(--alert-banner-bg);
  border-color: var(--status-danger);
  color: var(--alert-banner-text);
}

.banner.warn {
  background: rgba(245, 158, 11, 0.14);
  border-color: var(--status-warn);
  color: var(--text-primary);
}

.banner-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.banner ul {
  padding-inline-start: 15px;
  margin: 0;
}

@media (max-width: 1180px) {
  .production-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
