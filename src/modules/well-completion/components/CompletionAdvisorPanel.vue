<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  BookOpen,
  Check,
  Circle,
  ClipboardList,
  ListOrdered,
  PanelRightClose,
  PanelRightOpen,
  Table2,
} from "lucide-vue-next";
import type { CompletionState } from "../../../types/completion";

const props = defineProps<{
  collapsed: boolean;
  state: CompletionState | null;
  validationErrors: string[];
  isGuidedScenario: boolean;
}>();

const emit = defineEmits<{ (event: "toggle-collapse"): void }>();
const { t, locale } = useI18n();

type AdvisorTab = "decision" | "procedure";
type StepStatus = "done" | "active" | "pending" | "warning";

const activeTab = ref<AdvisorTab>("procedure");
const staticChecklistVisible = ref(false);
const staticChecklist = reactive<Record<string, boolean>>({});
const isRtl = computed(() => locale.value === "ar");

const decisionRows = [
  {
    conditionKey: "completion.advisor.decisionRows.naturalFlowCond",
    equipmentKey: "completion.advisor.decisionRows.naturalFlowEquip",
    reasonKey: "completion.advisor.decisionRows.naturalFlowReason",
  },
  {
    conditionKey: "completion.advisor.decisionRows.gasLiftCond",
    equipmentKey: "completion.advisor.decisionRows.gasLiftEquip",
    reasonKey: "completion.advisor.decisionRows.gasLiftReason",
  },
  {
    conditionKey: "completion.advisor.decisionRows.sandCond",
    equipmentKey: "completion.advisor.decisionRows.sandEquip",
    reasonKey: "completion.advisor.decisionRows.sandReason",
  },
  {
    conditionKey: "completion.advisor.decisionRows.packerCond",
    equipmentKey: "completion.advisor.decisionRows.packerEquip",
    reasonKey: "completion.advisor.decisionRows.packerReason",
  },
  {
    conditionKey: "completion.advisor.decisionRows.scssvCond",
    equipmentKey: "completion.advisor.decisionRows.scssvEquip",
    reasonKey: "completion.advisor.decisionRows.scssvReason",
  },
];

const staticChecklistKeys = [
  "completion.advisor.checklist.wellCard",
  "completion.advisor.checklist.treeAndChoke",
  "completion.advisor.checklist.tubing",
  "completion.advisor.checklist.packer",
  "completion.advisor.checklist.safetyValve",
  "completion.advisor.checklist.rih",
  "completion.advisor.checklist.pressureTest",
  "completion.advisor.checklist.produce",
];

const phase = computed(() => props.state?.phase ?? "designing");
const openHole = computed(() => Boolean(props.state?.well_profile.open_hole));

type SequenceId =
  | "lower"
  | "xnNipple"
  | "packer"
  | "xNipple"
  | "ssd"
  | "spm"
  | "scssv"
  | "wellhead";

const sequenceOrder: SequenceId[] = [
  "lower",
  "xnNipple",
  "packer",
  "xNipple",
  "ssd",
  "spm",
  "scssv",
  "wellhead",
];

const sequenceSteps = computed<{ id: SequenceId; index: number; installed: boolean }[]>(() => {
  const items = props.state?.string_items ?? [];
  const has = (predicate: (item: (typeof items)[number]) => boolean) =>
    items.some(predicate);

  const installedById: Record<SequenceId, boolean> = {
    lower: has((item) =>
      ["slotted_liner", "wire_wrapped_screen", "mule_shoe"].includes(item.model_key)
    ),
    xnNipple: has(
      (item) => item.model_key === "landing_nipple" && item.variant === "XN"
    ),
    packer: has((item) => item.slot === "packer"),
    xNipple: has(
      (item) => item.model_key === "landing_nipple" && item.variant === "X"
    ),
    ssd: has((item) => item.model_key === "ssd_sleeve"),
    spm: has((item) => item.model_key === "spm_gas_lift"),
    scssv: has(
      (item) =>
        item.slot === "safety_valve" ||
        ["scssv_valve", "storm_choke_sscsv"].includes(item.model_key)
    ),
    wellhead: has((item) => item.slot === "wellhead_tree"),
  };

  return sequenceOrder.map((id, idx) => ({
    id,
    index: idx + 1,
    installed: installedById[id],
  }));
});

const guidedSteps = computed<{ id: string; status: StepStatus }[]>(() => {
  const p = phase.value;
  const hasItems = Boolean(props.state?.string_items.length);
  const valid = props.validationErrors.length === 0 && hasItems;
  const stepOrder = [
    "assemble",
    "rih",
    "packer",
    "pressureTest",
    "perforate",
    "produce",
    "monitor",
  ];
  const stepIndex: Record<string, number> = {
    designing: 0,
    running_in_hole: 1,
    packer_set: 2,
    pressure_tested: 3,
    perforated: 4,
    producing: 5,
    shut_in: 6,
    failed: 5,
  };
  const current = stepIndex[p] ?? 0;

  return stepOrder.map((id, i) => {
    if (id === "assemble") {
      return { id, status: valid ? "done" : props.validationErrors.length ? "warning" : "active" };
    }
    if (id === "perforate" && openHole.value) {
      return { id, status: p === "designing" ? "pending" : "done" };
    }
    if (i < current) return { id, status: "done" };
    if (i === current) return { id, status: p === "failed" ? "warning" : "active" };
    return { id, status: "pending" };
  });
});
</script>

