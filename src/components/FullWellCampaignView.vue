<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from "vue";
import { useCampaignStore } from "../stores/campaignStore";
import { useSimulatorStore } from "../stores/simulatorStore";
import EngineerDataPanel from "./EngineerDataPanel.vue";
import CampaignControls from "./CampaignControls.vue";
import ConnectedRigLoop from "./ConnectedRigLoop.vue";
import LotChartModal from "./LotChartModal.vue";

const { cState, isBlowout, initCampaign, stopCampaign, restoreCheckpoint } =
  useCampaignStore();
const { state: simState } = useSimulatorStore();

const st = computed(() => cState.campaignState);
const isTripping = computed(
  () =>
    st.value?.op_state === "tripping_out" ||
    st.value?.op_state === "tripping_in"
);

// Sync global TopBar with active Campaign telemetry
watch(
  () => cState.lastOutput,
  (out) => {
    if (!out || simState.activeTab !== "campaign") return;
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
const progressPct = computed(() =>
  st.value ? Math.min(100, (st.value.tvd_m / 3500) * 100) : 0
);

onMounted(() => {
  initCampaign();
});

onBeforeUnmount(() => {
  stopCampaign();
});
</script>

<template>
  <div class="campaign-view">
    <div v-if="cState.error" class="err-strip">⚠️ {{ cState.error }}</div>

    <!-- Guided 1-Line Arabic Hint Banner for Organic Failures -->
    <div v-if="st?.guided_hint_ar" class="guided-hint-banner">
      <span>🚨 {{ st.guided_hint_ar }}</span>
      <span class="ltr-inline hint-en">{{ st.guided_hint_en }}</span>
    </div>

    <!-- Top Main Workspace: Center-Left Loop + Right Engineer Data Panel -->
    <div class="campaign-main">
      <!-- Center-Left: Connected End-to-End Hydraulic Loop (Phase 3) -->
      <section class="loop-stage">
        <header class="stage-hdr">
          <span>🎯 حملة الحفر المتكاملة (0 – 3,500 م) | Full-Well Campaign Loop</span>
          <span v-if="st" class="mono progress-lbl">
            {{ st.tvd_m.toFixed(1) }} / 3,500 m ({{ progressPct.toFixed(1) }}%)
          </span>
        </header>

        <div class="progress-bar-track">
          <div class="progress-bar-fill" :style="{ width: `${progressPct}%` }"></div>
        </div>

        <!-- Tripping Swab / Surge Live Banner -->
        <div v-if="isTripping && st" class="trip-banner">
          <span>
            {{ st.op_state === "tripping_out" ? "▲ سحب الأنابيب (POOH — Swab)" : "▼ إنزال الأنابيب (RIH — Surge)" }}
            • عمق الرأس: <strong class="mono">{{ st.bit_depth_m.toFixed(0) }} m</strong>
          </span>
          <span class="mono" :class="{ 'swab-warn': Math.abs(st.swab_surge_bar) > 10 }">
            Swab/Surge ΔP: {{ st.swab_surge_bar >= 0 ? "+" : "" }}{{ st.swab_surge_bar.toFixed(1) }} bar • BHP: {{ st.bhp_bar.toFixed(1) }} bar
          </span>
        </div>

        <ConnectedRigLoop />
      </section>

      <!-- Right Column: Drilling Engineer Data Panel -->
      <EngineerDataPanel />
    </div>

    <!-- Bottom Bar: Campaign Command & Test Controls -->
    <CampaignControls />

    <!-- Interactive LOT Pressure vs Volume Modal -->
    <LotChartModal />

    <!-- Post-Incident Blowout Root Cause Modal -->
    <Teleport to="body">
      <div v-if="isBlowout && st" class="blowout-backdrop">
        <div class="blowout-modal" role="alertdialog" aria-modal="true">
          <div class="bo-hdr">
            <h2>🚨 تقرير حادث انفجار البئر | Post-Incident Blowout Report</h2>
          </div>
          <div class="bo-body">
            <p class="bo-ar">{{ st.blowout_reason_ar }}</p>
            <p class="bo-en ltr-inline">{{ st.blowout_reason_en }}</p>

            <div class="bo-metrics">
              <div><span>العمق (TVD)</span><strong class="mono">{{ st.tvd_m.toFixed(0) }} m</strong></div>
              <div><span>SICP / MAASP</span><strong class="mono">{{ st.sicp_bar.toFixed(1) }} / {{ st.maasp_bar.toFixed(1) }} bar</strong></div>
              <div><span>Pit Gain</span><strong class="mono">{{ st.pit_gain_m3.toFixed(2) }} m³</strong></div>
              <div><span>Gas Units</span><strong class="mono">{{ st.gas_units_ppm.toFixed(0) }} ppm</strong></div>
            </div>

            <button class="restore-btn" @click="restoreCheckpoint">
              ↺ استرجاع آخر نقطة أمان (Restore Last Safe Checkpoint)
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.campaign-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--bg-primary);
}

