<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { useSim3dStore } from "../stores/sim3dStore";

const { t } = useI18n();
const { s3d, st, out } = useSim3dStore();

function resetStrokes() {
  s3d.totalStrokes = 0;
}
</script>

<template>
  <!-- MODULE A: DRILLING & WELL CONSTRUCTION KPIs -->
  <section v-if="s3d.primaryModule === 'drilling'" class="kpi-strip">
    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.tvd") }}</span>
      <strong class="kpi-val mono">{{ st?.tvd_m.toFixed(1) ?? "50.0" }} <small>m</small></strong>
    </div>

    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.rop") }}</span>
      <strong class="kpi-val mono">{{ s3d.isRunning ? (out?.drilling.rop_m_hr.toFixed(1) ?? "0.0") : "0.0" }} <small>m/h</small></strong>
    </div>

    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.mwEcd") }}</span>
      <strong class="kpi-val mono">
        {{ st?.mud_weight_sg.toFixed(2) ?? "1.08" }} / {{ s3d.isRunning ? (out?.hydraulics.ecd_sg.toFixed(2) ?? "1.08") : (st?.mud_weight_sg.toFixed(2) ?? "1.08") }}
      </strong>
    </div>

    <div class="kpi-card" :class="{ warn: st?.pipe_washout_active || st?.pack_off_active }">
      <span class="kpi-lbl">{{ t("kpi.spp") }}</span>
      <strong class="kpi-val mono">{{ s3d.isRunning ? (out?.hydraulics.standpipe_pressure_bar.toFixed(1) ?? "0.0") : "0.0" }} <small>bar</small></strong>
    </div>

    <div class="kpi-card" :class="{ warn: st?.salt_creep_active }">
      <span class="kpi-lbl">{{ t("kpi.wobTorque") }}</span>
      <strong class="kpi-val mono">
        {{ s3d.isRunning ? (st?.wob_tons.toFixed(0) ?? "0") : "0" }}t / {{ s3d.isRunning ? (out?.drilling.surface_torque_kn_m.toFixed(1) ?? "0.0") : "0.0" }} kN·m
      </strong>
    </div>

    <div class="kpi-card" :class="{ danger: (st?.bit_health_pct ?? 100) <= 22 }">
      <span class="kpi-lbl">{{ t("kpi.bitHealth") }}</span>
      <strong class="kpi-val mono">{{ st?.bit_health_pct.toFixed(1) ?? "100.0" }} <small>%</small></strong>
    </div>
  </section>

  <!-- MODULE B: WELL CONTROL (IWCF) KPIs -->
  <section v-else class="kpi-strip">
    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.spp") }}</span>
      <strong class="kpi-val mono">{{ out?.hydraulics.standpipe_pressure_bar.toFixed(1) ?? "0.0" }} <small>bar</small></strong>
    </div>

    <div class="kpi-card" :class="{ warn: (st?.sidpp_bar ?? 0) > 1 }">
      <span class="kpi-lbl">SIDPP</span>
      <strong class="kpi-val mono">{{ st?.sidpp_bar.toFixed(1) ?? "0.0" }} <small>bar</small></strong>
    </div>

    <div class="kpi-card" :class="{ danger: st && st.last_casing_shoe_m > 0 && st.sicp_bar > st.maasp_bar }">
      <span class="kpi-lbl">SICP</span>
      <strong class="kpi-val mono">{{ st?.sicp_bar.toFixed(1) ?? "0.0" }} <small>bar</small></strong>
    </div>

    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.bhp") }}</span>
      <strong class="kpi-val mono">{{ st?.bhp_bar.toFixed(1) ?? "0.0" }} <small>bar</small></strong>
    </div>

    <div class="kpi-card" :class="{ danger: (st?.pit_gain_m3 ?? 0) > 0.3 }">
      <span class="kpi-lbl">{{ t("kpi.pitGain") }}</span>
      <strong class="kpi-val mono">{{ st?.pit_gain_m3.toFixed(2) ?? "0.00" }} <small>m³</small></strong>
    </div>

    <div class="kpi-card strokes-card">
      <div>
        <span class="kpi-lbl">{{ t("kpi.strokes") }}</span>
        <strong class="kpi-val mono">{{ s3d.totalStrokes }} <small>STK</small></strong>
      </div>
      <button class="rst-stk-btn" @click="resetStrokes">{{ t("kpi.reset") }}</button>
    </div>
  </section>
</template>

<style scoped>
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  padding: 8px 16px;
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

@media (max-width: 1366px) {
  .kpi-strip {
    gap: 6px;
    padding: 6px 10px;
  }

  .kpi-card {
    padding: 5px 8px;
  }

  .kpi-val {
    font-size: 0.94rem;
  }
}

@media (max-width: 1100px) {
  .kpi-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  min-width: 0;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 7px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.kpi-card.warn {
  border-color: var(--oil-gold);
}

.kpi-card.danger {
  border-color: var(--gas-red);
  background: rgba(239, 68, 68, 0.12);
}

.kpi-lbl {
  font-size: 0.68rem;
  color: var(--text-secondary);
}

.kpi-val {
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--text-primary);
}

.kpi-val small {
  font-size: 0.7rem;
  color: var(--text-muted);
  font-weight: 400;
}

.strokes-card {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}

.rst-stk-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--info-cyan);
  padding: 4px 8px;
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  cursor: pointer;
}

.rst-stk-btn:hover {
  border-color: var(--info-cyan);
}
</style>
