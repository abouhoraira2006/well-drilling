<script setup lang="ts">
import { computed } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";
import DrillersConsole from "./DrillersConsole.vue";
import RigFloorViewport from "./RigFloorViewport.vue";
import BopAndSurfaceViewport from "./BopAndSurfaceViewport.vue";
import WellboreBitViewport from "./WellboreBitViewport.vue";

const { state } = useSimulatorStore();

const wcStatus = computed(() => state.telemetry?.well_control);

function handleMakeConnection() {
  if (state.scada.connectionStep > 0) return;
  state.scada.connectionStep = 1;
}
</script>

<template>
  <div class="sim-shell">
    <!-- Live Well Control Alert Strip (when active) -->
    <div
      v-if="wcStatus && wcStatus.status !== 'safe'"
      class="scada-alert-strip"
      :class="wcStatus.status === 'narrow_margin_warning' ? 'warn' : 'danger'"
    >
      <span>🚨 {{ wcStatus.message_ar }}</span>
      <span class="mono ltr-inline">
        Influx: {{ wcStatus.influx_rate_lpm.toFixed(1) }} L/min • Pit Gain: {{ wcStatus.pit_gain_m3_per_min.toFixed(3) }} m³/min
      </span>
    </div>

    <!-- Top 3 Viewports -->
    <div class="top-viewports">
      <!-- Viewport 1: Rig Floor Close-Up (Phase 2) -->
      <RigFloorViewport />

      <!-- Viewport 2: BOP Cutaway & Surface Mud System (Phase 3) -->
      <BopAndSurfaceViewport />

      <!-- Viewport 3: Wellbore & Downhole Bit Zoom (Phase 4) -->
      <WellboreBitViewport />
    </div>

    <!-- Viewport 4: Interactive Driller's Console & Koomey BOP Panel -->
    <DrillersConsole @make-connection="handleMakeConnection" />
  </div>
</template>

<style scoped>
.sim-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  background: var(--bg-primary);
}

.scada-alert-strip {
  padding: 7px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
}

.scada-alert-strip.warn {
  background: rgba(234, 88, 12, 0.2);
  border-bottom: 1px solid var(--safety-orange);
  color: #fed7aa;
}

.scada-alert-strip.danger {
  background: rgba(239, 68, 68, 0.24);
  border-bottom: 1px solid var(--gas-red);
  color: #fecaca;
}

.top-viewports {
  flex: 1;
  min-height: 290px;
  padding: 12px 14px;
  display: grid;
  grid-template-columns: 1fr 1fr 0.8fr;
  gap: 12px;
}

@media (max-width: 1100px) {
  .top-viewports {
    grid-template-columns: 1fr;
  }
}

.viewport-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.vp-header {
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  padding: 8px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.vp-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 18px;
  text-align: center;
  background: radial-gradient(circle at center, rgba(30, 41, 59, 0.45), transparent 70%);
}

.vp-icon {
  font-size: 2rem;
}

.vp-sub {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.vp-live-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  font-size: 0.72rem;
}

.vp-live-pills span {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  padding: 3px 8px;
  border-radius: 6px;
  color: var(--info-cyan);
}
</style>
