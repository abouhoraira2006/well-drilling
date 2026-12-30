<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Box, Layers, PanelLeftClose, PanelLeftOpen, X } from "lucide-vue-next";
import { useSim3dStore, type MainSubTab, type ViewportMode } from "./stores/sim3dStore";
import { useSimulatorStore } from "./stores/simulatorStore";

import { SUITE_MODULES, type SuiteModuleId } from "./modules/registry";
import { physicsBridge } from "./core/physicsBridge";
import { isTauriRuntime } from "./core/workspaceStorage";
import {
  DOCK_COLLAPSE_SNAP_PX,
  useWorkspaceLayout,
} from "./core/workspaceLayout";
import HomeHub from "./views/HomeHub.vue";
import TopStepTracker from "./components/TopStepTracker.vue";
import AppUpdater from "./components/AppUpdater.vue";
import DockSplitter from "./components/layout/DockSplitter.vue";
import ToolWindowEdge from "./components/layout/ToolWindowEdge.vue";
import WorkspaceLayoutMenu, {
  type LayoutToggleItem,
} from "./components/layout/WorkspaceLayoutMenu.vue";
import pkg from "../package.json";

// Phase 0: Lazy-load heavy views, 3D scenes & modals so HomeHub boots instantaneously
const EquipmentLibraryView = defineAsyncComponent(
  () => import("./modules/equipment-library/EquipmentLibraryView.vue")
);
const WellCompletionView = defineAsyncComponent(
  () => import("./modules/well-completion/WellCompletionView.vue")
);
const ComingSoonModule = defineAsyncComponent(
  () => import("./components/ComingSoonModule.vue")
);
const KpiStrip = defineAsyncComponent(
  () => import("./components/KpiStrip.vue")
);
const RigSite3DView = defineAsyncComponent(
  () => import("./components/RigSite3DView.vue")
);
const WellboreSchematic2D = defineAsyncComponent(
  () => import("./components/WellboreSchematic2D.vue")
);
const BopChokeView = defineAsyncComponent(
  () => import("./components/BopChokeView.vue")
);
const EquipmentInspectorView = defineAsyncComponent(
  () => import("./modules/equipment-library/components/EquipmentInspectorView.vue")
);
const EngineeringLab = defineAsyncComponent(
  () => import("./components/EngineeringLab.vue")
);
const LeftAnalyticsPanel = defineAsyncComponent(
  () => import("./components/LeftAnalyticsPanel.vue")
);
const DrillersControlBar = defineAsyncComponent(
  () => import("./components/DrillersControlBar.vue")
);
const GuidedFooter = defineAsyncComponent(
  () => import("./components/GuidedFooter.vue")
);
const EquipmentDrawer = defineAsyncComponent(
  () => import("./modules/equipment-library/components/EquipmentDrawer.vue")
);
const LotChartModal = defineAsyncComponent(
  () => import("./components/LotChartModal.vue")
);
const CampaignReportModal = defineAsyncComponent(
  () => import("./components/CampaignReportModal.vue")
);
const SettingsView = defineAsyncComponent(
  () => import("./components/SettingsView.vue")
);
const ChangelogModal = defineAsyncComponent(
  () => import("./components/ChangelogModal.vue")
);
const SaveProjectModal = defineAsyncComponent(
  () => import("./components/SaveProjectModal.vue")
);

const { t } = useI18n();
const currentVersion = pkg.version;
const {
  s3d,
  activeViewportMode,
  setViewportMode,
  init,
  openSuiteModule,
  openSeededExample,
  openProjectFromRecent,
  openProjectWithDialog,
  openProjectFromStartupPath,
  openProjectFromFile,
  saveCurrentProject,
  clearWorkspaceNotice,
  goToHub,
  toggleSidePanel,
  setSidePanelWidth,
} = useSim3dStore();

const {
  layout,
  effectiveDrillingBottomHeight,
  drillingDockDensity,
  setDrillingBottomHeight,
  setDrillingBottomCollapsed,
  toggleDrillingBottom,
  toggleDrillingKpi,
  toggleDrillingTimeline,
  toggleDrillingFooter,
  resetAllWorkspaceLayouts,
} = useWorkspaceLayout();

function switchViewportMode(mode: ViewportMode) {
  setViewportMode(mode);
  if (s3d.activeSubTab !== "rig_3d") {
    s3d.activeSubTab = "rig_3d";
  }
}

