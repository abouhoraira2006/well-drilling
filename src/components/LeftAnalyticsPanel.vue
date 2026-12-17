<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useSim3dStore } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";

const { t, locale } = useI18n();
const { s3d, st, out, scorePct, checklist } = useSim3dStore();
const { state: simState } = useSimulatorStore();

const chartData = computed(() => {
  const pts = s3d.pressureHistory;
  if (!pts.length) return null;

  const W = 320;
  const H = 140;
  const padL = 34;
  const padR = 8;
  const padT = 10;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxP = Math.max(
    120,
    ...pts.map((p) => Math.max(p.spp, p.sicp, p.target))
  );

  const toX = (i: number) =>
    padL + (pts.length > 1 ? (i / (pts.length - 1)) * plotW : plotW);
  const toY = (val: number) => padT + plotH - (val / maxP) * plotH;

  const sppLine = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.spp).toFixed(1)}`).join(" ");
  const sicpLine = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.sicp).toFixed(1)}`).join(" ");
  const targetLine = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.target).toFixed(1)}`).join(" ");

  return { W, H, padL, padT, plotW, plotH, maxP, sppLine, sicpLine, targetLine };
});
</script>

<template>
  <aside class="left-panel">
    <!-- MODULE B ONLY: Live Pressure & Kill Schedule Chart -->
    <section v-if="s3d.primaryModule === 'well_control'" class="lp-card">
      <div class="lp-hdr">
        <h3>{{ t("leftPanel.livePressureTitle") }}</h3>
        <div class="legend mono">
          <span style="color:#06b6d4">● SPP</span>
          <span style="color:#ef4444">● SICP</span>
          <span style="color:#f59e0b">-- Target</span>
        </div>
      </div>

      <svg v-if="chartData" :viewBox="`0 0 ${chartData.W} ${chartData.H}`" class="sched-svg" direction="ltr">
        <rect width="320" height="140" fill="#070c17" rx="6" />
        <line :x1="chartData.padL" :y1="chartData.padT" :x2="chartData.padL" :y2="chartData.padT + chartData.plotH" stroke="#334155" />
        <line :x1="chartData.padL" :y1="chartData.padT + chartData.plotH" :x2="chartData.padL + chartData.plotW" :y2="chartData.padT + chartData.plotH" stroke="#334155" />
        <text :x="chartData.padL - 4" :y="chartData.padT + 8" fill="#94a3b8" font-size="8" text-anchor="end">
          {{ chartData.maxP.toFixed(0) }}
        </text>
        <text :x="chartData.padL - 4" :y="chartData.padT + chartData.plotH" fill="#94a3b8" font-size="8" text-anchor="end">0</text>
        <polyline :points="chartData.targetLine" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3" />
        <polyline :points="chartData.sppLine" fill="none" stroke="#06b6d4" stroke-width="2" />
        <polyline :points="chartData.sicpLine" fill="none" stroke="#ef4444" stroke-width="2" />
      </svg>
    </section>

    <!-- MODULE A ONLY: Hassi Messaoud Strata & Casing Progress -->
    <section v-else class="lp-card">
      <h3 class="lp-title">{{ t("leftPanel.strataTitle") }}</h3>
      <div class="strata-list">
        <div
          v-for="f in simState.formations"
          :key="f.id"
          class="strata-row"
          :class="{ current: st && st.tvd_m >= f.top_m && st.tvd_m <= f.bottom_m }"
        >
          <span class="swatch" :style="{ backgroundColor: f.color_hex }"></span>
          <span class="f-name">{{ locale === 'ar' ? f.name_ar : f.name_en }}</span>
          <span class="mono f-depth">{{ f.top_m }}–{{ f.bottom_m }}m</span>
        </div>
      </div>
    </section>

    <!-- SHARED: Wellbore Limits & Asset Health -->
    <section v-if="st && out" class="lp-card">
      <h3 class="lp-title">{{ t("leftPanel.limitsTitle") }}</h3>
      <div class="limits-grid">
        <div class="lim-item">
          <span>{{ t("leftPanel.formation") }}</span>
          <strong>{{ locale === 'ar' ? out.formation.name_ar : out.formation.name_en }}</strong>
        </div>
        <div class="lim-item">
          <span>Pp / Pf</span>
          <strong class="mono">{{ out.well_control.pore_pressure_bar.toFixed(0) }} / {{ out.well_control.fracture_pressure_bar.toFixed(0) }} bar</strong>
        </div>
        <div class="lim-item">
          <span>LOT EMW / MAASP</span>
          <strong class="mono">{{ st.lot_emw_sg.toFixed(2) }} / {{ st.maasp_bar.toFixed(0) }} bar</strong>
        </div>
        <div class="lim-item" :class="{ warn: st.bit_health_pct < 30 }">
          <span>{{ t("leftPanel.bitHealth") }}</span>
          <strong class="mono">{{ st.bit_health_pct.toFixed(1) }}%</strong>
        </div>
        <div class="lim-item" :class="{ warn: st.pipe_fatigue_pct > 75 }">
          <span>{{ t("leftPanel.pipeFatigue") }}</span>
          <strong class="mono">{{ st.pipe_fatigue_pct.toFixed(1) }}%</strong>
        </div>
        <div class="lim-item">
          <span>{{ t("leftPanel.casingShoe") }}</span>
          <strong class="mono">{{ st.last_casing_shoe_m.toFixed(0) }} m</strong>
        </div>
      </div>
    </section>

    <!-- MODULE B ONLY: Live Performance Scorecard & Auto Checklist -->
    <section v-if="s3d.primaryModule === 'well_control'" class="lp-card">
      <div class="lp-hdr">
        <h3>{{ t("leftPanel.scorecardTitle") }}</h3>
        <span
          class="score-pill mono"
          :class="scorePct >= 80 ? 'good' : scorePct >= 50 ? 'mid' : 'bad'"
        >
          {{ scorePct }}%
        </span>
      </div>

      <ul class="chk-list">
        <li
          v-for="item in checklist"
          :key="item.id"
          class="chk-item"
          :class="{ done: item.done, failed: item.failed }"
        >
          <span class="chk-icon">{{ item.failed ? "✕" : item.done ? "✓" : "○" }}</span>
          <span>{{ item.labelAr }}</span>
        </li>
      </ul>
    </section>
  </aside>
</template>

<style scoped>
.left-panel {
  width: clamp(250px, 23vw, 325px);
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  flex-shrink: 0;
}

@media (max-width: 1366px) {
  .left-panel {
    width: clamp(235px, 24vw, 285px);
    gap: 6px;
  }

  .lp-card {
    padding: 8px 10px;
  }

  .sched-svg {
    height: 112px;
  }
}

@media (max-width: 1150px) {
  .left-panel {
    width: 100%;
    overflow-y: visible;
    flex-shrink: 0;
  }
}

.lp-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lp-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lp-hdr h3,
.lp-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.legend {
  display: flex;
  gap: 7px;
  font-size: 0.66rem;
}

.sched-svg {
  width: 100%;
  height: 132px;
  border-radius: 6px;
}

.strata-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.strata-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  background: var(--bg-primary);
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.strata-row.current {
  border-color: var(--oil-gold);
  color: var(--text-primary);
  font-weight: 700;
}

.swatch {
  width: 8px;
  height: 14px;
  border-radius: 3px;
  flex-shrink: 0;
}

.f-name {
  flex: 1;
}

.f-depth {
  font-size: 0.66rem;
  color: var(--text-muted);
}

.limits-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.lim-item {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  padding: 5px 7px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.lim-item.warn {
  border-color: var(--safety-orange);
}

.lim-item span {
  font-size: 0.62rem;
  color: var(--text-muted);
}

.lim-item strong {
  font-size: 0.72rem;
  color: var(--text-primary);
}

.score-pill {
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
}

.score-pill.good {
  background: rgba(16, 185, 129, 0.16);
  color: var(--safe-emerald);
}
.score-pill.mid {
  background: rgba(245, 158, 11, 0.18);
  color: var(--oil-gold);
}
.score-pill.bad {
  background: rgba(239, 68, 68, 0.2);
  color: var(--gas-red);
}

.chk-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.chk-item {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.chk-item.done {
  color: var(--safe-emerald);
}

.chk-item.failed {
  color: var(--gas-red);
}

.chk-icon {
  width: 15px;
  text-align: center;
  font-weight: 700;
}
</style>
