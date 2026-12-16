<script setup lang="ts">
import { computed } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

const emit = defineEmits<{
  (e: "make-connection"): void;
}>();

const {
  state,
  totalSpm,
  syncPumpsToFlowRate,
  setDrawworksMode,
  setWob,
  setRpm,
  toggleBopValve,
  toggleGasKick,
} = useSimulatorStore();

const hookloadTons = computed(() => state.telemetry?.drilling.hookload_tons ?? 110);
const torqueKnm = computed(() => state.telemetry?.drilling.surface_torque_kn_m ?? 0);
const ropMhr = computed(() => state.telemetry?.drilling.rop_m_hr ?? 0);
const sppBar = computed(() => state.telemetry?.hydraulics.standpipe_pressure_bar ?? 0);

// Martin-Decker Gauge Angles (-135 deg to +135 deg = 270 deg sweep)
const hookloadAngle = computed(() => {
  const frac = Math.min(1, Math.max(0, hookloadTons.value / 300));
  return -135 + frac * 270;
});

const wobAngle = computed(() => {
  const frac = Math.min(1, Math.max(0, state.params.wob_tons / 40));
  return -135 + frac * 270;
});

const gaugeTicks = computed(() => {
  const ticks = [];
  for (let i = 0; i <= 12; i++) {
    const deg = -135 + (i / 12) * 270;
    const rad = ((deg - 90) * Math.PI) / 180;
    const rOuter = 68;
    const rInner = i % 2 === 0 ? 58 : 62;
    ticks.push({
      x1: 80 + rOuter * Math.cos(rad),
      y1: 80 + rOuter * Math.sin(rad),
      x2: 80 + rInner * Math.cos(rad),
      y2: 80 + rInner * Math.sin(rad),
      labelX: 80 + 48 * Math.cos(rad),
      labelY: 80 + 48 * Math.sin(rad) + 3,
      label: i % 2 === 0 ? String(i * 25) : null,
    });
  }
  return ticks;
});

function togglePump(which: 1 | 2) {
  if (which === 1) {
    state.scada.pump1On = !state.scada.pump1On;
  } else {
    state.scada.pump2On = !state.scada.pump2On;
  }
  syncPumpsToFlowRate();
}
</script>

