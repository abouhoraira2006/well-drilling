<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { computed } from "vue";
import { useSim3dStore } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";
import WellControl3DViewport from "./WellControl3DViewport.vue";

const { t } = useI18n();
const { s3d, st, sendEvent, refreshKillSheet } = useSim3dStore();
const { openEquipmentDrawer } = useSimulatorStore();

const bopPressureRatio = computed(() => {
  if (!st.value) return 0;
  // Compare shut-in/casing pressure against 10,000 psi (~690 bar) stack rating
  const bar = Math.max(st.value.sicp_bar ?? 0, st.value.sidpp_bar ?? 0);
  return Math.min(1.15, Math.max(0, bar / 690));
});
</script>

<template>
  <div v-if="st" class="bop-choke-view">
    <!-- Left Card: Koomey BOP Control Panel -->
    <section class="bc-card">
      <header class="bc-hdr">
        <h3>{{ t("bopChoke.title") }}</h3>
        <span class="mono acc-badge">Accumulator: 3,000 psi</span>
      </header>

      <div class="bop-btns-grid">
        <button
          class="bop-valve-btn"
          :class="st.bop_closed ? 'closed' : 'open'"
          @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
        >
          <span>{{ t("bopChoke.annular") }}</span>
          <strong class="mono">{{ st.bop_closed ? "CLOSED" : "OPEN" }}</strong>
        </button>

        <button
          class="bop-valve-btn"
          :class="st.bop_closed ? 'closed' : 'open'"
          @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
        >
          <span>{{ t("bopChoke.pipeRams") }}</span>
          <strong class="mono">{{ st.bop_closed ? "CLOSED" : "OPEN" }}</strong>
        </button>

        <button
          class="bop-valve-btn"
          :class="st.choke_open ? 'warn' : 'open'"
          @click="sendEvent('toggle_choke')"
        >
          <span>{{ t("bopChoke.chokeValve") }}</span>
          <strong class="mono">{{ st.choke_open ? "OPEN" : "CLOSED" }}</strong>
        </button>

        <button
          class="bop-valve-btn open"
          @click="openEquipmentDrawer('kill_line')"
        >
          <span>{{ t("bopChoke.killValve") }}</span>
          <strong class="mono">STANDBY</strong>
        </button>
      </div>

      <!-- Remote Choke Opening Slider -->
      <div class="choke-box">
        <div class="choke-top">
          <span>{{ t("bopChoke.remoteChoke") }}</span>
          <strong class="mono">{{ s3d.chokeOpeningPct }}%</strong>
        </div>
        <input v-model.number="s3d.chokeOpeningPct" type="range" min="0" max="100" step="2" />
      </div>

      <div class="bop-actions">
        <button
          class="act-btn safe"
          :disabled="!st.kick_active"
          @click="sendEvent('pump_kill_mud')"
        >
          {{ t("bopChoke.pumpKillMud") }}
        </button>
        <button class="act-btn" @click="openEquipmentDrawer('annular_preventer')">
          {{ t("bopChoke.bopSpecs") }}
        </button>
      </div>
    </section>

    <!-- Right Card: Auto Kill Sheet -->
    <section class="bc-card">
      <header class="bc-hdr">
        <h3>{{ t("bopChoke.killSheetTitle") }}</h3>
        <button class="calc-btn" @click="refreshKillSheet">↻ {{ t("bopChoke.refreshCalc") }}</button>
      </header>

      <div v-if="s3d.killSheet" class="ks-grid">
        <div class="ks-item">
          <span>{{ t("bopChoke.currentMw") }}</span>
          <strong class="mono">{{ s3d.killSheet.current_mw_sg.toFixed(2) }} g/cm³</strong>
        </div>
        <div class="ks-item highlight">
          <span>{{ t("bopChoke.kmw") }}</span>
          <strong class="mono">{{ s3d.killSheet.kill_mud_weight_sg.toFixed(2) }} g/cm³</strong>
        </div>
        <div class="ks-item">
          <span>{{ t("bopChoke.scr") }}</span>
          <strong class="mono">{{ s3d.killSheet.slow_pump_pressure_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="ks-item highlight">
          <span>{{ t("bopChoke.icp") }}</span>
          <strong class="mono">{{ s3d.killSheet.icp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="ks-item highlight">
          <span>{{ t("bopChoke.fcp") }}</span>
          <strong class="mono">{{ s3d.killSheet.fcp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="ks-item">
          <span>{{ t("bopChoke.stbStrokes") }}</span>
          <strong class="mono">{{ s3d.killSheet.surface_to_bit_strokes }} STK</strong>
        </div>
        <div class="ks-item">
          <span>{{ t("bopChoke.btsStrokes") }}</span>
          <strong class="mono">{{ s3d.killSheet.bit_to_surface_strokes }} STK</strong>
        </div>
        <div class="ks-item">
          <span>{{ t("bopChoke.totalStrokes") }}</span>
          <strong class="mono">{{ s3d.killSheet.total_circulation_strokes }} STK</strong>
        </div>
      </div>
      <div v-else class="ks-empty">
        {{ t("bopChoke.emptyHint") }}
      </div>
    </section>

    <!-- Live Well Control 3D Viewport (BOP Stack & Choke Manifold) -->
    <WellControl3DViewport
      :bop-closed="Boolean(st.bop_closed)"
      :choke-open="Boolean(st.choke_open)"
      :choke-opening-pct="s3d.chokeOpeningPct"
      :kick-active="Boolean(st.kick_active)"
      :pressure-ratio="bopPressureRatio"
    />
  </div>
</template>

<style scoped>
.bop-choke-view {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  height: 100%;
  overflow-y: auto;
}

@media (max-width: 1000px) {
  .bop-choke-view {
    grid-template-columns: 1fr;
  }
}

.bc-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bc-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-subtle);
  padding-bottom: 8px;
}

.bc-hdr h3 {
  font-size: 0.92rem;
  color: var(--oil-gold);
}

.acc-badge {
  font-size: 0.72rem;
  color: var(--safe-emerald);
}

.bop-btns-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.bop-valve-btn {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 0.78rem;
}

.bop-valve-btn.open {
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.45);
  color: var(--safe-emerald);
}

.bop-valve-btn.closed {
  background: rgba(239, 68, 68, 0.22);
  border-color: var(--gas-red);
  color: #fecaca;
}

.bop-valve-btn.warn {
  background: rgba(245, 158, 11, 0.18);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.choke-box {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.choke-top {
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.choke-top strong {
  color: var(--oil-gold);
}

.choke-box input[type="range"] {
  width: 100%;
  accent-color: var(--oil-gold);
}

.bop-actions {
  display: flex;
  gap: 8px;
}

.act-btn,
.calc-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 8px 12px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

.act-btn.safe {
  flex: 1;
  background: rgba(16, 185, 129, 0.18);
  border-color: var(--safe-emerald);
  color: var(--safe-emerald);
}

.act-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ks-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.ks-item {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.ks-item.highlight {
  border-color: rgba(245, 158, 11, 0.45);
}

.ks-item span {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.ks-item strong {
  font-size: 0.92rem;
  color: var(--text-primary);
}

.ks-item.highlight strong {
  color: var(--oil-gold);
}

.ks-empty {
  color: var(--text-muted);
  font-size: 0.82rem;
  padding: 20px;
  text-align: center;
}
</style>