let sideDragStartW = 300;
function onSideDragStart() {
  const aside = document.querySelector(".left-panel") as HTMLElement | null;
  sideDragStartW = s3d.sidePanelWidthPx ?? aside?.getBoundingClientRect().width ?? 300;
}

function onSideDragDelta(dx: number) {
  const isRtl = document.documentElement.dir === "rtl";
  const delta = isRtl ? dx : -dx;
  const next = sideDragStartW + delta;
  if (next < 185) {
    s3d.sidePanelOpen = false;
    return;
  }
  s3d.sidePanelOpen = true;
  setSidePanelWidth(next);
}

function onSideKeyNudge(dx: number) {
  const isRtl = document.documentElement.dir === "rtl";
  const delta = isRtl ? dx : -dx;
  const cur = s3d.sidePanelWidthPx ?? 300;
  setSidePanelWidth(cur + delta);
}

let bottomDragStartH = 120;
function onBottomDragStart() {
  bottomDragStartH = effectiveDrillingBottomHeight.value;
}

function onBottomDragDelta(dy: number) {
  const next = bottomDragStartH - dy;
  if (next < DOCK_COLLAPSE_SNAP_PX) {
    setDrillingBottomCollapsed(true);
    return;
  }
  if (layout.drillingBottomCollapsed) {
    setDrillingBottomCollapsed(false);
  }
  setDrillingBottomHeight(next);
}

function onBottomKeyNudge(dy: number) {
  setDrillingBottomHeight(effectiveDrillingBottomHeight.value - dy);
}

function onResetDrillingLayout() {
  resetAllWorkspaceLayouts();
  setSidePanelWidth(null);
  s3d.sidePanelOpen = true;
}

const drillingLayoutItems = computed<LayoutToggleItem[]>(() => [
  { id: "timeline", label: t("layout.timeline"), visible: !layout.drillingTimelineCollapsed },
  { id: "kpi", label: t("layout.kpiStrip"), visible: !layout.drillingKpiCollapsed },
  { id: "side", label: t("layout.sidePanel"), visible: s3d.sidePanelOpen },
  { id: "dock", label: t("layout.bottomDock"), visible: !layout.drillingBottomCollapsed },
  { id: "footer", label: t("layout.guidedFooter"), visible: !layout.drillingFooterCollapsed },
]);

function onToggleDrillingLayoutItem(id: string) {
  if (id === "timeline") toggleDrillingTimeline();
  else if (id === "kpi") toggleDrillingKpi();
  else if (id === "side") toggleSidePanel();
  else if (id === "dock") toggleDrillingBottom();
  else if (id === "footer") toggleDrillingFooter();
}

const collapsedDockSummary = computed(() => {
  const st = s3d.lastOutput?.state ?? s3d.campaignState;
  if (!st) return "";
  return `${st.tvd_m.toFixed(0)} m · MW ${st.mud_weight_sg.toFixed(2)} · WOB ${st.wob_tons.toFixed(1)} · RPM ${st.rpm.toFixed(0)}`;
});
const { state: simState, initStore } = useSimulatorStore();

let bootWarmupPromise: Promise<void> | null = null;
function ensureBootWarmup(): Promise<void> {
  if (!bootWarmupPromise) {
    bootWarmupPromise = (async () => {
      await initStore();
      await init();
    })();
  }
  return bootWarmupPromise;
}

async function handleSelectModule(id: SuiteModuleId) {
  await ensureBootWarmup();
  await openSuiteModule(id);
}

async function handleOpenProject(projectId: string) {
  await ensureBootWarmup();
  await openProjectFromRecent(projectId);
}

async function handleOpenDialog() {
  await ensureBootWarmup();
  await openProjectWithDialog();
}

async function handleOpenExample() {
  await ensureBootWarmup();
  await openSeededExample();
}

async function handleOpenFile(file: File) {
  await ensureBootWarmup();
  await openProjectFromFile(file);
}

const currentComingSoonModule = computed(() =>
  SUITE_MODULES.find((m) => m.id === s3d.activeModuleId) ?? SUITE_MODULES[3]
);

const subTabs = computed<{ id: MainSubTab; label: string }[]>(() => {
  const base: { id: MainSubTab; label: string }[] = [
    {
      id: "rig_3d",
      label:
        activeViewportMode.value === "2d"
          ? t("subTabs.wellbore2d")
          : t("subTabs.rig3d"),
    },
  ];
  if (s3d.primaryModule === "well_control") {
    base.push({ id: "bop_choke", label: t("subTabs.bopChoke") });
  }
  base.push(
    { id: "equipment", label: t("subTabs.equipment") },
    { id: "lab", label: t("subTabs.lab") }
  );
  return base;
});

