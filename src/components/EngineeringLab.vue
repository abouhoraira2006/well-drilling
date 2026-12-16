<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { physicsApi } from "../services/physicsApi";
import { useSimulatorStore } from "../stores/simulatorStore";
import type { PressureWindowPoint } from "../types/physics";

const { state, currentFormation, refreshTelemetry } = useSimulatorStore();

const pressureProfile = ref<PressureWindowPoint[]>([]);
const kickToggle = ref(state.params.simulate_kick_offset_bar !== null);

async function updateLabSimulation() {
  state.params.simulate_kick_offset_bar = kickToggle.value ? 45.0 : null;
  await refreshTelemetry();
  if (state.telemetry) {
    pressureProfile.value = await physicsApi.getPressureWindowProfile(
      state.params.mud_weight_sg,
      state.telemetry.hydraulics.ecd_sg,
      100
    );
  }
}

function applyPreset(preset: "albian" | "trias" | "cambrian") {
  kickToggle.value = false;
  if (preset === "albian") {
    state.params.tvd_m = 1350;
    state.params.mud_weight_sg = 1.15;
    state.params.hole_diameter_in = 17.5;
    state.params.flow_rate_lpm = 2800;
    state.params.wob_tons = 12;
    state.params.rpm = 120;
    state.params.pv_cp = 18;
    state.params.yp_lb_100ft2 = 14;
  } else if (preset === "trias") {
    state.params.tvd_m = 2800;
    state.params.mud_weight_sg = 1.98;
    state.params.hole_diameter_in = 12.25;
    state.params.flow_rate_lpm = 2200;
    state.params.wob_tons = 14;
    state.params.rpm = 110;
    state.params.pv_cp = 28;
    state.params.yp_lb_100ft2 = 18;
  } else {
    state.params.tvd_m = 3420;
    state.params.mud_weight_sg = 1.48;
    state.params.hole_diameter_in = 8.5;
    state.params.flow_rate_lpm = 1550;
    state.params.wob_tons = 16;
    state.params.rpm = 95;
    state.params.pv_cp = 22;
    state.params.yp_lb_100ft2 = 16;
  }
  updateLabSimulation();
}

watch(
  () => [
    state.params.tvd_m,
    state.params.mud_weight_sg,
    state.params.flow_rate_lpm,
    state.params.wob_tons,
    state.params.rpm,
    state.params.pv_cp,
    state.params.yp_lb_100ft2,
    state.params.bit_type,
    kickToggle.value,
  ],
  () => {
    updateLabSimulation();
  }
);

onMounted(() => {
  updateLabSimulation();
});

// Unit helpers for slider readouts
const mwPpg = computed(() => (state.params.mud_weight_sg * 8.3454).toFixed(1));
const flowGpm = computed(() => (state.params.flow_rate_lpm * 0.26417).toFixed(0));

// SVG Chart 1: Pressure Window vs Depth (340 x 260)
const pwChart = computed(() => {
  const pts = pressureProfile.value;
  if (!pts.length) return null;

  const W = 360;
  const H = 250;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxP = Math.max(
    650,
    ...pts.map((p) => Math.max(p.fracture_pressure_bar, p.ecd_pressure_bar))
  );
  const toX = (pBar: number) => padL + (pBar / maxP) * plotW;
  const toY = (dM: number) => padT + (dM / 3500) * plotH;

  const poly = (getter: (p: PressureWindowPoint) => number) =>
    pts.map((p) => `${toX(getter(p)).toFixed(1)},${toY(p.depth_m).toFixed(1)}`).join(" ");

  const bitY = toY(state.params.tvd_m);

  return {
    W,
    H,
    padL,
    padT,
    plotW,
    plotH,
    maxP,
    bitY,
    ppLine: poly((p) => p.pore_pressure_bar),
    phLine: poly((p) => p.hydrostatic_pressure_bar),
    ecdLine: poly((p) => p.ecd_pressure_bar),
    pfLine: poly((p) => p.fracture_pressure_bar),
  };
});

