<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { FileDown, FileText, FolderOpen, Home, Save, Settings } from "lucide-vue-next";
import PetroleumIcon from "./icons/PetroleumIcon.vue";
import { useSim3dStore, type WellControlScenario } from "../stores/sim3dStore";
import { useWorkspaceLayout } from "../core/workspaceLayout";
import { isTauriRuntime } from "../core/workspaceStorage";
import CustomSelect from "./CustomSelect.vue";

const { t, tm } = useI18n();
const { layout } = useWorkspaceLayout();
const fileInputRef = ref<HTMLInputElement | null>(null);

const {
  s3d,
  st,
  currentStepIndex,
  goToHub,
  loadWellControlScenario,
  saveCurrentProject,
  openProjectWithDialog,
  openProjectFromFile,
} = useSim3dStore();

function triggerOpenFile() {
  if (isTauriRuntime()) {
    void openProjectWithDialog();
    return;
  }
  fileInputRef.value?.click();
}

async function handleFileSelected(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  await openProjectFromFile(file);
}

const isDrillingOrWc = computed(
  () =>
    !s3d.showSettingsPage &&
    (s3d.activeModuleId === "well-drilling" || s3d.activeModuleId === "well-control")
);
const isWorkspaceModule = computed(
  () =>
    !s3d.showSettingsPage &&
    (s3d.activeModuleId === "well-drilling" ||
      s3d.activeModuleId === "well-control" ||
      s3d.activeModuleId === "well-completion")
);

const drillingSteps = computed(() => tm("steps.drilling") as string[]);
const wcSteps = computed(() => tm("steps.wc") as string[]);

const wcScenarios = computed<{ value: WellControlScenario; label: string }[]>(() => [
  { value: "guided_driller", label: t("steps.scenarios.guided_driller") },
  { value: "guided_swab", label: t("steps.scenarios.guided_swab") },
  { value: "guided_lot", label: t("steps.scenarios.guided_lot") },
  { value: "free_wc", label: t("steps.scenarios.free_wc") },
]);

const activeSteps = computed(() =>
  s3d.primaryModule === "drilling" ? drillingSteps.value : wcSteps.value
);

const progressPct = computed(() => {
  if (s3d.primaryModule === "drilling") {
    return Math.min(100, ((st.value?.tvd_m ?? 0) / 3500) * 100);
  }
  const total = s3d.killSheet?.total_circulation_strokes || 2000;
  return Math.min(100, ((s3d.totalStrokes % total) / total) * 100);
});
</script>

<template>
  <header class="top-header">
    <div class="hdr-row">
      <div class="brand">
        <button
          v-if="s3d.activeModuleId !== 'hub' || s3d.showSettingsPage"
          class="hub-back-btn"
          :title="t('app.backToHub')"
          @click="goToHub"
        >
          <Home :size="15" />
          <span>{{ t("app.backToHub") }}</span>
        </button>

        <div class="brand-icon-svg">
          <PetroleumIcon name="rig-derrick" :size="20" />
        </div>
        <div>
          <h1 class="brand-title">{{ t("app.title") }}</h1>
          <p class="brand-sub">{{ t("app.subtitle") }}</p>
        </div>

        <div
          v-if="isWorkspaceModule"
          class="project-pill"
          :class="{ dirty: s3d.isWorkspaceDirty }"
          :title="s3d.isWorkspaceDirty ? t('workspace.unsavedChanges') : t('workspace.savedState')"
        >
          <span v-if="s3d.isWorkspaceDirty" class="dirty-dot" aria-label="unsaved">•</span>
          <span class="project-name">{{ s3d.currentProjectName }}</span>
          <span class="project-ext mono">.wdr</span>
        </div>
      </div>

      <div class="mode-controls">
        <div v-if="isWorkspaceModule" class="ws-actions">
          <input
            ref="fileInputRef"
            type="file"
            accept=".wdr,.json,application/json"
            class="hidden-file-input"
            @change="handleFileSelected"
          />
          <button
            class="ws-btn"
            :class="{ 'is-dirty': s3d.isWorkspaceDirty }"
            :title="t('workspace.saveShortcut')"
            @click="saveCurrentProject()"
          >
            <Save :size="14" />
            <span>{{ t("workspace.save") }}</span>
          </button>
          <button
            class="ws-btn"
            :title="t('workspace.saveAs')"
            @click="s3d.saveAsModalOpen = true"
          >
            <FileDown :size="14" />
            <span>{{ t("workspace.saveAs") }}</span>
          </button>
          <button
            class="ws-btn"
            :title="t('workspace.openFile')"
            @click="triggerOpenFile"
          >
            <FolderOpen :size="14" />
            <span>{{ t("workspace.open") }}</span>
          </button>
        </div>
        <CustomSelect
          v-if="isDrillingOrWc && s3d.primaryModule === 'well_control'"
          :model-value="s3d.wcScenario"
          :options="wcScenarios"
          min-width="290px"
          @update:model-value="loadWellControlScenario($event as WellControlScenario)"
        />

        <label v-if="isDrillingOrWc && s3d.primaryModule === 'well_control'" class="opt-toggle">
          <input v-model="s3d.randomGeohazards" type="checkbox" />
          <span>{{ t("steps.geohazards") }}</span>
        </label>

        <label v-if="isDrillingOrWc" class="opt-toggle">
          <input v-model="s3d.realisticLagTime" type="checkbox" />
          <span>{{ t("steps.lagTime") }}</span>
        </label>

        <button
          v-if="isDrillingOrWc"
          class="settings-nav-btn"
          :class="{ active: s3d.reportModalOpen }"
          :title="t('report.btnLabel')"
          @click="s3d.reportModalOpen = true"
        >
          <FileText :size="15" />
          <span>{{ t("report.btnLabel") }}</span>
        </button>

        <button
          class="settings-nav-btn"
          :class="{ active: s3d.showSettingsPage }"
          :title="t('app.settings')"
          @click="s3d.showSettingsPage = !s3d.showSettingsPage"
        >
          <Settings :size="15" />
          <span>{{ t("app.settings") }}</span>
        </button>
      </div>
    </div>

    <!-- Horizontal 8-Step Timeline -->
    <div v-if="isDrillingOrWc && !layout.drillingTimelineCollapsed" class="timeline-row">
      <div class="steps-track">
        <div
          v-for="(lbl, idx) in activeSteps"
          :key="idx"
          class="step-node"
          :class="{
            done: idx < currentStepIndex,
            active: idx === currentStepIndex,
          }"
        >
          <span class="step-lbl">{{ lbl }}</span>
        </div>
      </div>

      <!-- Progress Bar (Depth in Drilling, STK in Well Control) -->
      <div class="stk-bar-wrap">
        <span class="mono stk-lbl">
          {{
            s3d.primaryModule === "drilling"
              ? `${(st?.tvd_m ?? 0).toFixed(0)} / 3,500 m`
              : `STK ${s3d.totalStrokes}`
          }}
        </span>
        <div class="stk-track">
          <div class="stk-fill" :style="{ width: `${progressPct}%` }"></div>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.top-header {
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

.hdr-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-icon-svg {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid var(--border-strong);
  color: #f59e0b;
  display: grid;
  place-items: center;
}

.settings-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #151f32;
  color: #e2e8f0;
  border: 1px solid #334155;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.settings-nav-btn:hover,
.settings-nav-btn.active {
  border-color: #f59e0b;
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.1);
}