<template>
  <aside v-if="collapsed" class="advisor-collapsed">
    <button
      type="button"
      class="expand-btn"
      :title="t('completion.advisor.expand')"
      :aria-label="t('completion.advisor.expand')"
      @click="emit('toggle-collapse')"
    >
      <PanelRightOpen v-if="!isRtl" :size="15" />
      <PanelLeftOpen v-else :size="15" />
    </button>
    <span class="collapsed-label">{{ t("completion.advisor.title") }}</span>
  </aside>

  <aside v-else class="advisor-panel" :aria-label="t('completion.advisor.title')">
    <div class="advisor-header">
      <div class="advisor-title">
        <BookOpen :size="14" />
        <span>{{ t("completion.advisor.title") }}</span>
      </div>
      <button
        type="button"
        class="collapse-btn"
        :title="t('completion.advisor.collapse')"
        :aria-label="t('completion.advisor.collapse')"
        @click="emit('toggle-collapse')"
      >
        <PanelRightClose v-if="!isRtl" :size="14" />
        <PanelLeftClose v-else :size="14" />
      </button>
    </div>

    <div class="advisor-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="advisor-tab"
        :class="{ active: activeTab === 'decision' }"
        :aria-selected="activeTab === 'decision'"
        @click="activeTab = 'decision'"
      >
        <Table2 :size="12" />
        <span>{{ t("completion.advisor.decisionTab") }}</span>
      </button>
      <button
        type="button"
        role="tab"
        class="advisor-tab"
        :class="{ active: activeTab === 'procedure' }"
        :aria-selected="activeTab === 'procedure'"
        @click="activeTab = 'procedure'"
      >
        <ClipboardList :size="12" />
        <span>{{ t("completion.advisor.guideTab") }}</span>
      </button>
    </div>

    <div class="advisor-scroll">
      <template v-if="activeTab === 'decision'">
        <p class="advisor-intro">{{ t("completion.advisor.decisionIntro") }}</p>
        <div class="decision-table" role="table">
          <div class="dt-row dt-head" role="row">
            <span role="columnheader">{{ t("completion.advisor.decisionHeaders.condition") }}</span>
            <span role="columnheader">{{ t("completion.advisor.decisionHeaders.equipment") }}</span>
            <span role="columnheader">{{ t("completion.advisor.decisionHeaders.reason") }}</span>
          </div>
          <div v-for="(row, idx) in decisionRows" :key="idx" class="dt-row" role="row">
            <span role="cell" class="dt-cond">{{ t(row.conditionKey) }}</span>
            <span role="cell" class="dt-equip mono ltr-inline">{{ t(row.equipmentKey) }}</span>
            <span role="cell" class="dt-reason">{{ t(row.reasonKey) }}</span>
          </div>
        </div>
        <div class="advisor-footnote">{{ t("completion.advisor.decisionNote") }}</div>
      </template>

      <template v-else>
        <template v-if="isGuidedScenario">
          <div class="guide-title">{{ t("completion.advisor.guidedTitle") }}</div>
          <ol class="step-list">
            <li
              v-for="step in guidedSteps"
              :key="step.id"
              class="step-item"
              :class="step.status"
            >
              <span class="step-dot mono">{{ step.status === "done" ? "✓" : "•" }}</span>
              <div class="step-body">
                <strong>{{ t(`completion.advisor.steps.${step.id}`) }}</strong>
                <span class="step-status">{{ t(`completion.advisor.stepStatus.${step.status}`) }}</span>
              </div>
            </li>
          </ol>
        </template>

        <template v-else>
          <div class="guide-title">{{ t("completion.advisor.freeTitle") }}</div>
          <label class="reference-toggle">
            <input
              v-model="staticChecklistVisible"
              type="checkbox"
            />
            <span>{{ t("completion.advisor.freeToggle") }}</span>
          </label>
          <div class="free-note">{{ t("completion.advisor.freeNote") }}</div>
          <div v-if="staticChecklistVisible" class="checklist">
            <label v-for="key in staticChecklistKeys" :key="key" class="check-row">
              <input v-model="staticChecklist[key]" type="checkbox" />
              <span>{{ t(key) }}</span>
            </label>
          </div>
        </template>

        <section class="sequence-section" :aria-label="t('completion.advisor.sequenceTitle')">
          <div class="sequence-head">
            <ListOrdered :size="13" />
            <span>{{ t("completion.advisor.sequenceTitle") }}</span>
          </div>
          <p class="sequence-intro">{{ t("completion.advisor.sequenceIntro") }}</p>
          <ol class="sequence-list">
            <li
              v-for="step in sequenceSteps"
              :key="step.id"
              class="sequence-item"
              :class="{ installed: step.installed }"
            >
              <span class="sequence-num mono">{{ step.index }}</span>
              <div class="sequence-body">
                <div class="sequence-title-row">
                  <strong class="sequence-name">
                    {{ t(`completion.advisor.sequenceItems.${step.id}.title`) }}
                  </strong>
                  <span class="sequence-chip" :class="{ installed: step.installed }">
                    <Check v-if="step.installed" :size="10" />
                    <Circle v-else :size="10" />
                    {{
                      step.installed
                        ? t("completion.advisor.sequenceInstalled")
                        : t("completion.advisor.sequencePending")
                    }}
                  </span>
                </div>
                <p class="sequence-purpose">
                  {{ t(`completion.advisor.sequenceItems.${step.id}.purpose`) }}
                </p>
              </div>
            </li>
          </ol>
        </section>
      </template>
    </div>
  </aside>