// SVG Chart 2: Rheology Curve (Shear Stress Pa vs Shear Rate 1/s)
const rheoChart = computed(() => {
  const curve = state.telemetry?.rheology.curve;
  if (!curve || !curve.length) return null;

  const W = 360;
  const H = 250;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxGamma = 1022;
  const maxTau = Math.max(
    50,
    ...curve.map((c) => Math.max(c.bingham_stress_pa, c.power_law_stress_pa))
  );

  const toX = (g: number) => padL + (g / maxGamma) * plotW;
  const toY = (tau: number) => padT + plotH - (tau / maxTau) * plotH;

  const bpLine = curve
    .map((c) => `${toX(c.shear_rate_s_inv).toFixed(1)},${toY(c.bingham_stress_pa).toFixed(1)}`)
    .join(" ");
  const plLine = curve
    .map((c) => `${toX(c.shear_rate_s_inv).toFixed(1)},${toY(c.power_law_stress_pa).toFixed(1)}`)
    .join(" ");

  return { W, H, padL, padT, plotW, plotH, maxTau, bpLine, plLine };
});

const alertClass = computed(() => {
  const s = state.telemetry?.well_control.status;
  if (s === "kick_alert" || s === "lost_circulation_alert") return "alert-danger";
  if (s === "narrow_margin_warning") return "alert-warn";
  return "alert-safe";
});
</script>