// Keep simulatorStore telemetry synced for EquipmentDrawer & EngineeringLab
watch(
  () => s3d.lastOutput,
  (out) => {
    if (!out) return;
    simState.params.tvd_m = Math.round(out.state.tvd_m);
    simState.params.mud_weight_sg = out.state.mud_weight_sg;
    simState.params.flow_rate_lpm = out.state.flow_in_lpm;
    simState.params.wob_tons = out.state.wob_tons;
    simState.params.rpm = out.state.rpm;
    if (simState.telemetry) {
      simState.telemetry.hydraulics = out.hydraulics;
      simState.telemetry.drilling = out.drilling;
      simState.telemetry.well_control = out.well_control;
    }
  }
);

function handleGlobalShortcuts(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === ",") {
    e.preventDefault();
    s3d.showSettingsPage = !s3d.showSettingsPage;
  } else if (e.key === "Escape" && s3d.saveAsModalOpen) {
    s3d.saveAsModalOpen = false;
  } else if (e.key === "Escape" && s3d.showSettingsPage) {
    s3d.showSettingsPage = false;
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    const inWorkspace =
      s3d.activeModuleId === "well-drilling" ||
      s3d.activeModuleId === "well-control" ||
      s3d.activeModuleId === "well-completion";
    if (!inWorkspace || s3d.showSettingsPage) return;
    e.preventDefault();
    if (e.shiftKey) {
      s3d.saveAsModalOpen = true;
    } else {
      void saveCurrentProject();
    }
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n" && s3d.activeModuleId === "hub" && !s3d.showSettingsPage) {
    e.preventDefault();
    void handleSelectModule("well-drilling");
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalShortcuts);

  if (isTauriRuntime()) {
    void (async () => {
      try {
        const startupPath = await physicsBridge.takeStartupWdrPath();
        if (startupPath) {
          await ensureBootWarmup();
          await openProjectFromStartupPath(startupPath);
          return;
        }
      } catch {
        // Ignore startup check failure and continue normal HomeHub warmup
      }
      const schedule =
        typeof window !== "undefined" && "requestIdleCallback" in window
          ? (cb: () => void) =>
              (window as unknown as { requestIdleCallback: (fn: () => void) => void }).requestIdleCallback(cb)
          : (cb: () => void) => setTimeout(cb, 900);
      schedule(() => {
        void ensureBootWarmup();
      });
    })();
    return;
  }

  // Defer IPC catalog/state warmup until after initial HomeHub paint
  const schedule =
    typeof window !== "undefined" && "requestIdleCallback" in window
      ? (cb: () => void) => (window as unknown as { requestIdleCallback: (fn: () => void) => void }).requestIdleCallback(cb)
      : (cb: () => void) => setTimeout(cb, 900);
  schedule(() => {
    void ensureBootWarmup();
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleGlobalShortcuts);
});
</script>

