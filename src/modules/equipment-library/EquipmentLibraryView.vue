<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Box, RotateCcw, RefreshCw, Search } from "lucide-vue-next";
import PetroleumIcon, { type PetroleumIconName } from "../../components/icons/PetroleumIcon.vue";
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_CATEGORIES,
  type EquipmentCatalogItem,
} from "./catalog";
import { EquipmentViewer3D } from "./EquipmentViewer3D";

function getEquipmentIcon(item: EquipmentCatalogItem): PetroleumIconName {
  switch (item.modelKey) {
    case "pdc_bit":
      return "tricone-bit";
    case "bop_stack":
      return "bop-stack";
    case "mud_pump":
      return "mud-pump" in {} ? "pump-spm" : "pump-spm";
    case "shale_shaker":
      return "shale-shaker";
    case "mud_pits":
      return "mud-pits";
    case "choke_manifold":
      return "choke-manifold";
    case "top_drive":
      return "top-drive";
    default:
      return "pipe-stand";
  }
}

const { t } = useI18n();

const searchQuery = ref("");
const activeCategory = ref<string>("ALL");
const selectedItem = ref<EquipmentCatalogItem>(EQUIPMENT_CATALOG[0]);
const selectedSubtypeId = ref<string>(EQUIPMENT_CATALOG[0].subtypes[0]?.id ?? "");
const autoRotate = ref(true);

const canvasHost = ref<HTMLElement | null>(null);
let viewer: EquipmentViewer3D | null = null;

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return EQUIPMENT_CATALOG.filter((item) => {
    const matchCat =
      activeCategory.value === "ALL" || item.category === activeCategory.value;
    if (!matchCat) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });
});

const activeModelKey = computed(() => {
  if (selectedItem.value.subtypes.length > 0) {
    const sub = selectedItem.value.subtypes.find(
      (s) => s.id === selectedSubtypeId.value
    );
    if (sub) return sub.modelKey;
  }
  return selectedItem.value.modelKey;
});

function selectItem(item: EquipmentCatalogItem) {
  selectedItem.value = item;
  selectedSubtypeId.value = item.subtypes[0]?.id ?? "";
}

watch(activeModelKey, (key) => {
  viewer?.setModel(key);
});

watch(autoRotate, (val) => {
  if (viewer) viewer.autoRotate = val;
});

onMounted(() => {
  if (canvasHost.value) {
    viewer = new EquipmentViewer3D(canvasHost.value);
    viewer.autoRotate = autoRotate.value;
    viewer.setModel(activeModelKey.value);
  }
});

onBeforeUnmount(() => {
  viewer?.dispose();
  viewer = null;
});
</script>

<template>
  <section class="eqlib-page">
    <!-- Left Catalog List -->
    <aside class="eqlib-sidebar">
      <div class="eqlib-head">
        <h2>{{ t("equipmentLib.title") }}</h2>
        <p>{{ t("equipmentLib.subtitle") }}</p>
      </div>

      <div class="search-box">
        <Search :size="15" class="search-ico" />
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="t('equipmentLib.searchPlaceholder')"
        />
      </div>

      <div class="cat-pills">
        <button
          class="cat-pill"
          :class="{ active: activeCategory === 'ALL' }"
          @click="activeCategory = 'ALL'"
        >
          {{ t("equipmentLib.allCategories") }}
        </button>
        <button
          v-for="cat in EQUIPMENT_CATEGORIES"
          :key="cat"
          class="cat-pill ltr-inline"
          :class="{ active: activeCategory === cat }"
          @click="activeCategory = cat"
        >
          {{ cat }}
        </button>
      </div>

      <div class="eqlib-list">
        <button
          v-for="item in filteredItems"
          :key="item.id"
          class="eqlib-item"
          :class="{ active: selectedItem.id === item.id }"
          @click="selectItem(item)"
        >
          <div class="item-top">
            <span class="item-ico-wrap">
              <PetroleumIcon :name="getEquipmentIcon(item)" :size="15" />
            </span>
            <strong class="ltr-inline">{{ item.name }}</strong>
            <span v-if="item.modelKey" class="badge-3d mono">3D</span>
          </div>
          <span class="item-cat ltr-inline">{{ item.category }}</span>
        </button>
      </div>
    </aside>

    <!-- Right 3D Viewer & Specs -->
    <div class="eqlib-main">
      <div class="viewer-card">
        <div class="viewer-toolbar">
          <div class="vt-title ltr-inline">
            <Box :size="16" class="vt-ico" />
            <strong>{{ selectedItem.name }}</strong>
          </div>
          <div class="vt-actions">
            <button
              class="vt-btn"
              :class="{ active: autoRotate }"
              @click="autoRotate = !autoRotate"
            >
              <RefreshCw :size="14" />
              <span>{{ t("equipmentLib.autoRotate") }}</span>
            </button>
            <button class="vt-btn" @click="viewer?.resetView()">
              <RotateCcw :size="14" />
              <span>{{ t("equipmentLib.resetView") }}</span>
            </button>
          </div>
        </div>

        <div class="viewer-stage">
          <div ref="canvasHost" class="canvas-host"></div>
          <div v-if="!activeModelKey" class="no3d-overlay">
            <Box :size="36" />
            <p>{{ t("equipmentLib.no3dNote") }}</p>
          </div>
        </div>
      </div>

      <!-- Details & Subtypes -->
      <div class="details-grid">
        <div class="detail-card">
          <h3>{{ t("equipmentLib.specsTitle") }}</h3>
          <p class="item-desc ltr-inline">{{ selectedItem.description }}</p>

          <div class="specs-table">
            <div
              v-for="(val, key) in selectedItem.specs"
              :key="key"
              class="spec-row"
            >
              <span class="spec-k ltr-inline">{{ key }}</span>
              <strong class="spec-v mono ltr-inline">{{ val }}</strong>
            </div>
          </div>
        </div>

        <div v-if="selectedItem.subtypes.length" class="detail-card">
          <h3>{{ t("equipmentLib.subtypesTitle") }}</h3>
          <div class="subtypes-list">
            <button
              v-for="sub in selectedItem.subtypes"
              :key="sub.id"
              class="subtype-btn"
              :class="{ active: selectedSubtypeId === sub.id }"
              @click="selectedSubtypeId = sub.id"
            >
              <div class="sub-top">
                <strong class="ltr-inline">{{ sub.name }}</strong>
                <span v-if="sub.modelKey" class="badge-3d mono">3D</span>
              </div>
              <p class="ltr-inline">{{ sub.note }}</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.eqlib-page {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-columns: clamp(240px, 24vw, 320px) minmax(0, 1fr);
  gap: 14px;
  padding: 14px;
  background: var(--bg-app);
  overflow: hidden;
}