<template>
  <div class="lab-view">
    <!-- Top Header & Formation Presets -->
    <div class="lab-header">
      <div>
        <h2 class="lab-title">
          📊 المختبر الهندسي ولوحة الحفار | Engineering Lab &amp; Driller's Console
        </h2>
        <p class="lab-desc">
          تحكم في معاملات الحفر لحظياً لمراقبة نافذة الضغط، منحنى الريولوجيا، وتحذيرات التدفق وفقدان السائل.
        </p>
      </div>

      <div class="preset-bar">
        <button class="preset-btn" @click="applyPreset('albian')">الألبيان (1,350 م)</button>
        <button class="preset-btn" @click="applyPreset('trias')">الملح الثلاثي (2,800 م)</button>
        <button class="preset-btn" @click="applyPreset('cambrian')">مكمن الكمبري (3,420 م)</button>
        <button
          class="kick-btn"
          :class="{ active: kickToggle }"
          @click="kickToggle = !kickToggle"
        >
          🚨 {{ kickToggle ? "إيقاف التدفق (+45 bar)" : "محاكاة Kick" }}
        </button>
      </div>
    </div>

    <!-- Real-Time Well Control Alert Banner -->
    <div v-if="state.telemetry" class="wc-banner" :class="alertClass">
      <div class="wc-msg-ar">{{ state.telemetry.well_control.message_ar }}</div>
      <div class="wc-msg-en ltr-inline">{{ state.telemetry.well_control.message_en }}</div>
    </div>

    <!-- Main 3-Column Grid: Sliders | Driller's Console | Charts -->
    <div class="lab-grid">
      <!-- Column 1: Parameter Sliders -->
      <section class="panel sliders-panel">
        <h3 class="panel-title">معاملات التشغيل | Drilling Parameters</h3>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>العمق الرأسي (TVD)</span>
            <span class="mono val">{{ state.params.tvd_m }} m</span>
          </div>
          <input v-model.number="state.params.tvd_m" type="range" min="50" max="3500" step="10" />
          <div class="slider-sub" v-if="currentFormation">
            {{ currentFormation.name_ar }} • {{ state.telemetry?.well_control.temperature_c.toFixed(0) }}°C
          </div>
        </div>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>كثافة الطين (Mud Weight)</span>
            <span class="mono val">{{ state.params.mud_weight_sg.toFixed(2) }} g/cm³ ({{ mwPpg }} ppg)</span>
          </div>
          <input v-model.number="state.params.mud_weight_sg" type="range" min="0.95" max="2.30" step="0.01" />
        </div>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>معدل الضخ (Flow Rate)</span>
            <span class="mono val">{{ state.params.flow_rate_lpm }} L/min ({{ flowGpm }} GPM)</span>
          </div>
          <input v-model.number="state.params.flow_rate_lpm" type="range" min="500" max="4000" step="50" />
        </div>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>الوزن على رأس الحفر (WOB)</span>
            <span class="mono val">{{ state.params.wob_tons }} tons</span>
          </div>
          <input v-model.number="state.params.wob_tons" type="range" min="0" max="35" step="0.5" />
        </div>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>سرعة الدوران (RPM)</span>
            <span class="mono val">{{ state.params.rpm }} RPM</span>
          </div>
          <input v-model.number="state.params.rpm" type="range" min="0" max="200" step="5" />
        </div>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>اللزوجة البلاستيكية (PV)</span>
            <span class="mono val">{{ state.params.pv_cp }} cP</span>
          </div>
          <input v-model.number="state.params.pv_cp" type="range" min="5" max="80" step="1" />
        </div>

        <div class="slider-item">
          <div class="slider-lbl">
            <span>نقطة الخضوع (YP)</span>
            <span class="mono val">{{ state.params.yp_lb_100ft2 }} lb/100ft²</span>
          </div>
          <input v-model.number="state.params.yp_lb_100ft2" type="range" min="2" max="50" step="1" />
        </div>

        <div class="bit-toggle">
          <span>نوع رأس الحفر (Bit Type):</span>
          <div class="bit-btns">
            <button
              :class="{ active: state.params.bit_type === 'pdc' }"
              @click="state.params.bit_type = 'pdc'"
            >
              PDC
            </button>
            <button
              :class="{ active: state.params.bit_type === 'tri_cone' }"
              @click="state.params.bit_type = 'tri_cone'"
            >
              Tri-Cone
            </button>
          </div>
        </div>
      </section>

      <!-- Column 2: Driller's Console -->
      <section v-if="state.telemetry" class="panel console-panel">
        <h3 class="panel-title">لوحة الحفار الرقمية | Driller's Console</h3>

        <div class="gauges-grid">
          <div class="gauge-card">
            <div class="g-lbl">سرعة الحفر (ROP)</div>
            <div class="g-val mono">{{ state.telemetry.drilling.rop_m_hr.toFixed(1) }} <span>m/hr</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">ضغط الضخ (SPP)</div>
            <div class="g-val mono">{{ state.telemetry.hydraulics.standpipe_pressure_bar.toFixed(1) }} <span>bar</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">حمل الخطاف (Hookload)</div>
            <div class="g-val mono">{{ state.telemetry.drilling.hookload_tons.toFixed(1) }} <span>tons</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">عزم الدوران (Torque)</div>
            <div class="g-val mono">{{ state.telemetry.drilling.surface_torque_kn_m.toFixed(1) }} <span>kN·m</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">الكثافة المكافئة (ECD)</div>
            <div class="g-val mono">{{ state.telemetry.hydraulics.ecd_sg.toFixed(3) }} <span>g/cm³</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">القدرة بالرأس (Bit HHP)</div>
            <div class="g-val mono">{{ state.telemetry.hydraulics.bit_hhp.toFixed(0) }} <span>HHP</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">كفاءة تنظيف البئر</div>
            <div class="g-val mono">{{ (state.telemetry.hydraulics.cuttings_transport_ratio * 100).toFixed(0) }} <span>%</span></div>
          </div>
          <div class="gauge-card">
            <div class="g-lbl">كثافة القتل (KMW)</div>
            <div class="g-val mono">{{ state.telemetry.well_control.kill_mud_weight_sg.toFixed(2) }} <span>g/cm³</span></div>
          </div>
          <div
            class="gauge-card"
            :class="{ danger: state.telemetry.well_control.influx_rate_lpm > 0 }"
          >
            <div class="g-lbl">معدل التدفق (Influx)</div>
            <div class="g-val mono">{{ state.telemetry.well_control.influx_rate_lpm.toFixed(1) }} <span>L/min</span></div>
          </div>
          <div
            class="gauge-card"
            :class="{ danger: state.telemetry.well_control.pit_gain_m3_per_min > 0 }"
          >
            <div class="g-lbl">زيادة الخزانات (Pit Gain)</div>
            <div class="g-val mono">{{ state.telemetry.well_control.pit_gain_m3_per_min.toFixed(3) }} <span>m³/m</span></div>
          </div>
        </div>

        <div class="cleaning-status">
          <span>تنظيف البئر:</span>
          <strong>{{ state.telemetry.hydraulics.hole_cleaning_status_ar }}</strong>
        </div>
      </section>

      <!-- Column 3: Synchronized Live Charts -->
      <section class="charts-col">
        <!-- Chart 1: Pressure Window vs Depth -->
        <div class="panel chart-panel">
          <div class="chart-header">
            <h3 class="panel-title">نافذة الضغط مقابل العمق | Pressure Window vs. Depth</h3>
            <div class="chart-legend">
              <span style="color:#ef4444">● Pp</span>
              <span style="color:#38bdf8">● Ph</span>
              <span style="color:#f59e0b">● ECD</span>
              <span style="color:#10b981">● Pf</span>
            </div>
          </div>

          <svg v-if="pwChart" :viewBox="`0 0 ${pwChart.W} ${pwChart.H}`" class="chart-svg">
            <!-- Axes -->
            <line
              :x1="pwChart.padL"
              :y1="pwChart.padT"
              :x2="pwChart.padL"
              :y2="pwChart.padT + pwChart.plotH"
              stroke="#475569"
            />
            <line
              :x1="pwChart.padL"
              :y1="pwChart.padT + pwChart.plotH"
              :x2="pwChart.padL + pwChart.plotW"
              :y2="pwChart.padT + pwChart.plotH"
              stroke="#475569"
            />
            <!-- Labels -->
            <text :x="pwChart.padL - 4" :y="pwChart.padT + 8" fill="#94a3b8" font-size="9" text-anchor="end">0m</text>
            <text :x="pwChart.padL - 4" :y="pwChart.padT + pwChart.plotH" fill="#94a3b8" font-size="9" text-anchor="end">3500m</text>
            <text :x="pwChart.padL + pwChart.plotW" :y="pwChart.H - 6" fill="#94a3b8" font-size="9" text-anchor="end">
              {{ pwChart.maxP.toFixed(0) }} bar
            </text>

            <!-- Curves -->
            <polyline :points="pwChart.ppLine" fill="none" stroke="#ef4444" stroke-width="2" />
            <polyline :points="pwChart.phLine" fill="none" stroke="#38bdf8" stroke-width="2" />
            <polyline :points="pwChart.ecdLine" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4 2" />
            <polyline :points="pwChart.pfLine" fill="none" stroke="#10b981" stroke-width="2" />

            <!-- Current Bit Depth Marker -->
            <line
              :x1="pwChart.padL"
              :y1="pwChart.bitY"
              :x2="pwChart.padL + pwChart.plotW"
              :y2="pwChart.bitY"
              stroke="#f8fafc"
              stroke-width="1"
              stroke-dasharray="3 3"
            />
            <text :x="pwChart.padL + 6" :y="pwChart.bitY - 4" fill="#f8fafc" font-size="9">
              Bit: {{ state.params.tvd_m }}m
            </text>
          </svg>
        </div>

        <!-- Chart 2: Rheology Curve -->
        <div class="panel chart-panel">
          <div class="chart-header">
            <h3 class="panel-title">منحنى الريولوجيا | Shear Stress vs. Shear Rate</h3>
            <div v-if="state.telemetry" class="chart-legend mono">
              <span style="color:#f59e0b">● Bingham</span>
              <span style="color:#06b6d4">● Power Law (n={{ state.telemetry.rheology.power_law_n.toFixed(2) }})</span>
            </div>
          </div>

          <svg v-if="rheoChart" :viewBox="`0 0 ${rheoChart.W} ${rheoChart.H}`" class="chart-svg">
            <line
              :x1="rheoChart.padL"
              :y1="rheoChart.padT"
              :x2="rheoChart.padL"
              :y2="rheoChart.padT + rheoChart.plotH"
              stroke="#475569"
            />
            <line
              :x1="rheoChart.padL"
              :y1="rheoChart.padT + rheoChart.plotH"
              :x2="rheoChart.padL + rheoChart.plotW"
              :y2="rheoChart.padT + rheoChart.plotH"
              stroke="#475569"
            />
            <text :x="rheoChart.padL - 4" :y="rheoChart.padT + 8" fill="#94a3b8" font-size="9" text-anchor="end">
              {{ rheoChart.maxTau.toFixed(0) }} Pa
            </text>
            <text :x="rheoChart.padL - 4" :y="rheoChart.padT + rheoChart.plotH" fill="#94a3b8" font-size="9" text-anchor="end">0</text>
            <text :x="rheoChart.padL + rheoChart.plotW" :y="rheoChart.H - 6" fill="#94a3b8" font-size="9" text-anchor="end">
              1022 s⁻¹ (600 RPM)
            </text>

            <polyline :points="rheoChart.bpLine" fill="none" stroke="#f59e0b" stroke-width="2.2" />
            <polyline :points="rheoChart.plLine" fill="none" stroke="#06b6d4" stroke-width="2.2" stroke-dasharray="5 3" />
          </svg>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.lab-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  overflow-y: auto;
  padding: 16px 20px;
}

