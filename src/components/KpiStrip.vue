<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useSim3dStore } from "../stores/sim3dStore";
import {
  fmtDepth,
  fmtMw,
  fmtPressure,
  fmtRop,
  fmtVolume,
  fmtWeight,
} from "../utils/units";

const { t } = useI18n();
const { s3d, st, out } = useSim3dStore();

const ppBar = computed(() => out.value?.well_control.pore_pressure_bar ?? 0);
const bhpUnderbalanced = computed(
  () => (st.value?.bhp_bar ?? 0) > 0 && (st.value?.bhp_bar ?? 0) < ppBar.value - 1
);
const bhpBalanced = computed(
  () =>
    (st.value?.bhp_bar ?? 0) >= ppBar.value &&
    ppBar.value > 0 &&
    (!(st.value?.last_casing_shoe_m ?? 0) || (st.value?.sicp_bar ?? 0) <= (st.value?.maasp_bar ?? 9999))
);

function resetStrokes() {
  s3d.totalStrokes = 0;
}
</script>

<template>
  <!-- MODULE A: DRILLING & WELL CONSTRUCTION KPIs -->
  <section v-if="s3d.primaryModule === 'drilling'" class="kpi-strip">
    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.tvd") }}</span>
      <strong class="kpi-val mono">{{ fmtDepth(st?.tvd_m ?? 50, s3d.unitSystem) }}</strong>
    </div>

    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.rop") }}</span>
      <strong class="kpi-val mono">{{ fmtRop(out?.drilling.rop_m_hr ?? 0, s3d.unitSystem) }}</strong>
    </div>

    <div class="kpi-card">
      <span class="kpi-lbl">{{ t("kpi.mwEcd") }}</span>
      <strong class="kpi-val mono">
        {{ fmtMw(st?.mud_weight_sg ?? 1.08, s3d.unitSystem) }} / {{ fmtMw(out?.hydraulics.ecd_sg ?? st?.mud_weight_sg ?? 1.08, s3d.unitSystem) }}
      </strong>
    </div>

    <div class="kpi-card" :class="{ warn: st?.pipe_washout_active || st?.pack_off_active }">
      <span class="kpi-lbl">{{ t("kpi.spp") }}</span>
      <strong class="kpi-val mono">{{ fmtPressure(out?.hydraulics.standpipe_pressure_bar ?? 0, s3d.unitSystem, 1) }}</strong>
    </div>

    <div class="kpi-card" :class="{ warn: st?.salt_creep_active }">
      <span class="kpi-lbl">{{ t("kpi.wobTorque") }}</span>
      <strong class="kpi-val mono">
        {{ fmtWeight(st?.wob_tons ?? 0, s3d.unitSystem) }} / {{ out?.drilling.surface_torque_kn_m.toFixed(1) ?? "0.0" }} kN·m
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
      <strong class="kpi-val mono">{{ fmtPressure(out?.hydraulics.standpipe_pressure_bar ?? 0, s3d.unitSystem, 1) }}</strong>
    </div>

    <div class="kpi-card" :class="{ warn: (st?.sidpp_bar ?? 0) > 1 }">
      <span class="kpi-lbl">SIDPP</span>
      <strong class="kpi-val mono">{{ fmtPressure(st?.sidpp_bar ?? 0, s3d.unitSystem, 1) }}</strong>
    </div>

    <div class="kpi-card" :class="{ danger: st && st.last_casing_shoe_m > 0 && st.sicp_bar > st.maasp_bar }">
      <span class="kpi-lbl">SICP</span>
      <strong class="kpi-val mono">{{ fmtPressure(st?.sicp_bar ?? 0, s3d.unitSystem, 1) }}</strong>
    </div>

    <div class="kpi-card" :class="{ danger: bhpUnderbalanced, safe: bhpBalanced }">
      <span class="kpi-lbl">{{ t("kpi.bhp") }} <small v-if="ppBar > 0" class="mono">(Pp {{ ppBar.toFixed(0) }})</small></span>
      <strong class="kpi-val mono">{{ fmtPressure(st?.bhp_bar ?? 0, s3d.unitSystem, 1) }}</strong>
    </div>

    <div class="kpi-card" :class="{ danger: (st?.pit_gain_m3 ?? 0) > 0.3 }">
      <span class="kpi-lbl">{{ t("kpi.pitGain") }}</span>
      <strong class="kpi-val mono">{{ fmtVolume(st?.pit_gain_m3 ?? 0, s3d.unitSystem) }}</strong>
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
  gap: 0;
  padding: 0;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

@media (max-width: 1366px) {
  .kpi-card {
    padding: 5px 9px;
  }

  .kpi-val {
    font-size: 0.92rem;
  }
}

@media (max-width: 1100px) {
  .kpi-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .kpi-card {
    border-bottom: 1px solid var(--border-subtle);
  }
}

@media (max-width: 680px) {
  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  min-width: 0;
  background: transparent;
  border: none;
  border-inline-end: 1px solid var(--border-subtle);
  border-radius: 0;
  padding: 6px 12px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.kpi-card:last-child {
  border-inline-end: none;
}

.kpi-card.warn {
  background: rgba(245, 158, 11, 0.08);
  box-shadow: inset 0 -2px 0 var(--oil-gold);
}

.kpi-card.danger {
  background: rgba(239, 68, 68, 0.12);
  box-shadow: inset 0 -2px 0 var(--gas-red);
}

.kpi-card.safe {
  background: rgba(34, 197, 94, 0.08);
  box-shadow: inset 0 -2px 0 var(--safe-emerald);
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