<template>
  <section class="console-deck">
    <!-- 1. Martin-Decker Weight Indicator -->
    <div class="console-module martin-decker">
      <div class="mod-header">
        <span>مؤشر الوزن (Martin-Decker)</span>
        <span class="mono mod-sub">HOOKLOAD / WOB</span>
      </div>
      <div class="md-body">
        <svg viewBox="0 0 160 155" class="md-svg">
          <defs>
            <radialGradient id="mdFace" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#1e293b" />
              <stop offset="100%" stop-color="#090f1d" />
            </radialGradient>
            <linearGradient id="mdBezel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#64748b" />
              <stop offset="50%" stop-color="#1e293b" />
              <stop offset="100%" stop-color="#475569" />
            </linearGradient>
          </defs>
          <!-- Metallic Bezel & Face -->
          <circle cx="80" cy="80" r="76" fill="url(#mdBezel)" />
          <circle cx="80" cy="80" r="71" fill="url(#mdFace)" stroke="#0f172a" stroke-width="2" />

          <!-- Ticks & Numbers -->
          <g v-for="(t, idx) in gaugeTicks" :key="idx">
            <line
              :x1="t.x1"
              :y1="t.y1"
              :x2="t.x2"
              :y2="t.y2"
              :stroke="t.label ? '#e2e8f0' : '#64748b'"
              :stroke-width="t.label ? 1.8 : 1"
            />
            <text
              v-if="t.label"
              :x="t.labelX"
              :y="t.labelY"
              fill="#94a3b8"
              font-size="7.5"
              text-anchor="middle"
              font-family="monospace"
            >
              {{ t.label }}
            </text>
          </g>

          <text x="80" y="114" fill="#64748b" font-size="7" text-anchor="middle">TONS (0–300)</text>
          <text x="80" y="124" fill="#ea580c" font-size="6.5" text-anchor="middle">WOB (0–40t)</text>

          <!-- Secondary Needle: WOB (Orange) -->
          <g :transform="`rotate(${wobAngle} 80 80)`">
            <line x1="80" y1="84" x2="80" y2="30" stroke="#ea580c" stroke-width="2" stroke-linecap="round" />
          </g>

          <!-- Primary Needle: Hookload (Gold) -->
          <g :transform="`rotate(${hookloadAngle} 80 80)`">
            <line x1="80" y1="88" x2="80" y2="20" stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round" />
          </g>

          <!-- Center Cap -->
          <circle cx="80" cy="80" r="6" fill="#cbd5e1" stroke="#0b1120" stroke-width="1.5" />
        </svg>

        <div class="md-readouts">
          <div class="md-stat">
            <span class="lbl">Hookload</span>
            <span class="val mono gold">{{ hookloadTons.toFixed(1) }} t</span>
          </div>
          <div class="md-stat">
            <span class="lbl">WOB</span>
            <span class="val mono orange">{{ state.params.wob_tons.toFixed(1) }} t</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. Drawworks & Connection Control -->
    <div class="console-module drawworks-mod">
      <div class="mod-header">
        <span>ونش الحفر (Drawworks)</span>
        <span class="mono mod-sub">{{ state.scada.slipsSet ? "SLIPS SET" : "ON HOOK" }}</span>
      </div>

      <div class="lever-group">
        <button
          class="lever-btn"
          :class="{ active: state.scada.drawworksMode === 'raise' }"
          @click="setDrawworksMode('raise')"
        >
          ▲ رفع (Raise)
        </button>
        <button
          class="lever-btn"
          :class="{ active: state.scada.drawworksMode === 'hold' }"
          @click="setDrawworksMode('hold')"
        >
          ■ تثبيت (Hold)
        </button>
        <button
          class="lever-btn drill"
          :class="{ active: state.scada.drawworksMode === 'drill' }"
          @click="setDrawworksMode('drill')"
        >
          ▼ حفر (Drill)
        </button>
      </div>

      <div class="ctrl-slider">
        <div class="sl-top">
          <span>تغذية الوزن (WOB)</span>
          <span class="mono">{{ state.params.wob_tons.toFixed(1) }} t</span>
        </div>
        <input
          type="range"
          min="0"
          max="35"
          step="0.5"
          :value="state.params.wob_tons"
          @input="setWob(Number(($event.target as HTMLInputElement).value))"
        />
      </div>

      <button
        class="conn-btn"
        :disabled="state.scada.connectionStep > 0"
        @click="emit('make-connection')"
      >
        🔧 {{
          state.scada.connectionStep > 0
            ? `تركيب أنبوب (${state.scada.connectionStep}/6)...`
            : "تركيب أنبوب جديد (Make Connection)"
        }}
      </button>
    </div>

    <!-- 3. Rotary & Torque Control -->
    <div class="console-module rotary-mod">
      <div class="mod-header">
        <span>التدوير (Top Drive / Rotary)</span>
        <span class="mono mod-sub">{{ state.params.rpm }} RPM</span>
      </div>

      <div class="ctrl-slider">
        <div class="sl-top">
          <span>سرعة الدوران (RPM)</span>
          <span class="mono">{{ state.params.rpm }} RPM</span>
        </div>
        <input
          type="range"
          min="0"
          max="200"
          step="5"
          :value="state.params.rpm"
          @input="setRpm(Number(($event.target as HTMLInputElement).value))"
        />
      </div>

      <div class="meter-box">
        <div class="sl-top">
          <span>عزم الدوران (Torque)</span>
          <span class="mono">{{ torqueKnm.toFixed(1) }} / 50 kN·m</span>
        </div>
        <div class="bar-track">
          <div
            class="bar-fill torque"
            :style="{ width: `${Math.min(100, (torqueKnm / 50) * 100)}%` }"
          ></div>
        </div>
      </div>

      <div class="mini-kpi-row">
        <div class="mini-kpi">
          <span>ROP</span>
          <strong class="mono">{{ ropMhr.toFixed(1) }} m/h</strong>
        </div>
        <div class="mini-kpi">
          <span>TVD</span>
          <strong class="mono">{{ state.params.tvd_m.toFixed(0) }} m</strong>
        </div>
      </div>
    </div>

    <!-- 4. Mud Pumps 1 & 2 Control -->
    <div class="console-module pumps-mod">
      <div class="mod-header">
        <span>مضخات الطين <span class="ltr-inline" style="white-space: nowrap;">(Mud Pumps 1 &amp; 2)</span></span>
        <span class="mono mod-sub">{{ totalSpm }} SPM • {{ state.params.flow_rate_lpm }} L/m</span>
      </div>

      <div class="pump-row">
        <button
          class="pump-switch"
          :class="{ on: state.scada.pump1On }"
          @click="togglePump(1)"
        >
          P1 {{ state.scada.pump1On ? "ON" : "OFF" }}
        </button>
        <input
          v-model.number="state.scada.pump1Spm"
          type="range"
          min="0"
          max="120"
          step="2"
          :disabled="!state.scada.pump1On"
          @input="syncPumpsToFlowRate"
        />
        <span class="mono spm-val">{{ state.scada.pump1On ? state.scada.pump1Spm : 0 }}</span>
      </div>

      <div class="pump-row">
        <button
          class="pump-switch"
          :class="{ on: state.scada.pump2On }"
          @click="togglePump(2)"
        >
          P2 {{ state.scada.pump2On ? "ON" : "OFF" }}
        </button>
        <input
          v-model.number="state.scada.pump2Spm"
          type="range"
          min="0"
          max="120"
          step="2"
          :disabled="!state.scada.pump2On"
          @input="syncPumpsToFlowRate"
        />
        <span class="mono spm-val">{{ state.scada.pump2On ? state.scada.pump2Spm : 0 }}</span>
      </div>

      <div class="meter-box">
        <div class="sl-top">
          <span>ضغط الضخ (SPP)</span>
          <span class="mono">{{ sppBar.toFixed(1) }} bar</span>
        </div>
        <div class="bar-track">
          <div
            class="bar-fill spp"
            :style="{ width: `${Math.min(100, (sppBar / 350) * 100)}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- 5. Koomey BOP Control Panel -->
    <div class="console-module koomey-mod">
      <div class="mod-header">
        <span>لوحة تحكم مانع الانفجار (Koomey BOP)</span>
        <span class="mono acc-psi">{{ state.scada.bop.accumulatorPsi }} psi</span>
      </div>

      <div class="bop-grid">
        <button
          class="bop-btn"
          :class="state.scada.bop.annularClosed ? 'closed' : 'open'"
          @click="toggleBopValve('annularClosed')"
        >
          <span class="bop-lbl">الحلقي (Annular)</span>
          <span class="bop-state mono">{{ state.scada.bop.annularClosed ? "CLOSED" : "OPEN" }}</span>
        </button>

        <button
          class="bop-btn"
          :class="state.scada.bop.upperPipeRamsClosed ? 'closed' : 'open'"
          @click="toggleBopValve('upperPipeRamsClosed')"
        >
          <span class="bop-lbl">فكوك الأنابيب (Pipe)</span>
          <span class="bop-state mono">{{ state.scada.bop.upperPipeRamsClosed ? "CLOSED" : "OPEN" }}</span>
        </button>

        <button
          class="bop-btn shear-guard"
          :class="state.scada.bop.blindShearRamsClosed ? 'closed' : 'open'"
          @click="toggleBopValve('blindShearRamsClosed')"
        >
          <span class="bop-lbl">القص الكلي (Shear)</span>
          <span class="bop-state mono">{{ state.scada.bop.blindShearRamsClosed ? "SHEARED" : "OPEN" }}</span>
        </button>

        <button
          class="bop-btn"
          :class="state.scada.bop.hcrChokeOpen ? 'choke-open' : 'open'"
          @click="toggleBopValve('hcrChokeOpen')"
        >
          <span class="bop-lbl">صمام الخانق (HCR)</span>
          <span class="bop-state mono">{{ state.scada.bop.hcrChokeOpen ? "ROUTING" : "CLOSED" }}</span>
        </button>
      </div>

      <button
        class="kick-sim-btn"
        :class="{ active: state.scada.kickActive }"
        @click="toggleGasKick"
      >
        🚨 {{ state.scada.kickActive ? "إيقاف محاكاة التدفق (Gas Kick Active)" : "محاكاة تدفق غازي (Simulate Gas Kick)" }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.console-deck {
  background: linear-gradient(180deg, #131c2e 0%, #0b1120 100%);
  border-top: 2px solid var(--border-strong);
  padding: 10px 14px;
  display: grid;
  grid-template-columns: 205px 1fr 1fr 1fr 1.15fr;
  gap: 10px;
  align-items: stretch;
}

@media (max-width: 1320px) {
  .console-deck {
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  }
}

.console-module {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
}

.mod-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--oil-gold);
  border-bottom: 1px solid var(--border-subtle);
  padding-bottom: 5px;
}

