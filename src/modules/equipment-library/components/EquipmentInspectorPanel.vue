<script setup lang="ts">
import { useI18n } from "vue-i18n";
import { ChevronDown, ChevronLeft, ChevronRight, Cuboid, X } from "lucide-vue-next";
import type {
  EquipmentCatalogItem,
  EquipmentSpecRow,
  EquipmentSubtype,
} from "../catalog";
import type { InspectorTab } from "../catalogDisplay";
import type { ViewerPartInfo } from "../EquipmentViewer3D";
import type { EquipmentManifestEntry } from "../../../types/equipmentManifest";
import EquipmentPhysicsSpecsCard from "./EquipmentPhysicsSpecsCard.vue";

defineProps<{
  width: number;
  inspectorTab: InspectorTab;
  selectedItem: EquipmentCatalogItem;
  activeSubtype: EquipmentSubtype | null;
  subtypeName: (sub: EquipmentSubtype) => string;
  subtypeNote: (sub: EquipmentSubtype) => string;
  confidenceText: string | null;
  locationRow: EquipmentSpecRow | null;
  quickSpecRows: EquipmentSpecRow[];
  detailSpecRows: EquipmentSpecRow[];
  itemDescription: (item: EquipmentCatalogItem) => string;
  formatSpecRow: (row: EquipmentSpecRow) => string;
  viewMode: "3d" | "2d";
  modelParts: ViewerPartInfo[];
  selectedPart: ViewerPartInfo | null;
  detailsAccordionOpen: boolean;
  isRtl: boolean;
  manifestEntry?: EquipmentManifestEntry | null;
}>();

const emit = defineEmits<{
  (event: "close"): void;
  (event: "toggleAccordion"): void;
  (event: "selectStructurePart", part: ViewerPartInfo): void;
}>();

const { t } = useI18n();
</script>