<template>
  <div class="iwcf-shell" :class="{ 'sim-fullscreen': s3d.simFullscreen }">
    <TopStepTracker v-if="!s3d.simFullscreen && !s3d.showSettingsPage && s3d.activeModuleId !== 'hub'" />

    <div
      v-if="s3d.workspaceNotice"
      class="ws-notice"
      :class="s3d.workspaceNotice.kind"
      role="status"
    >
      <span>{{ t(s3d.workspaceNotice.messageKey, s3d.workspaceNotice.params ?? {}) }}</span>
      <button class="ws-notice-close" :aria-label="t('workspace.cancel')" @click="clearWorkspaceNotice">
        <X :size="13" />
      </button>
    </div>

    <SettingsView v-if="s3d.showSettingsPage" />

    <HomeHub
      v-else-if="s3d.activeModuleId === 'hub'"
      @select-module="handleSelectModule"
      @open-project="handleOpenProject"
      @open-dialog="handleOpenDialog"
      @open-example="handleOpenExample"
      @open-file="handleOpenFile"
    />

    <EquipmentLibraryView
      v-else-if="s3d.activeModuleId === 'equipment-library'"
    />

    <WellCompletionView
      v-else-if="s3d.activeModuleId === 'well-completion'"
    />

    <ComingSoonModule
      v-else-if="
        s3d.activeModuleId !== 'well-drilling' &&
        s3d.activeModuleId !== 'well-control'
      "
      :module="currentComingSoonModule"
      @back="goToHub"
    />

    <template v-else>
      <KpiStrip v-if="!s3d.simFullscreen && !layout.drillingKpiCollapsed" />

      <div class="main-workspace">
        <!-- Center-Right: Sub-Tabs & Active Viewport -->
        <main class="center-pane">
          <nav v-if="!s3d.simFullscreen" class="subtab-bar">
            <button
              v-for="tab in subTabs"
              :key="tab.id"
              class="subtab-btn"
              :class="{ active: s3d.activeSubTab === tab.id }"
              @click="s3d.activeSubTab = tab.id"
            >
              <span>{{ tab.label }}</span>
            </button>
            <div class="subtab-right-controls">
              <WorkspaceLayoutMenu
                :items="drillingLayoutItems"
                @toggle="onToggleDrillingLayoutItem"
                @reset="onResetDrillingLayout"
              />
              <div
                class="view-mode-toggle"
                role="group"
                :aria-label="t('subTabs.viewToggleLabel')"
              >
                <button
                  type="button"
                  class="view-mode-btn"
                  :class="{ active: activeViewportMode === '2d' }"
                  :aria-pressed="activeViewportMode === '2d'"
                  :title="t('subTabs.view2dTitle')"
                  @click="switchViewportMode('2d')"
                >
                  <Layers :size="13" />
                  <span>{{ t("subTabs.view2d") }}</span>
                </button>
                <button
                  type="button"
                  class="view-mode-btn"
                  :class="{ active: activeViewportMode === '3d' }"
                  :aria-pressed="activeViewportMode === '3d'"
                  :title="t('subTabs.view3dTitle')"
                  @click="switchViewportMode('3d')"
                >
                  <Box :size="13" />
                  <span>{{ t("subTabs.view3d") }}</span>
                </button>
              </div>
              <button
                class="subtab-btn subtab-panel-toggle"
                :title="t('leftPanel.togglePanel')"
                @click="toggleSidePanel"
              >
                <PanelLeftClose v-if="s3d.sidePanelOpen" :size="14" />
                <PanelLeftOpen v-else :size="14" />
              </button>
            </div>
          </nav>

          <div class="subtab-content">
            <template v-if="s3d.activeSubTab === 'rig_3d'">
              <WellboreSchematic2D v-if="activeViewportMode === '2d'" />
              <RigSite3DView v-else />
            </template>
            <BopChokeView v-else-if="s3d.activeSubTab === 'bop_choke'" />
            <EquipmentInspectorView v-else-if="s3d.activeSubTab === 'equipment'" />
            <EngineeringLab v-else />
          </div>
        </main>

        <!-- Draggable Workspace Splitter (IDE-style, drag past edge to collapse) -->
        <DockSplitter
          v-if="!s3d.simFullscreen && s3d.sidePanelOpen"
          class="hide-compact-splitter"
          orientation="vertical"
          :label="t('layout.resizeSidePanel')"
          :title="t('layout.dragSplitterHint')"
          @drag-start="onSideDragStart"
          @drag-delta="onSideDragDelta"
          @reset="setSidePanelWidth(null)"
          @key-nudge="onSideKeyNudge"
        />

        <!-- Left Column: Live Pressure Chart, Limits & Scorecard -->
        <LeftAnalyticsPanel v-if="!s3d.simFullscreen && s3d.sidePanelOpen" />
      </div>

      <!-- Bottom Control Dock: Resizable & Drag-to-Collapse -->
      <template v-if="!s3d.simFullscreen">
        <DockSplitter
          v-if="!layout.drillingBottomCollapsed"
          orientation="horizontal"
          :label="t('layout.resizeBottomDock')"
          :title="t('layout.dragSplitterHint')"
          @drag-start="onBottomDragStart"
          @drag-delta="onBottomDragDelta"
          @reset="setDrillingBottomHeight(null)"
          @key-nudge="onBottomKeyNudge"
        />
        <DrillersControlBar
          v-if="!layout.drillingBottomCollapsed"
          :density="drillingDockDensity"
          :height-px="effectiveDrillingBottomHeight"
        />
        <ToolWindowEdge
          v-else
          :label="t('layout.bottomDock')"
          :restore-hint="t('layout.restoreDockHint')"
          :summary="collapsedDockSummary"
          @restore="setDrillingBottomCollapsed(false)"
        />
        <GuidedFooter v-if="!layout.drillingFooterCollapsed" />
      </template>
    </template>

    <!-- Native 24px Desktop Status Bar (HomeHub & Settings) -->
    <footer
      v-if="!s3d.simFullscreen && (s3d.activeModuleId === 'hub' || s3d.showSettingsPage)"
      class="desktop-statusbar"
    >
      <div class="dsb-group">
        <span class="dsb-dot"></span>
        <span>Physics Core: Ready</span>
        <span class="dsb-sep">|</span>
        <span class="ltr-inline">Hassi Messaoud (0 – 3,500 m TVD)</span>
      </div>
      <div class="dsb-group mono">
        <span>{{ s3d.unitSystem === 'us_oilfield' ? 'API' : 'Metric' }}</span>
        <span class="dsb-sep">|</span>
        <span>{{ s3d.theme === 'light' ? 'Light' : 'Dark' }}</span>
        <span class="dsb-sep">|</span>
        <span>v{{ currentVersion }}</span>
      </div>
    </footer>

    <!-- Global Modals & Drawers -->
    <EquipmentDrawer />
    <LotChartModal />
    <CampaignReportModal />
    <SaveProjectModal />
    <AppUpdater :auto-check="true" />
    <ChangelogModal :auto-show-on-update="true" />
  </div>
