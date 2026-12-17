<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useSim3dStore, type MainSubTab } from "./stores/sim3dStore";
import { useSimulatorStore } from "./stores/simulatorStore";

import TopStepTracker from "./components/TopStepTracker.vue";
import KpiStrip from "./components/KpiStrip.vue";
import RigSite3DView from "./components/RigSite3DView.vue";
import BopChokeView from "./components/BopChokeView.vue";
import EquipmentInspectorView from "./components/EquipmentInspectorView.vue";
import EngineeringLab from "./components/EngineeringLab.vue";
import LeftAnalyticsPanel from "./components/LeftAnalyticsPanel.vue";
import DrillersControlBar from "./components/DrillersControlBar.vue";
import GuidedFooter from "./components/GuidedFooter.vue";
import EquipmentDrawer from "./components/EquipmentDrawer.vue";
import LotChartModal from "./components/LotChartModal.vue";
import SettingsView from "./components/SettingsView.vue";

const { s3d, init } = useSim3dStore();
const { state: simState, initStore } = useSimulatorStore();

const subTabs = computed<{ id: MainSubTab; labelAr: string; labelEn: string }[]>(() => {
  const base: { id: MainSubTab; labelAr: string; labelEn: string }[] = [
    { id: "rig_3d", labelAr: "موقع الحفر 3D", labelEn: "Rig Site 3D" },
  ];
  if (s3d.primaryModule === "well_control") {
    base.push({ id: "bop_choke", labelAr: "BOP والخانق", labelEn: "BOP & Remote Choke" });
  }
  base.push(
    { id: "equipment", labelAr: "فحص المعدات", labelEn: "Equipment Inspector" },
    { id: "lab", labelAr: "المختبر والمنحنيات", labelEn: "Engineering Lab" }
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
  <div class="iwcf-shell">
    <TopStepTracker />

    <SettingsView v-if="s3d.showSettingsPage" />

    <template v-else>
      <KpiStrip />

      <div class="main-workspace">
        <!-- Center-Right: Sub-Tabs & Active Viewport -->
        <main class="center-pane">
          <nav class="subtab-bar">
            <button
              v-for="tab in subTabs"
              :key="tab.id"
              class="subtab-btn"
              :class="{ active: s3d.activeSubTab === tab.id }"
              @click="s3d.activeSubTab = tab.id"
            >
              <span>{{ tab.labelAr }}</span>
              <span class="ltr-inline sub-en">{{ tab.labelEn }}</span>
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
        <LeftAnalyticsPanel />
      </div>

      <DrillersControlBar />
      <GuidedFooter />
    </template>

    <!-- Global Modals & Drawers -->
    <EquipmentDrawer />
    <LotChartModal />
  </div>
</template>

<style scoped>
.iwcf-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: var(--bg-primary);
  overflow: hidden;
}

.main-workspace {
  flex: 1;
  min-height: 0;
  padding: 8px 14px;
  display: flex;
  gap: 10px;
}

@media (max-width: 1150px) {
  .main-workspace {
    flex-direction: column;
    overflow-y: auto;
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