<template>
  <aside
    class="inspector-pane"
    :style="{ '--inspector-width': `${width}px` }"
  >
    <div class="inspector-header">
      <span class="inspector-title">
        {{
          inspectorTab === "specs"
            ? t("equipmentLib.tabSpecs")
            : t("equipmentLib.tabStructure")
        }}
      </span>
      <div class="inspector-head-right">
        <span
          v-if="inspectorTab === 'structure' && modelParts.length"
          class="explorer-count mono"
        >
          {{ modelParts.length }}
        </span>
        <button
          type="button"
          class="bc-close"
          :title="t('equipmentLib.hideInspector')"
          :aria-label="t('equipmentLib.hideInspector')"
          draggable="false"
          @click="emit('close')"
        >
          <X :size="14" />
        </button>
      </div>
    </div>

    <div class="inspector-body">
      <!-- Tab 1: Lightweight Scannable Specifications -->
      <div v-if="inspectorTab === 'specs'" class="specs-stack">
        <!-- Confidence Badge inside scrollable body (prevents header truncation) -->
        <div v-if="confidenceText" class="confidence-banner">
          <span class="confidence-pill">{{ confidenceText }}</span>
        </div>

        <!-- Manifest Physical Ratings Card (for integrated Blender .glb models) -->
        <EquipmentPhysicsSpecsCard v-if="manifestEntry" :entry="manifestEntry" />

        <!-- Compact Active Variant Summary (no duplicate variant cards) -->
        <div v-if="activeSubtype" class="active-variant-summary">
          <span class="avs-label">{{
            t("equipmentLib.activeVariantLabel")
          }}</span>
          <strong
            class="avs-name"
            :dir="activeSubtype.nameKey ? 'auto' : undefined"
          >
            {{ subtypeName(activeSubtype) }}
          </strong>
          <p
            class="avs-note"
            :dir="activeSubtype.noteKey ? 'auto' : undefined"
          >
            {{ subtypeNote(activeSubtype) }}
          </p>
        </div>

        <!-- Full-Width Location Row (keeps 2-column grid strictly numeric & symmetrical) -->
        <div v-if="locationRow" class="location-card">
          <span class="quick-spec-k" dir="auto">{{
            t(locationRow.keyKey)
          }}</span>
          <strong class="location-v" dir="auto">
            {{ formatSpecRow(locationRow) }}
          </strong>
        </div>

        <!-- 2-Column Scannable Numeric Specs Grid -->
        <div v-if="quickSpecRows.length" class="quick-specs-grid">
          <div
            v-for="row in quickSpecRows"
            :key="row.keyKey"
            class="quick-spec-card"
          >
            <span class="quick-spec-k" dir="auto">{{ t(row.keyKey) }}</span>
            <strong class="quick-spec-v mono" dir="auto">
              {{ formatSpecRow(row) }}
            </strong>
          </div>
        </div>
        <div v-else class="quick-specs-grid">
          <div
            v-for="(val, key) in selectedItem.specs"
            :key="key"
            class="quick-spec-card"
          >
            <span class="quick-spec-k ltr-inline">{{ key }}</span>
            <strong class="quick-spec-v mono ltr-inline">{{ val }}</strong>
          </div>
        </div>

        <!-- Collapsible Accordion for Long Text / Notes (collapsed by default) -->
        <div class="details-accordion">
          <button
            type="button"
            class="accordion-trigger"
            :aria-expanded="detailsAccordionOpen"
            draggable="false"
            @click="emit('toggleAccordion')"
          >
            <ChevronDown
              v-if="detailsAccordionOpen"
              :size="13"
              class="folder-chev"
            />
            <ChevronLeft v-else-if="isRtl" :size="13" class="folder-chev" />
            <ChevronRight v-else :size="13" class="folder-chev" />
            <span>{{ t("equipmentLib.detailsAccordion") }}</span>
          </button>

          <div v-if="detailsAccordionOpen" class="accordion-body">
            <p
              class="item-desc"
              :class="{ 'ltr-inline': !selectedItem.descriptionKey }"
              :dir="selectedItem.descriptionKey ? 'auto' : undefined"
            >
              {{ itemDescription(selectedItem) }}
            </p>

            <div v-if="detailSpecRows.length" class="detail-rows">
              <div
                v-for="row in detailSpecRows"
                :key="row.keyKey"
                class="detail-row"
              >
                <span class="detail-row-k" dir="auto">{{ t(row.keyKey) }}</span>
                <span class="detail-row-v" dir="auto">{{
                  formatSpecRow(row)
                }}</span>
              </div>
            </div>

            <p
              v-if="selectedItem.sourceKey || selectedItem.sourceLabel"
              class="source-note"
              dir="auto"
            >
              <strong>{{ t("equipmentLib.specRows.source") }}:</strong>
              {{
                selectedItem.sourceKey
                  ? t(selectedItem.sourceKey)
                  : selectedItem.sourceLabel
              }}
            </p>
          </div>
        </div>
      </div>

      <!-- Tab 2: Full-Height Parts Structure -->
      <div v-else class="structure-stack">
        <div v-if="viewMode !== '3d'" class="structure-empty">
          {{ t("equipmentLib.noParts2dNote") }}
        </div>
        <div v-else-if="!modelParts.length" class="structure-empty">
          {{ t("equipmentLib.noPartsNote") }}
        </div>
        <div v-else class="structure-list">
          <button
            v-for="part in modelParts"
            :key="`${part.equipmentId}:${part.partId}`"
            type="button"
            class="structure-row"
            :class="{
              active:
                selectedPart?.partId === part.partId &&
                selectedPart?.equipmentId === part.equipmentId,
            }"
            draggable="false"
            @click="emit('selectStructurePart', part)"
          >
            <Cuboid :size="14" class="struct-ico" />
            <span class="struct-text">
              <span class="struct-name" dir="auto">{{ t(part.nameKey) }}</span>
              <span class="struct-role" dir="auto">{{ t(part.roleKey) }}</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.inspector-pane {
  width: var(--inspector-width, 330px);
  flex: 0 0 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-panel);
  overflow: hidden;
}

