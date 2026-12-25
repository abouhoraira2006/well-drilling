<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { ShieldCheck } from "lucide-vue-next";
import type { EquipmentManifestEntry } from "../../../types/equipmentManifest";

const props = defineProps<{
  entry: EquipmentManifestEntry;
}>();

const { t } = useI18n();

interface MetricRow {
  labelKey: string;
  value: string;
}

const metrics = computed<MetricRow[]>(() => {
  const p = props.entry.physics;
  const rows: MetricRow[] = [];

  if (p.maxWorkingPressurePsi !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxWorkingPressure",
      value: `${p.maxWorkingPressurePsi.toLocaleString()} psi`,
    });
  }
  if (p.maxDifferentialPressurePsi !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxDifferentialPressure",
      value: `${p.maxDifferentialPressurePsi.toLocaleString()} psi`,
    });
  }
  if (p.yieldStrengthPsi !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.yieldStrength",
      value: `${p.yieldStrengthPsi.toLocaleString()} psi`,
    });
  }
  if (p.massKg !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.mass",
      value: `${p.massKg.toLocaleString()} kg`,
    });
  }
  if (p.boreDiameterIn !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.boreDiameter",
      value: `${p.boreDiameterIn}"`,
    });
  }
  if (p.odIn !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.od",
      value: `${p.odIn}"`,
    });
  }
  if (p.idIn !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.id",
      value: `${p.idIn}"`,
    });
  }
  if (p.bitDiameterIn !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.bitDiameter",
      value: `${p.bitDiameterIn}"`,
    });
  }
  if (p.maxTemperatureC !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxTemp",
      value: `${p.maxTemperatureC} °C`,
    });
  }
  if (p.maxTensileLoadKips !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxTensile",
      value: `${p.maxTensileLoadKips.toLocaleString()} kips`,
    });
  }
  if (p.maxWobKips !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxWob",
      value: `${p.maxWobKips} kips`,
    });
  }
  if (p.maxRpm !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxRpm",
      value: `${p.maxRpm} RPM`,
    });
  }
  if (p.maxTorqueFtLbs !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.maxTorque",
      value: `${p.maxTorqueFtLbs.toLocaleString()} ft·lbf`,
    });
  }
  if (p.settingForceLbs !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.settingForce",
      value: `${p.settingForceLbs.toLocaleString()} lbf`,
    });
  }
  if (p.shiftingForceLbs !== undefined) {
    rows.push({
      labelKey: "equipmentLib.manifest.shiftingForce",
      value: `${p.shiftingForceLbs.toLocaleString()} lbf`,
    });
  }
  return rows;
});

const operatingLimitEntries = computed<Array<{ key: string; value: string }>>(() => {
  const limits = props.entry.physics.operatingLimits;
  if (!limits) return [];
  return Object.entries(limits).map(([key, val]) => ({
    key: key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
    value: String(val),
  }));
});
</script>

<template>
  <div class="manifest-card">
    <div class="manifest-head">
      <div class="manifest-title-row">
        <ShieldCheck :size="13" class="manifest-ico" />
        <span class="manifest-title">{{ t("equipmentLib.manifest.title") }}</span>
      </div>
      <span class="manifest-badge mono">GLB</span>
    </div>

    <div class="manifest-dims mono">
      <span>W {{ entry.scaleMeters.width.toFixed(2) }} m</span>
      <span>×</span>
      <span>H {{ entry.scaleMeters.height.toFixed(2) }} m</span>
      <span>×</span>
      <span>D {{ entry.scaleMeters.depth.toFixed(2) }} m</span>
    </div>

    <div v-if="metrics.length" class="manifest-grid">
      <div v-for="m in metrics" :key="m.labelKey" class="manifest-cell">
        <span class="manifest-k" dir="auto">{{ t(m.labelKey) }}</span>
        <strong class="manifest-v mono ltr-inline">{{ m.value }}</strong>
      </div>
    </div>

    <div v-if="operatingLimitEntries.length" class="manifest-limits">
      <span class="limits-heading">{{ t("equipmentLib.manifest.operatingLimits") }}</span>
      <div v-for="lim in operatingLimitEntries" :key="lim.key" class="limit-row">
        <span class="limit-k">{{ lim.key }}</span>
        <strong class="limit-v mono">{{ lim.value }}</strong>
      </div>
    </div>

    <p v-if="entry.physics.materialGrade" class="manifest-grade" dir="auto">
      <strong>{{ t("equipmentLib.manifest.material") }}:</strong>
      {{ entry.physics.materialGrade }}
    </p>
    <p v-if="entry.physics.confidence" class="manifest-conf" dir="auto">
      {{ entry.physics.confidence }}
    </p>
  </div>
</template>

<style scoped>
.manifest-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  border-inline-start: 2px solid var(--accent-cyan, #06b6d4);
}

.manifest-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.manifest-title-row {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.manifest-ico {
  color: var(--accent-cyan, #06b6d4);
  flex: 0 0 auto;
}

.manifest-title {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--text-primary);
}

.manifest-badge {
  font-size: 0.6rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  color: var(--accent-cyan, #06b6d4);
  background: rgba(6, 182, 212, 0.12);
  border: 1px solid rgba(6, 182, 212, 0.35);
}

.manifest-dims {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.66rem;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.manifest-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}

.manifest-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 5px 7px;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  min-width: 0;
}

.manifest-k {
  font-size: 0.6rem;
  color: var(--text-muted);
  line-height: 1.25;
}

.manifest-v {
  font-size: 0.7rem;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.manifest-limits {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-top: 4px;
  border-top: 1px solid var(--border-subtle);
}

.limits-heading {
  font-size: 0.6rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
}

.limit-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.66rem;
}

.limit-k {
  color: var(--text-secondary);
}

.limit-v {
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.manifest-grade,
.manifest-conf {
  margin: 0;
  font-size: 0.62rem;
  line-height: 1.4;
  color: var(--text-muted);
}
</style>