.err-strip {
  padding: 6px 14px;
  background: rgba(239, 68, 68, 0.2);
  color: #fecaca;
  font-size: 0.8rem;
}

.guided-hint-banner {
  padding: 8px 16px;
  background: rgba(239, 68, 68, 0.22);
  border-bottom: 1px solid var(--gas-red);
  color: #fecaca;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 0.82rem;
  font-weight: 700;
  flex-wrap: wrap;
}

.hint-en {
  font-size: 0.72rem;
  color: #fca5a5;
  font-weight: 500;
}

.campaign-main {
  flex: 1;
  min-height: 0;
  padding: 12px 14px;
  display: grid;
  grid-template-columns: 1fr 410px;
  gap: 12px;
}

@media (max-width: 1150px) {
  .campaign-main {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}

.loop-stage {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.stage-hdr {
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  padding: 8px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.progress-lbl {
  font-size: 0.78rem;
  color: var(--info-cyan);
}

.progress-bar-track {
  height: 5px;
  background: var(--bg-primary);
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--oil-gold), var(--safe-emerald));
  transition: width 0.25s ease;
}

.trip-banner {
  background: rgba(245, 158, 11, 0.12);
  border-bottom: 1px solid rgba(245, 158, 11, 0.35);
  padding: 6px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  color: var(--oil-gold);
}

.swab-warn {
  color: var(--gas-red);
  font-weight: 700;
}

.blowout-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(69, 10, 10, 0.72);
  backdrop-filter: blur(4px);
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 20px;
}

.blowout-modal {
  width: min(520px, 95vw);
  background: var(--bg-secondary);
  border: 2px solid var(--gas-red);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
}

.bo-hdr {
  background: rgba(220, 38, 38, 0.25);
  border-bottom: 1px solid var(--gas-red);
  padding: 14px 18px;
}

.bo-hdr h2 {
  font-size: 1rem;
  color: #fecaca;
}

.bo-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bo-ar {
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--text-primary);
}

.bo-en {
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.bo-metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.bo-metrics div {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  padding: 8px 10px;
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
}

.bo-metrics span {
  color: var(--text-muted);
}

.bo-metrics strong {
  color: #fca5a5;
}

.restore-btn {
  background: var(--oil-gold);
  color: #0b1120;
  border: none;
  border-radius: 8px;
  padding: 10px 16px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.88rem;
  cursor: pointer;
}

.loop-placeholder {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 28px;
  text-align: center;
}

.lp-icon {
  font-size: 2.5rem;
}

.loop-placeholder h3 {
  font-size: 1rem;
  color: var(--text-primary);
}

.loop-placeholder p {
  max-width: 480px;
  font-size: 0.84rem;
  color: var(--text-secondary);
  line-height: 1.6;
}
</style>