</template>

<style scoped>
.advisor-panel,
.advisor-collapsed {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

.advisor-collapsed {
  align-items: center;
  padding: 8px 4px;
  gap: 8px;
  width: 34px;
}

.collapsed-label {
  writing-mode: vertical-rl;
  font-size: 0.68rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.expand-btn,
.collapse-btn {
  background: transparent;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  padding: 4px;
  display: grid;
  place-items: center;
}

.expand-btn:hover,
.collapse-btn:hover {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
}

.advisor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 9px;
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
}

.advisor-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
}

.advisor-tabs {
  display: flex;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.advisor-tab {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 7px 4px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 700;
}

.advisor-tab.active {
  color: var(--accent-gold);
  border-bottom-color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.08);
}

.advisor-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 9px;
}

.advisor-intro,
.guide-title,
.free-note,
.advisor-footnote {
  font-size: 0.7rem;
  line-height: 1.45;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.guide-title {
  font-weight: 700;
  color: var(--text-primary);
}

.decision-table {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.dt-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2px;
  padding: 6px 7px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.67rem;
  line-height: 1.35;
}

.dt-row:last-child {
  border-bottom: none;
}

.dt-head {
  background: var(--bg-panel-elevated);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  font-weight: 700;
  color: var(--text-muted);
  font-size: 0.63rem;
  text-transform: uppercase;
}

.dt-cond {
  color: var(--text-primary);
  font-weight: 600;
}

.dt-equip {
  color: var(--accent-gold);
  font-size: 0.64rem;
}

.dt-reason {
  color: var(--text-secondary);
}

.advisor-footnote {
  margin-top: 8px;
  color: var(--text-muted);
  font-size: 0.65rem;
}

.step-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.step-item {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 7px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  background: var(--bg-panel-elevated);
}

.step-item.active {
  border-color: var(--accent-gold);
}

.step-item.done {
  border-color: rgba(34, 197, 94, 0.35);
}

.step-item.warning {
  border-color: var(--status-danger);
}

.step-dot {
  font-size: 0.72rem;
  color: var(--text-muted);
  width: 12px;
  flex-shrink: 0;
}

.step-item.done .step-dot {
  color: var(--status-safe);
}

.step-item.active .step-dot {
  color: var(--accent-gold);
}

.step-item.warning .step-dot {
  color: var(--status-danger);
}

.step-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.7rem;
}

.step-body strong {
  color: var(--text-primary);
  font-weight: 600;
}

.step-status {
  font-size: 0.62rem;
  color: var(--text-muted);
}

.reference-toggle,
.check-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.7rem;
  color: var(--text-primary);
  cursor: pointer;
  margin-bottom: 7px;
}

.checklist {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 7px;
  border-top: 1px solid var(--border-subtle);
}

.check-row {
  margin-bottom: 0;
  color: var(--text-secondary);
}

input[type="checkbox"] {
  accent-color: var(--accent-gold);
}

.sequence-section {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--border-strong);
}

.sequence-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--accent-gold);
  margin-bottom: 4px;
  line-height: 1.35;
}

.sequence-intro {
  font-size: 0.66rem;
  line-height: 1.45;
  color: var(--text-secondary);
  margin: 0 0 8px;
}

.sequence-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.sequence-item {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 7px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  background: var(--bg-panel-elevated);
}

.sequence-item.installed {
  border-color: rgba(34, 197, 94, 0.4);
}

.sequence-num {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background: var(--bg-control);
  color: var(--text-secondary);
  font-size: 0.64rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.sequence-item.installed .sequence-num {
  border-color: var(--status-safe);
  color: var(--status-safe);
}

.sequence-body {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sequence-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
}

.sequence-name {
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.35;
  text-align: start;
}

.sequence-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  padding: 1px 5px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  font-size: 0.58rem;
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
}

.sequence-chip.installed {
  color: var(--status-safe);
  border-color: rgba(34, 197, 94, 0.45);
  background: rgba(34, 197, 94, 0.1);
}

.sequence-purpose {
  margin: 0;
  font-size: 0.63rem;
  line-height: 1.4;
  color: var(--text-secondary);
  text-align: start;
}
</style>
