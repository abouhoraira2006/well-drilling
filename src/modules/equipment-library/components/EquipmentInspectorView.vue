<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import PetroleumIcon, { type PetroleumIconName } from "../../../components/icons/PetroleumIcon.vue";
import { useSimulatorStore } from "../../../stores/simulatorStore";
import type { EquipmentCategory, EquipmentSpec } from "../../../types/physics";

function getSpecIcon(item: EquipmentSpec): PetroleumIconName {
  if (item.id.includes("bit")) return "tricone-bit";
  if (item.id.includes("shaker")) return "shale-shaker";
  if (item.id.includes("pit")) return "mud-pits";
  if (item.id.includes("pump")) return "pump-spm";
  if (item.id.includes("choke")) return "choke-manifold";
  if (item.id.includes("bop") || item.id.includes("ram") || item.id.includes("annular")) return "bop-stack";
  if (item.id.includes("drive") || item.id.includes("rotary")) return "top-drive";
  return "pipe-stand";
}

const { t, locale } = useI18n();

const {
  state,
  hoveredEquipment,
  openEquipmentDrawer,
  setHoveredEquipment,
  getTelemetryItemsForKeys,
} = useSimulatorStore();

const selectedCategory = ref<"all" | EquipmentCategory>("all");
const searchQuery = ref("");

const categories: { id: "all" | EquipmentCategory; labelAr: string; labelEn: string }[] = [
  { id: "all", labelAr: "جميع المعدات", labelEn: "All" },
  { id: "hoisting", labelAr: "نظام الرفع", labelEn: "Hoisting" },
  { id: "rotating", labelAr: "نظام التدوير", labelEn: "Rotating" },
  { id: "well_control", labelAr: "التحكم بالبئر (BOP)", labelEn: "Well Control" },
  { id: "circulation", labelAr: "الضخ والطين", labelEn: "Circulation" },
  { id: "solids_control", labelAr: "تصفية السائل", labelEn: "Solids Control" },
];

const filteredEquipment = computed<EquipmentSpec[]>(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return state.equipmentList.filter((item) => {
    const catMatch =
      selectedCategory.value === "all" || item.category === selectedCategory.value;
    if (!catMatch) return false;
    if (!q) return true;
    return (
      item.name_ar.toLowerCase().includes(q) ||
      item.name_en.toLowerCase().includes(q) ||
      item.model_type.toLowerCase().includes(q) ||
      item.api_standard.toLowerCase().includes(q)
    );
  });
});

function getCardStatus(item: EquipmentSpec): string {
  const items = getTelemetryItemsForKeys(item.telemetry_keys);
  if (!items.length) return "Standby / Ready";
  const first = items[0];
  return `Active • ${first.value} ${first.unit}`;
}
</script>

