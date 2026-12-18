<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useSim3dStore, type MainSubTab } from "./stores/sim3dStore";
import { useSimulatorStore } from "./stores/simulatorStore";

import { SUITE_MODULES } from "./modules/registry";
import HomeHub from "./views/HomeHub.vue";
import EquipmentLibraryView from "./modules/equipment-library/EquipmentLibraryView.vue";
import ComingSoonModule from "./components/ComingSoonModule.vue";
import TopStepTracker from "./components/TopStepTracker.vue";
import KpiStrip from "./components/KpiStrip.vue";
import RigSite3DView from "./components/RigSite3DView.vue";
import BopChokeView from "./components/BopChokeView.vue";
import EquipmentInspectorView from "./modules/equipment-library/components/EquipmentInspectorView.vue";
import EngineeringLab from "./components/EngineeringLab.vue";
import LeftAnalyticsPanel from "./components/LeftAnalyticsPanel.vue";
import DrillersControlBar from "./components/DrillersControlBar.vue";
import GuidedFooter from "./components/GuidedFooter.vue";
import EquipmentDrawer from "./modules/equipment-library/components/EquipmentDrawer.vue";
import LotChartModal from "./components/LotChartModal.vue";
import SettingsView from "./components/SettingsView.vue";
import AppUpdater from "./components/AppUpdater.vue";
import ChangelogModal from "./components/ChangelogModal.vue";

const { t } = useI18n();
const { s3d, init, openSuiteModule, goToHub } = useSim3dStore();
const { state: simState, initStore } = useSimulatorStore();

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

onMounted(async () => {
  await initStore();
  await init();
});
</script>

<template>
  <div class="iwcf-shell" :class="{ 'sim-fullscreen': s3d.simFullscreen }">
    <TopStepTracker v-if="!s3d.simFullscreen" />

    <SettingsView v-if="s3d.showSettingsPage" />

    <HomeHub
      v-else-if="s3d.activeModuleId === 'hub'"
      @select-module="openSuiteModule"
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
          </nav>

          <div class="subtab-content">
            <RigSite3DView v-if="s3d.activeSubTab === 'rig_3d'" />
            <BopChokeView v-else-if="s3d.activeSubTab === 'bop_choke'" />
            <EquipmentInspectorView v-else-if="s3d.activeSubTab === 'equipment'" />
            <EngineeringLab v-else />
          </div>
        </main>

        <!-- Left Column: Live Pressure Chart, Limits & Scorecard -->
        <LeftAnalyticsPanel v-if="!s3d.simFullscreen" />
      </div>

      <DrillersControlBar v-if="!s3d.simFullscreen" />
      <GuidedFooter v-if="!s3d.simFullscreen" />
    </template>

    <!-- Global Modals & Drawers -->
    <EquipmentDrawer />
    <LotChartModal />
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