.lab-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.lab-title {
  font-size: 1.12rem;
  font-weight: 700;
  color: var(--text-primary);
}

.lab-desc {
  font-size: 0.82rem;
  color: var(--text-secondary);
  margin-top: 3px;
}

.preset-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preset-btn,
.kick-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 6px 12px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.preset-btn:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.kick-btn {
  border-color: rgba(239, 68, 68, 0.45);
  color: #fca5a5;
}

.kick-btn.active {
  background: rgba(239, 68, 68, 0.25);
  border-color: var(--gas-red);
  color: #fff;
}

.wc-banner {
  border-radius: 9px;
  padding: 10px 14px;
  border: 1px solid transparent;
}

.wc-banner.alert-safe {
  background: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.35);
}

.wc-banner.alert-warn {
  background: rgba(234, 88, 12, 0.14);
  border-color: rgba(234, 88, 12, 0.45);
}

.wc-banner.alert-danger {
  background: rgba(239, 68, 68, 0.18);
  border-color: var(--gas-red);
}

.wc-msg-ar {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--text-primary);
}

.wc-msg-en {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 2px;
}

.lab-grid {
  display: grid;
  grid-template-columns: 310px 1fr 390px;
  gap: 12px;
  align-items: start;
}

@media (max-width: 1220px) {
  .lab-grid {
    grid-template-columns: 1fr;
  }
}