.inspector-header {
  height: 36px;
  flex: 0 0 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.inspector-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.01em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.inspector-head-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.explorer-count {
  font-size: 0.68rem;
  color: var(--text-muted);
  padding: 1px 6px;
  border-radius: var(--radius-xs);
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
}

.bc-close {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}

.bc-close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.inspector-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 10px;
}

.specs-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.confidence-banner {
  display: flex;
  flex-wrap: wrap;
}

.confidence-pill {
  font-size: 0.64rem;
  font-weight: 700;
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: var(--radius-xs);
  padding: 2px 7px;
  line-height: 1.35;
  text-align: start;
}

.active-variant-summary {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  border-inline-start: 2px solid var(--accent-gold);
  text-align: start;
}

.avs-label {
  font-size: 0.62rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
}

.avs-name {
  font-size: 0.78rem;
  color: var(--text-primary);
}

.avs-note {
  font-size: 0.68rem;
  color: var(--text-secondary);
  line-height: 1.4;
  margin: 2px 0 0;
}

.location-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 7px 9px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  text-align: start;
}

.location-v {
  font-size: 0.73rem;
  color: var(--text-primary);
  line-height: 1.4;
  user-select: text;
  -webkit-user-select: text;
}

.quick-specs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.quick-spec-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 7px 9px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  min-width: 0;
  text-align: start;
}

.quick-spec-k {
  font-size: 0.64rem;
  color: var(--text-muted);
  line-height: 1.25;
}

.quick-spec-v {
  font-size: 0.74rem;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  overflow-wrap: anywhere;
  user-select: text;
  -webkit-user-select: text;
}

.details-accordion {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-app);
  overflow: hidden;
}

.accordion-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 9px;
  border: none;
  background: var(--bg-panel-elevated);
  color: var(--text-secondary);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  text-align: start;
}

.accordion-trigger:hover {
  color: var(--text-primary);
}

.folder-chev {
  color: var(--text-muted);
  flex: 0 0 auto;
}

.accordion-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px;
  border-top: 1px solid var(--border-subtle);
}

.item-desc {
  font-size: 0.72rem;
  color: var(--text-secondary);
  line-height: 1.5;
  margin: 0;
  text-align: start;
  unicode-bidi: plaintext;
  user-select: text;
  -webkit-user-select: text;
}

.detail-rows {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.detail-row {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-top: 5px;
  border-top: 1px solid var(--border-subtle);
  text-align: start;
}

.detail-row-k {
  font-size: 0.64rem;
  font-weight: 600;
  color: var(--text-muted);
}

.detail-row-v {
  font-size: 0.72rem;
  color: var(--text-primary);
  line-height: 1.4;
  user-select: text;
  -webkit-user-select: text;
}

.source-note {
  margin: 0;
  padding: 6px 8px;
  font-size: 0.66rem;
  line-height: 1.45;
  color: var(--text-muted);
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  text-align: start;
  unicode-bidi: plaintext;
  user-select: text;
  -webkit-user-select: text;
}

.structure-stack {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.structure-empty {
  padding: 18px 8px;
  font-size: 0.74rem;
  color: var(--text-muted);
  text-align: center;
}

.structure-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.structure-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-app);
  color: var(--text-secondary);
  text-align: start;
  cursor: pointer;
}

.structure-row:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.structure-row.active {
  border-color: var(--accent-gold);
  background: var(--bg-panel-elevated);
  color: var(--text-primary);
}

.struct-ico {
  color: var(--accent-gold);
  margin-top: 2px;
  flex: 0 0 auto;
}

.struct-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.struct-name {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}

.struct-role {
  font-size: 0.68rem;
  color: var(--text-muted);
  line-height: 1.35;
}

@media (max-width: 960px) {
  .inspector-pane {
    width: 100%;
    max-height: 36vh;
    border-bottom: 1px solid var(--border-subtle);
  }
}
</style>