</template>

<style scoped>
.iwcf-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  max-width: 100vw;
  background: var(--bg-primary);
  overflow: hidden;
}

.main-workspace {
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: 8px 14px;
  display: flex;
  gap: 10px;
}

.iwcf-shell.sim-fullscreen .main-workspace {
  padding: 0;
  gap: 0;
}

@media (max-width: 1366px) {
  .main-workspace {
    padding: 6px 10px;
    gap: 8px;
  }

  .subtab-btn {
    padding: 5px 10px;
    font-size: 0.74rem;
  }
}

@media (max-width: 1150px) {
  .main-workspace {
    flex-direction: column;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .iwcf-shell:not(.sim-fullscreen) .center-pane {
    flex: 1 0 300px;
    min-height: 280px;
  }
}

.center-pane {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.subtab-bar {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  flex-shrink: 0;
  align-items: center;
}

.subtab-right-controls {
  margin-inline-start: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.view-mode-toggle {
  display: inline-flex;
  align-items: center;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.view-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.74rem;
  font-weight: 700;
  white-space: nowrap;
  transition: background 0.14s ease, color 0.14s ease;
}

.view-mode-btn + .view-mode-btn {
  border-inline-start: 1px solid var(--border-subtle);
}

.view-mode-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.view-mode-btn.active {
  background: rgba(245, 158, 11, 0.18);
  color: var(--oil-gold);
}

.subtab-panel-toggle {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
}

@media (max-width: 1150px) {
  .hide-compact-splitter {
    display: none;
  }
}

.desktop-statusbar {
  height: 24px;
  min-height: 24px;
  padding: 0 12px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.68rem;
  color: var(--text-muted);
  flex-shrink: 0;
  user-select: none;
}

.dsb-group {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.dsb-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--safe-emerald);
}

.dsb-sep {
  color: var(--border-strong);
}

.subtab-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.subtab-btn.active {
  background: rgba(245, 158, 11, 0.16);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.sub-en {
  font-size: 0.68rem;
  opacity: 0.72;
}

.subtab-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.ws-notice {
  position: fixed;
  top: 12px;
  inset-inline-start: 50%;
  transform: translateX(-50%);
  z-index: 140;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: min(560px, calc(100vw - 32px));
  padding: 7px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-elevated);
  color: var(--text-primary);
  font-size: 0.76rem;
  font-weight: 600;
}

:dir(rtl) .ws-notice {
  transform: translateX(50%);
}

.ws-notice.error {
  border-color: var(--gas-red);
  color: var(--gas-red);
}

.ws-notice.success {
  border-color: var(--safe-emerald);
  color: var(--safe-emerald);
}

.ws-notice.info {
  border-color: var(--info-cyan);
  color: var(--info-cyan);
}

.ws-notice-close {
  background: transparent;
  border: none;
  color: inherit;
  padding: 2px;
  display: grid;
  place-items: center;
  opacity: 0.8;
}

.ws-notice-close:hover {
  opacity: 1;
}
</style>
