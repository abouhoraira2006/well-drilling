<script setup lang="ts">
import { useI18n } from "vue-i18n";
import {
  AlertTriangle,
  Crosshair,
  Eye,
  EyeOff,
  Info,
  Layers,
  ZoomIn,
  ZoomOut,
} from "lucide-vue-next";
import type { CompletionWellProfile } from "../../../../types/completion";
import type { UnitSystem } from "../../../../utils/units";
import { fmtPressure } from "../../../../utils/units";

defineProps<{
  showInfo: boolean;
  profile: CompletionWellProfile | null;
  zoom: number;
  unitSystem: UnitSystem;
}>();

const emit = defineEmits<{
  (event: "toggle-info"): void;
  (event: "adjust-zoom", delta: number): void;
  (event: "reset-view"): void;
}>();

const { t } = useI18n();
</script>

<template>
    <div class="schematic-header">
      <div class="schematic-heading">
        <Layers :size="14" />
        <span>{{ t("completion.schematic.title") }}</span>
        <span class="honesty-badge">
          <Info :size="11" />
          {{ t("completion.schematic.notToScale") }}
        </span>
      </div>

      <div class="header-actions">
        <div v-if="showInfo" class="well-badges">
          <span class="badge badge-cyan mono ltr-inline">
            {{ t("completion.schematic.casingId") }}:
            {{ profile ? `${profile.casing_id_mm.toFixed(1)} mm` : "—" }}
          </span>
          <span class="badge badge-gold mono ltr-inline">
            Pr: {{ profile ? fmtPressure(profile.reservoir_pressure_bar, unitSystem, 0) : "—" }}
          </span>
          <span v-if="profile?.formation_sand_risk" class="badge badge-warn">
            <AlertTriangle :size="11" />
            {{ t("completion.schematic.sandRisk") }}
          </span>
          <span v-if="profile?.requires_gas_lift" class="badge badge-cyan">
            {{ t("completion.schematic.gasLiftRequired") }}
          </span>
        </div>

        <div class="zoom-controls" role="group">
          <button
            type="button"
            class="zoom-btn info-toggle-btn"
            :class="{ active: showInfo }"
            :aria-pressed="showInfo"
            :title="t('completion.schematic.toggleInfo')"
            @click="emit('toggle-info')"
          >
            <Eye v-if="showInfo" :size="12" />
            <EyeOff v-else :size="12" />
            <span>{{ t("completion.schematic.toggleInfo") }}</span>
          </button>
          <button
            type="button"
            class="zoom-btn"
            :title="t('completion.schematic.zoomOut')"
            @click="emit('adjust-zoom', -0.15)"
          >
            <ZoomOut :size="12" />
          </button>
          <span class="zoom-readout mono ltr-inline">{{ Math.round(zoom * 100) }}%</span>
          <button
            type="button"
            class="zoom-btn"
            :title="t('completion.schematic.zoomIn')"
            @click="emit('adjust-zoom', 0.15)"
          >
            <ZoomIn :size="12" />
          </button>
          <button
            type="button"
            class="zoom-btn reset-view-btn"
            :title="t('completion.schematic.resetView')"
            @click="emit('reset-view')"
          >
            <Crosshair :size="12" />
            <span>{{ t("completion.schematic.resetView") }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Scrollable / Zoomable Engineering SVG Canvas -->
</template>

<style scoped src="./header.css"></style>