.hub-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--bg-panel-elevated);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 5px 10px;
  font-size: 0.73rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;
}

.hub-back-btn:hover {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
}

.lang-switcher {
  display: inline-flex;
  align-items: center;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  padding: 2px;
  gap: 2px;
}

.lang-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 0.68rem;
  font-weight: 800;
  padding: 4px 8px;
  border-radius: 5px;
  cursor: pointer;
}

.lang-btn.active {
  background: rgba(245, 158, 11, 0.2);
  color: var(--accent-gold);
}

.brand-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--text-primary);
}

.brand-sub {
  font-size: 0.66rem;
  color: var(--text-secondary);
}

.project-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 240px;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-secondary);
  font-size: 0.72rem;
}

.project-pill.dirty {
  border-color: var(--oil-gold);
  color: var(--text-primary);
}

.dirty-dot {
  color: var(--oil-gold);
  font-weight: 900;
  font-size: 0.95rem;
  line-height: 1;
}

.project-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
}

.project-ext {
  font-size: 0.64rem;
  color: var(--text-muted);
  flex-shrink: 0;
}

.ws-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.hidden-file-input {
  display: none;
}

.ws-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 5px 8px;
  font-family: var(--font-sans);
  font-size: 0.71rem;
  font-weight: 700;
  white-space: nowrap;
}

.ws-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.ws-btn.is-dirty {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.primary-switcher {
  display: flex;
  gap: 6px;
  background: var(--bg-primary);
  padding: 4px;
  border-radius: 9px;
  border: 1px solid var(--border-subtle);
}

.mod-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.mod-tab.active {
  background: rgba(245, 158, 11, 0.18);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.mod-tab.wc.active {
  background: rgba(239, 68, 68, 0.18);
  border-color: var(--gas-red);
  color: #fecaca;
}

.mode-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.mode-select {
  background-color: var(--bg-primary);
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
  padding: 5px 10px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  outline: none;
}

.mode-select:focus {
  border-color: var(--oil-gold);
  background-color: #0f172a;
  color: #f8fafc;
}

.mode-select option {
  background-color: #0f172a;
  color: #f8fafc;
}

.opt-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  color: var(--text-secondary);
  cursor: pointer;
}

.timeline-row {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.steps-track {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 5px;
}

.step-node {
  min-width: 0;
  background: var(--bg-primary);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 6px;
  padding: 4px 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.68rem;
  color: #cbd5e1;
}

.stk-bar-wrap {
  width: clamp(120px, 13vw, 170px);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

@media (max-width: 1366px) {
  .timeline-row {
    gap: 8px;
  }

  .step-node {
    font-size: 0.62rem;
    padding: 3px 4px;
  }
}

@media (max-width: 1100px) {
  .timeline-row {
    flex-wrap: wrap;
  }

  .steps-track {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .stk-bar-wrap {
    width: 100%;
  }
}

.step-node.done {
  border-color: rgba(16, 185, 129, 0.45);
  color: var(--safe-emerald);
}

.step-node.active {
  background: rgba(245, 158, 11, 0.15);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}

.step-lbl {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stk-lbl {
  font-size: 0.68rem;
  color: var(--info-cyan);
  font-weight: 700;
}

.stk-track {
  height: 6px;
  background: var(--bg-primary);
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
}

.stk-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--info-cyan), var(--oil-gold));
  transition: width 0.2s;
}
</style>