@media (max-width: 1366px) {
  .eqlib-page {
    gap: 10px;
    padding: 10px;
  }
}

@media (max-width: 960px) {
  .eqlib-page {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}

.eqlib-sidebar {
  min-width: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  overflow-y: auto;
}

.eqlib-head h2 {
  font-size: 0.98rem;
  color: var(--text-primary);
}

.eqlib-head p {
  font-size: 0.74rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 7px 10px;
}

.search-ico {
  color: var(--text-muted);
}

.search-box input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 0.78rem;
  outline: none;
}

.cat-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.cat-pill {
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 0.68rem;
  font-weight: 700;
  cursor: pointer;
}

.cat-pill.active {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.14);
}

.eqlib-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.eqlib-item {
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 9px 11px;
  text-align: right;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.eqlib-item.active {
  border-color: var(--accent-gold);
  background: var(--bg-panel-elevated);
}

.item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.item-top strong {
  font-size: 0.78rem;
  color: var(--text-primary);
}

.item-cat {
  font-size: 0.68rem;
  color: var(--text-muted);
}

.badge-3d {
  font-size: 0.64rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(6, 182, 212, 0.16);
  color: var(--status-info);
  border: 1px solid rgba(6, 182, 212, 0.4);
}

.eqlib-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  overflow-y: auto;
}

.viewer-card {
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 340px;
  flex: 1;
}

.viewer-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
}

.vt-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.86rem;
  color: var(--text-primary);
}

.vt-ico {
  color: var(--accent-gold);
}

.vt-actions {
  display: flex;
  gap: 8px;
}

.vt-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: var(--bg-control);
  color: var(--text-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  padding: 5px 10px;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.vt-btn.active,
.vt-btn:hover {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
}

.viewer-stage {
  position: relative;
  flex: 1;
  min-height: 290px;
}

.canvas-host {
  width: 100%;
  height: 100%;
}

.no3d-overlay {
  position: absolute;
  inset: 0;
  background: rgba(11, 17, 32, 0.88);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-muted);
  padding: 20px;
  text-align: center;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
  gap: 12px;
}

.detail-card {
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 14px 16px;
}

.detail-card h3 {
  font-size: 0.86rem;
  color: var(--accent-gold);
  margin-bottom: 8px;
}

.item-desc {
  font-size: 0.78rem;
  color: var(--text-secondary);
  line-height: 1.55;
  margin-bottom: 12px;
}

.specs-table {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.spec-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  font-size: 0.74rem;
}

.spec-k {
  color: var(--text-muted);
}

.spec-v {
  color: var(--text-primary);
}

.subtypes-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.subtype-btn {
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 9px 11px;
  text-align: left;
  cursor: pointer;
}

.subtype-btn.active {
  border-color: var(--accent-gold);
  background: var(--bg-panel-elevated);
}

.sub-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.sub-top strong {
  font-size: 0.78rem;
  color: var(--text-primary);
}

.subtype-btn p {
  font-size: 0.72rem;
  color: var(--text-muted);
  line-height: 1.45;
}
</style>