.panel {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px;
}

.panel-title {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--oil-gold);
  margin-bottom: 10px;
}

.sliders-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.slider-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.slider-lbl {
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.slider-lbl .val {
  color: var(--text-primary);
  font-weight: 700;
}

.slider-item input[type="range"] {
  width: 100%;
  accent-color: var(--oil-gold);
  cursor: pointer;
}

.slider-sub {
  font-size: 0.72rem;
  color: var(--info-cyan);
}

.bit-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 6px;
  border-top: 1px solid var(--border-subtle);
  font-size: 0.78rem;
  color: var(--text-secondary);
}

.bit-btns {
  display: flex;
  gap: 6px;
}

.bit-btns button {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 0.75rem;
  cursor: pointer;
}

.bit-btns button.active {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}

.gauges-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.gauge-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 10px;
}

.gauge-card.danger {
  border-color: var(--gas-red);
  background: rgba(239, 68, 68, 0.1);
}

.g-lbl {
  font-size: 0.73rem;
  color: var(--text-secondary);
}

.g-val {
  margin-top: 4px;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--text-primary);
}

.g-val span {
  font-size: 0.72rem;
  color: var(--text-muted);
  font-weight: 400;
}

.cleaning-status {
  margin-top: 10px;
  padding: 8px 10px;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  font-size: 0.8rem;
}

.cleaning-status strong {
  color: var(--safe-emerald);
}

.charts-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.chart-header .panel-title {
  margin-bottom: 4px;
}

.chart-legend {
  display: flex;
  gap: 8px;
  font-size: 0.72rem;
}

.chart-svg {
  width: 100%;
  height: 225px;
  background: var(--bg-primary);
  border-radius: 8px;
  margin-top: 6px;
}
</style>