.mod-sub {
  font-size: 0.68rem;
  color: var(--text-muted);
}

/* Martin-Decker */
.md-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.md-svg {
  width: 136px;
  height: 130px;
}

.md-readouts {
  width: 100%;
  display: flex;
  justify-content: space-around;
  background: var(--bg-primary);
  border-radius: 6px;
  padding: 4px 6px;
}

.md-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.md-stat .lbl {
  font-size: 0.64rem;
  color: var(--text-muted);
}

.md-stat .val {
  font-size: 0.8rem;
  font-weight: 700;
}

.val.gold {
  color: var(--oil-gold);
}
.val.orange {
  color: var(--safety-orange);
}

/* Drawworks */
.lever-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
}

.lever-btn {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 6px 4px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.lever-btn.active {
  background: rgba(245, 158, 11, 0.2);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.lever-btn.drill.active {
  background: rgba(16, 185, 129, 0.2);
  border-color: var(--safe-emerald);
  color: var(--safe-emerald);
}

.ctrl-slider {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sl-top {
  display: flex;
  justify-content: space-between;
  font-size: 0.73rem;
  color: var(--text-secondary);
}

.ctrl-slider input[type="range"],
.pump-row input[type="range"] {
  width: 100%;
  accent-color: var(--oil-gold);
  cursor: pointer;
}

.conn-btn {
  background: rgba(6, 182, 212, 0.16);
  border: 1px solid rgba(6, 182, 212, 0.45);
  color: var(--info-cyan);
  padding: 7px 10px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.conn-btn:hover:not(:disabled) {
  background: rgba(6, 182, 212, 0.28);
}

.conn-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

/* Meters & Mini KPIs */
.meter-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bar-track {
  height: 8px;
  background: var(--bg-primary);
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
}

.bar-fill {
  height: 100%;
  transition: width 0.2s ease;
}

.bar-fill.torque {
  background: linear-gradient(90deg, var(--oil-gold), var(--safety-orange));
}

.bar-fill.spp {
  background: linear-gradient(90deg, var(--info-cyan), #3b82f6);
}

.mini-kpi-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.mini-kpi {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  padding: 5px 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.mini-kpi strong {
  color: var(--text-primary);
}

/* Mud Pumps */
.pump-row {
  display: grid;
  grid-template-columns: 58px 1fr 34px;
  align-items: center;
  gap: 8px;
}

.pump-switch {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  padding: 5px 6px;
  border-radius: 6px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.pump-switch.on {
  background: rgba(16, 185, 129, 0.2);
  border-color: var(--safe-emerald);
  color: var(--safe-emerald);
}

.spm-val {
  font-size: 0.78rem;
  text-align: left;
  color: var(--text-primary);
}

/* Koomey BOP Panel */
.acc-psi {
  font-size: 0.72rem;
  color: var(--safe-emerald);
}

.bop-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.bop-btn {
  border-radius: 7px;
  padding: 6px 8px;
  border: 1px solid;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  cursor: pointer;
  font-family: var(--font-sans);
  transition: all 0.15s;
}

.bop-btn.open {
  background: rgba(16, 185, 129, 0.12);
  border-color: rgba(16, 185, 129, 0.45);
  color: var(--safe-emerald);
}

.bop-btn.closed {
  background: rgba(239, 68, 68, 0.24);
  border-color: var(--gas-red);
  color: #fecaca;
}

.bop-btn.choke-open {
  background: rgba(245, 158, 11, 0.2);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.bop-btn.shear-guard {
  box-shadow: inset 0 0 0 1px rgba(245, 158, 11, 0.35);
}

.bop-lbl {
  font-size: 0.7rem;
  font-weight: 700;
}

.bop-state {
  font-size: 0.66rem;
  opacity: 0.9;
}

.kick-sim-btn {
  background: var(--bg-primary);
  border: 1px solid rgba(239, 68, 68, 0.5);
  color: #fca5a5;
  padding: 7px 10px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.kick-sim-btn.active {
  background: rgba(239, 68, 68, 0.3);
  border-color: var(--gas-red);
  color: #fff;
}
</style>
