<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import { PanelLeftClose, PanelLeftOpen } from "lucide-vue-next";
import { useSim3dStore, type MainSubTab } from "./stores/sim3dStore";
import { useSimulatorStore } from "./stores/simulatorStore";

import { SUITE_MODULES, type SuiteModuleId } from "./modules/registry";
import HomeHub from "./views/HomeHub.vue";
import TopStepTracker from "./components/TopStepTracker.vue";
import AppUpdater from "./components/AppUpdater.vue";
import pkg from "../package.json";

// Phase 0: Lazy-load heavy views, 3D scenes & modals so HomeHub boots instantaneously
const EquipmentLibraryView = defineAsyncComponent(
  () => import("./modules/equipment-library/EquipmentLibraryView.vue")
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

const { t } = useI18n();
const currentVersion = pkg.version;
const { s3d, init, openSuiteModule, goToHub, toggleSidePanel, setSidePanelWidth } = useSim3dStore();

function startPanelResize(e: PointerEvent) {
  e.preventDefault();
  const startX = e.clientX;
  const aside = document.querySelector(".left-panel") as HTMLElement | null;
  const startW = s3d.sidePanelWidthPx ?? aside?.getBoundingClientRect().width ?? 300;
  const isRtl = document.documentElement.dir === "rtl";

  const onMove = (ev: PointerEvent) => {
    const dx = ev.clientX - startX;
    const delta = isRtl ? dx : -dx;
    setSidePanelWidth(startW + delta);
  };
  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}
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

const currentComingSoonModule = computed(() =>
  SUITE_MODULES.find((m) => m.id === s3d.activeModuleId) ?? SUITE_MODULES[3]
);

const subTabs = computed<{ id: MainSubTab; label: string }[]>(() => {
  const base: { id: MainSubTab; label: string }[] = [
    { id: "rig_3d", label: t("subTabs.rig3d") },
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
  } else if (e.key === "Escape" && s3d.showSettingsPage) {
    s3d.showSettingsPage = false;
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n" && s3d.activeModuleId === "hub" && !s3d.showSettingsPage) {
    e.preventDefault();
    void handleSelectModule("well-drilling");
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalShortcuts);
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

    <SettingsView v-if="s3d.showSettingsPage" />

    <HomeHub
      v-else-if="s3d.activeModuleId === 'hub'"
      @select-module="handleSelectModule"
    />

    <EquipmentLibraryView
      v-else-if="s3d.activeModuleId === 'equipment-library'"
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
      <KpiStrip v-if="!s3d.simFullscreen" />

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
            <button
              class="subtab-btn subtab-panel-toggle"
              :title="t('leftPanel.togglePanel')"
              @click="toggleSidePanel"
            >
              <PanelLeftClose v-if="s3d.sidePanelOpen" :size="14" />
              <PanelLeftOpen v-else :size="14" />
            </button>
          </nav>

          <div class="subtab-content">
            <RigSite3DView v-if="s3d.activeSubTab === 'rig_3d'" />
            <BopChokeView v-else-if="s3d.activeSubTab === 'bop_choke'" />
            <EquipmentInspectorView v-else-if="s3d.activeSubTab === 'equipment'" />
            <EngineeringLab v-else />
          </div>
        </main>

        <!-- Draggable Workspace Splitter -->
        <div
          v-if="!s3d.simFullscreen && s3d.sidePanelOpen"
          class="panel-resizer"
          @pointerdown="startPanelResize"
          @dblclick="setSidePanelWidth(null)"
        />

        <!-- Left Column: Live Pressure Chart, Limits & Scorecard -->
        <LeftAnalyticsPanel v-if="!s3d.simFullscreen && s3d.sidePanelOpen" />
      </div>

      <DrillersControlBar v-if="!s3d.simFullscreen" />
      <GuidedFooter v-if="!s3d.simFullscreen" />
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

.subtab-panel-toggle {
  margin-inline-start: auto;
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
}

.panel-resizer {
  width: 6px;
  cursor: col-resize;
  border-radius: 4px;
  background: transparent;
  transition: background 0.15s ease;
  flex-shrink: 0;
}

.panel-resizer:hover {
  background: rgba(245, 158, 11, 0.45);
}

@media (max-width: 1150px) {
  .panel-resizer {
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
</style>