<template>
  <div class="inspector-view">
    <!-- Header & Filters -->
    <div class="view-header">
      <div>
        <h2 class="view-title">{{ t("eqInspector.title") }}</h2>
        <p class="view-desc">{{ t("eqInspector.desc") }}</p>
      </div>

      <div class="search-box">
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          :placeholder="t('eqInspector.searchPlaceholder')"
        />
      </div>
    </div>

    <!-- Category Pills -->
    <div class="category-bar">
      <button
        v-for="cat in categories"
        :key="cat.id"
        class="cat-pill"
        :class="{ active: selectedCategory === cat.id }"
        @click="selectedCategory = cat.id"
      >
        <span>{{ locale === 'ar' ? cat.labelAr : cat.labelEn }}</span>
      </button>
    </div>

    <!-- Floating Hover Tooltip Banner -->
    <div class="hover-status-bar">
      <template v-if="hoveredEquipment">
        <span class="badge badge-gold">{{ t("eqInspector.quickPreview") }}</span>
        <strong>{{ locale === 'ar' ? hoveredEquipment.name_ar : hoveredEquipment.name_en }}</strong>
        <span class="mono hover-metric">{{ getCardStatus(hoveredEquipment) }}</span>
      </template>
      <template v-else>
        <span class="text-muted">
          {{ t("eqInspector.countPrefix") }} <strong class="mono">{{ filteredEquipment.length }}</strong>
        </span>
      </template>
    </div>

    <!-- Equipment Grid -->
    <div class="equipment-grid">
      <div
        v-for="item in filteredEquipment"
        :key="item.id"
        class="eq-card"
        :class="{
          hovered: state.hoveredEquipmentId === item.id,
          selected: state.selectedEquipmentId === item.id && state.drawerOpen,
        }"
        @mouseenter="setHoveredEquipment(item.id)"
        @mouseleave="setHoveredEquipment(null)"
        @click="openEquipmentDrawer(item.id)"
      >
        <div class="eq-card-top">
          <span class="badge badge-cyan" style="display:inline-flex;align-items:center;gap:5px;">
            <PetroleumIcon :name="getSpecIcon(item)" :size="13" />
            <span>{{ locale === 'ar' ? item.category_label_ar : item.category }}</span>
          </span>
          <span class="mono eq-api">{{ item.api_standard }}</span>
        </div>

        <h3 class="eq-name-ar">{{ locale === 'ar' ? item.name_ar : item.name_en }}</h3>

        <div class="eq-model ltr-inline">{{ item.model_type }}</div>

        <div class="eq-card-footer">
          <span class="eq-live mono">{{ getCardStatus(item) }}</span>
          <span class="eq-cta">{{ t("eqInspector.inspect") }}</span>
        </div>
      </div>
    </div>

    <!-- Hassi Messaoud Stratigraphy & Casing Quick Reference -->
    <section class="geo-summary">
      <h3 class="geo-heading">{{ t("eqInspector.geoHeading") }}</h3>
      <div class="geo-grid">
        <div
          v-for="f in state.formations"
          :key="f.id"
          class="geo-chip"
        >
          <span class="geo-swatch" :style="{ backgroundColor: f.color_hex }"></span>
          <div class="geo-info">
            <div class="geo-name">{{ f.name_ar }}</div>
            <div class="geo-depth mono">{{ f.top_m }}–{{ f.bottom_m }} m • MW {{ f.recommended_mw_sg.toFixed(2) }}</div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.inspector-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  overflow-y: auto;
  padding: 20px;
}

.view-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}

.view-title {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--text-primary);
}

.view-desc {
  font-size: 0.84rem;
  color: var(--text-secondary);
  margin-top: 4px;
}

.search-box {
  min-width: 280px;
  flex: 0 1 360px;
}

.search-input {
  width: 100%;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 9px 14px;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.85rem;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: var(--oil-gold);
}

.category-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cat-pill {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 999px;
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 0.8rem;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.18s;
}

.cat-pill:hover {
  border-color: var(--oil-gold);
  color: var(--text-primary);
}

.cat-pill.active {
  background: rgba(245, 158, 11, 0.18);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}

.cat-en {
  font-size: 0.72rem;
  opacity: 0.75;
}

.hover-status-bar {
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 8px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.82rem;
  min-height: 38px;
}

.text-muted {
  color: var(--text-secondary);
}

.hover-metric {
  margin-right: auto;
  color: var(--safe-emerald);
  font-weight: 700;
}

.equipment-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
  gap: 12px;
}

.eq-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}

.eq-card:hover,
.eq-card.hovered {
  transform: translateY(-2px);
  border-color: var(--oil-gold);
  box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.3), 0 8px 20px rgba(0, 0, 0, 0.35);
}

.eq-card.selected {
  border-color: var(--info-cyan);
  background: rgba(6, 182, 212, 0.06);
}

.eq-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.eq-api {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.eq-name-ar {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--text-primary);
  margin-top: 2px;
}

.eq-name-en {
  font-size: 0.76rem;
  color: var(--text-secondary);
}

.eq-model {
  font-size: 0.74rem;
  color: var(--text-muted);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.eq-card-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.75rem;
}

.eq-live {
  color: var(--safe-emerald);
}

.eq-cta {
  color: var(--oil-gold);
  font-weight: 700;
}

.geo-summary {
  margin-top: 8px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px;
}

.geo-heading {
  font-size: 0.88rem;
  color: var(--oil-gold);
  margin-bottom: 10px;
}

.geo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
}

.geo-chip {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 8px 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.geo-swatch {
  width: 12px;
  height: 28px;
  border-radius: 4px;
  flex-shrink: 0;
}

.geo-name {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-primary);
}

.geo-depth {
  font-size: 0.7rem;
  color: var(--text-secondary);
}
</style>
