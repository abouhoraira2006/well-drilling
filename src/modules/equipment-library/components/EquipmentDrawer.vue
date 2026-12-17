<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useSimulatorStore } from "../../../stores/simulatorStore";
import EquipmentSchematic from "./EquipmentSchematic.vue";

const { t, locale } = useI18n();

const {
  state,
  selectedEquipment,
  closeEquipmentDrawer,
  getTelemetryItemsForKeys,
} = useSimulatorStore();

const liveTelemetry = computed(() => {
  if (!selectedEquipment.value) return [];
  return getTelemetryItemsForKeys(selectedEquipment.value.telemetry_keys);
});
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer-fade">
      <div
        v-if="state.drawerOpen && selectedEquipment"
        class="drawer-backdrop"
        @click.self="closeEquipmentDrawer"
      >
        <aside class="drawer-panel" role="dialog" aria-modal="true">
          <!-- Header -->
          <header class="drawer-header">
            <div>
              <div class="drawer-badges">
                <span class="badge badge-gold">
                  {{ selectedEquipment.category_label_ar }} | {{ selectedEquipment.category_label_en }}
                </span>
                <span class="badge badge-cyan mono">
                  {{ selectedEquipment.api_standard }}
                </span>
              </div>
              <h2 class="drawer-title-ar">{{ locale === 'ar' ? selectedEquipment.name_ar : selectedEquipment.name_en }}</h2>
            </div>
            <button
              class="close-btn"
              :title="t('eqInspector.close')"
              @click="closeEquipmentDrawer"
            >
              ✕
            </button>
          </header>

          <div class="drawer-body">
            <!-- Vector Schematic -->
            <EquipmentSchematic :equipment="selectedEquipment" />

            <!-- Live Operating Telemetry -->
            <section v-if="liveTelemetry.length" class="drawer-section">
              <h3 class="section-heading">
                <span>{{ t("eqInspector.liveTel") }}</span>
              </h3>
              <div class="telemetry-grid">
                <div
                  v-for="item in liveTelemetry"
                  :key="item.key"
                  class="telemetry-card"
                  :class="item.accent ? `accent-${item.accent}` : ''"
                >
                  <div class="tel-label">{{ locale === 'ar' ? item.labelAr : item.labelEn }}</div>
                  <div class="tel-val mono">
                    {{ item.value }} <span class="tel-unit">{{ item.unit }}</span>
                  </div>
                </div>
              </div>
            </section>

            <!-- Technical Specifications -->
            <section class="drawer-section">
              <h3 class="section-heading">
                <span>{{ t("eqInspector.techSpecs") }}</span>
              </h3>
              <div class="specs-table">
                <div class="spec-row">
                  <span class="spec-key">{{ t("eqInspector.model") }}</span>
                  <span class="spec-val ltr-inline">{{ selectedEquipment.model_type }}</span>
                </div>
                <div class="spec-row">
                  <span class="spec-key">{{ t("eqInspector.pressure") }}</span>
                  <span class="spec-val mono">{{ selectedEquipment.pressure_rating }}</span>
                </div>
                <div class="spec-row">
                  <span class="spec-key">{{ t("eqInspector.dimensions") }}</span>
                  <span class="spec-val ltr-inline">{{ selectedEquipment.dimensions_capacity }}</span>
                </div>
                <div class="spec-row">
                  <span class="spec-key">{{ t("eqInspector.power") }}</span>
                  <span class="spec-val mono">{{ selectedEquipment.power_rating }}</span>
                </div>
                <div v-if="selectedEquipment.separation_microns" class="spec-row">
                  <span class="spec-key">{{ t("eqInspector.particleCut") }}</span>
                  <span class="spec-val mono">{{ selectedEquipment.separation_microns }}</span>
                </div>
              </div>
            </section>

            <!-- Operational Function & Field Notes -->
            <section class="drawer-section">
              <h3 class="section-heading">
                <span>الوظيفة التشغيلية</span>
                <span class="en-sub">Operational Function</span>
              </h3>
              <div class="notes-card">
                <p class="note-ar">{{ selectedEquipment.function_ar }}</p>
                <p class="note-en ltr-inline">{{ selectedEquipment.function_en }}</p>
              </div>
            </section>

            <!-- Safety & Maintenance Checks -->
            <section class="drawer-section">
              <h3 class="section-heading safety-title">
                <span>فحوصات السلامة والصيانة الميدانية</span>
                <span class="en-sub">Field Safety & Maintenance</span>
              </h3>
              <div class="safety-card">
                <p class="note-ar">{{ selectedEquipment.safety_checks_ar }}</p>
                <p class="note-en ltr-inline">{{ selectedEquipment.safety_checks_en }}</p>
              </div>
            </section>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(4px);
  z-index: 50;
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: min(500px, 92vw);
  height: 100%;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-strong);
  display: flex;
  flex-direction: column;
  box-shadow: 12px 0 40px rgba(0, 0, 0, 0.6);
}

.drawer-header {
  padding: 18px 20px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.drawer-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.drawer-title-ar {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--text-primary);
}

.drawer-title-en {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-top: 2px;
}

.close-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  width: 34px;
  height: 34px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  flex-shrink: 0;
  transition: border-color 0.2s, color 0.2s;
}

.close-btn:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.drawer-body {
  padding: 18px 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.drawer-section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.9rem;
  color: var(--oil-gold);
  border-bottom: 1px solid var(--border-subtle);
  padding-bottom: 6px;
}

.en-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-weight: 500;
}

.telemetry-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.telemetry-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 10px 12px;
}

.telemetry-card.accent-gold {
  border-color: rgba(245, 158, 11, 0.4);
}
.telemetry-card.accent-warn {
  border-color: rgba(234, 88, 12, 0.5);
}
.telemetry-card.accent-danger {
  border-color: rgba(239, 68, 68, 0.65);
  background: rgba(239, 68, 68, 0.08);
}

.tel-label {
  font-size: 0.78rem;
  color: var(--text-primary);
  font-weight: 600;
}

.tel-label-en {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.tel-val {
  margin-top: 6px;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.tel-unit {
  font-size: 0.75rem;
  color: var(--text-secondary);
  font-weight: 400;
}

.specs-table {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  overflow: hidden;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.82rem;
}

.spec-row:last-child {
  border-bottom: none;
}

.spec-key {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.spec-val {
  color: var(--text-primary);
  text-align: left;
  font-weight: 500;
}

.notes-card,
.safety-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.safety-title {
  color: var(--safety-orange);
}

.safety-card {
  border-color: rgba(234, 88, 12, 0.35);
  background: rgba(234, 88, 12, 0.06);
}

.note-ar {
  font-size: 0.86rem;
  line-height: 1.6;
  color: var(--text-primary);
}

.note-en {
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 0.2s ease;
}

.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}
</style>
