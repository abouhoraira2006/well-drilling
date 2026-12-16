<script setup lang="ts">
import { useSim3dStore } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";

const { s3d, st, sendEvent, refreshKillSheet } = useSim3dStore();
const { openEquipmentDrawer } = useSimulatorStore();
</script>

<template>
  <div v-if="st" class="bop-choke-view">
    <!-- Left Card: Koomey BOP Control Panel -->
    <section class="bc-card">
      <header class="bc-hdr">
        <h3>🛡️ لوحة تحكم مانع الانفجار | Koomey 10,000 psi BOP</h3>
        <span class="mono acc-badge">Accumulator: 3,000 psi</span>
      </header>

      <div class="bop-btns-grid">
        <button
          class="bop-valve-btn"
          :class="st.bop_closed ? 'closed' : 'open'"
          @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
        >
          <span>Annular Preventer (الحلقي)</span>
          <strong class="mono">{{ st.bop_closed ? "CLOSED" : "OPEN" }}</strong>
        </button>

        <button
          class="bop-valve-btn"
          :class="st.bop_closed ? 'closed' : 'open'"
          @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
        >
          <span>Upper Pipe Rams (فكوك الأنابيب)</span>
          <strong class="mono">{{ st.bop_closed ? "CLOSED" : "OPEN" }}</strong>
        </button>

        <button
          class="bop-valve-btn"
          :class="st.choke_open ? 'warn' : 'open'"
          @click="sendEvent('toggle_choke')"
        >
          <span>Choke HCR Valve (صمام الخانق)</span>
          <strong class="mono">{{ st.choke_open ? "OPEN" : "CLOSED" }}</strong>
        </button>

        <button
          class="bop-valve-btn open"
          @click="openEquipmentDrawer('kill_line')"
        >
          <span>Kill Line Check Valve (خط القتل)</span>
          <strong class="mono">STANDBY</strong>
        </button>
      </div>

      <!-- Remote Choke Opening Slider -->
      <div class="choke-box">
        <div class="choke-top">
          <span>فتحة الخانق عن بعد (Remote Choke Opening)</span>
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
          🧪 ضخ طين القتل (Pump Kill Mud)
        </button>
        <button class="act-btn" @click="openEquipmentDrawer('annular_preventer')">
          🔍 مواصفات BOP
        </button>
      </div>
    </section>

    <!-- Right Card: Auto Kill Sheet -->
    <section class="bc-card">
      <header class="bc-hdr">
        <h3>📋 ورقة القتل التلقائية | Auto Kill Sheet (IWCF)</h3>
        <button class="calc-btn" @click="refreshKillSheet">↻ تحديث الحساب</button>
      </header>

      <div v-if="s3d.killSheet" class="ks-grid">
        <div class="ks-item">
          <span>كثافة الطين الحالية (MW)</span>
          <strong class="mono">{{ s3d.killSheet.current_mw_sg.toFixed(2) }} g/cm³</strong>
        </div>
        <div class="ks-item highlight">
          <span>كثافة طين القتل (KMW)</span>
          <strong class="mono">{{ s3d.killSheet.kill_mud_weight_sg.toFixed(2) }} g/cm³</strong>
        </div>
        <div class="ks-item">
          <span>ضغط الضخ البطيء (SCR)</span>
          <strong class="mono">{{ s3d.killSheet.slow_pump_pressure_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="ks-item highlight">
          <span>ICP (الضغط الابتدائي)</span>
          <strong class="mono">{{ s3d.killSheet.icp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="ks-item highlight">
          <span>FCP (الضغط النهائي)</span>
          <strong class="mono">{{ s3d.killSheet.fcp_bar.toFixed(1) }} bar</strong>
        </div>
        <div class="ks-item">
          <span>ضربات السطح ← الدقاق</span>
          <strong class="mono">{{ s3d.killSheet.surface_to_bit_strokes }} STK</strong>
        </div>
        <div class="ks-item">
          <span>ضربات الدقاق ← السطح</span>
          <strong class="mono">{{ s3d.killSheet.bit_to_surface_strokes }} STK</strong>
        </div>
        <div class="ks-item">
          <span>إجمالي ضربات الدورة</span>
          <strong class="mono">{{ s3d.killSheet.total_circulation_strokes }} STK</strong>
        </div>
      </div>
      <div v-else class="ks-empty">
        اضغط "تحديث الحساب" لعرض بيانات ورقة القتل للعمق الحالي.
      </div>
    </section>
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
