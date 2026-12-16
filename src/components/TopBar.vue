<script setup lang="ts">
import { computed } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

const { state, currentFormation } = useSimulatorStore();

const statusBadge = computed(() => {
  const wc = state.telemetry?.well_control;
  if (!wc) return { cls: "badge-cyan", textAr: "جاري الاتصال...", textEn: "Connecting" };
  switch (wc.status) {
    case "safe":
      return { cls: "badge-safe", textAr: "البئر آمن", textEn: "SAFE WINDOW" };
    case "narrow_margin_warning":
      return { cls: "badge-warn", textAr: "نافذة ضيقة", textEn: "NARROW MARGIN" };
    case "kick_alert":
      return { cls: "badge-danger", textAr: "إنذار تدفق غازي!", textEn: "KICK ALERT" };
    case "lost_circulation_alert":
      return { cls: "badge-danger", textAr: "فقدان سائل الحفر!", textEn: "LOST CIRC" };
  }
});
</script>

<template>
  <header class="topbar">
    <div class="brand">
      <div class="brand-icon">🛢️</div>
      <div>
        <h1 class="brand-title">محاكي حفر الآبار — حاسي مسعود</h1>
        <p class="brand-sub ltr-inline">Hassi Messaoud Well Drilling Simulator &amp; Field Inspector</p>
      </div>
    </div>

    <div class="topbar-telemetry">
      <div v-if="currentFormation" class="formation-pill">
        <span class="pill-dot" :style="{ backgroundColor: currentFormation.color_hex }"></span>
        <span>{{ currentFormation.name_ar }}</span>
        <span class="mono pill-depth">{{ state.params.tvd_m.toFixed(0) }} m</span>
      </div>

      <div v-if="state.telemetry" class="quick-metrics">
        <div class="qm-item">
          <span class="qm-lbl">MW</span>
          <span class="qm-val mono">{{ state.params.mud_weight_sg.toFixed(2) }}</span>
        </div>
        <div class="qm-item">
          <span class="qm-lbl">ECD</span>
          <span class="qm-val mono">{{ state.telemetry.hydraulics.ecd_sg.toFixed(2) }}</span>
        </div>
        <div class="qm-item">
          <span class="qm-lbl">SPP</span>
          <span class="qm-val mono">{{ state.telemetry.hydraulics.standpipe_pressure_bar.toFixed(0) }} bar</span>
        </div>
        <div class="qm-item">
          <span class="qm-lbl">ROP</span>
          <span class="qm-val mono">{{ state.telemetry.drilling.rop_m_hr.toFixed(1) }} m/h</span>
        </div>
      </div>

      <span class="badge" :class="statusBadge.cls">
        <span>●</span>
        <span>{{ statusBadge.textAr }}</span>
        <span class="mono">({{ statusBadge.textEn }})</span>
      </span>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  height: 62px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(234, 88, 12, 0.2));
  border: 1px solid var(--border-strong);
  display: grid;
  place-items: center;
  font-size: 1.25rem;
}

.brand-title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-primary);
}

.brand-sub {
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.topbar-telemetry {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.formation-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 0.8rem;
}

.pill-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.pill-depth {
  color: var(--oil-gold);
  font-weight: 700;
}

.quick-metrics {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  padding: 4px 12px;
  border-radius: 8px;
}

.qm-item {
  display: flex;
  align-items: baseline;
  gap: 5px;
  font-size: 0.78rem;
}

.qm-lbl {
  color: var(--text-muted);
  font-weight: 600;
}

.qm-val {
  color: var(--text-primary);
  font-weight: 700;
}
</style>
