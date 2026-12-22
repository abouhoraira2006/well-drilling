<script setup lang="ts">
import { useI18n } from "vue-i18n";
import {
  ChevronLeft,
  ChevronRight,
  Cuboid,
  Download,
  Eye,
  EyeOff,
  Layers,
  RefreshCw,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-vue-next";
import type { CompletionModelKey } from "../../../three/models/completion/types";
import type { EquipmentCatalogItem, EquipmentSubtype } from "../catalog";
import type { CameraPreset } from "../EquipmentViewer3D";

defineProps<{
  selectedItem: EquipmentCatalogItem;
  groupLabel: string;
  itemDisplayName: string;
  activeSubtype: EquipmentSubtype | null;
  selectedSubtypeId: string;
  subtypeName: (sub: EquipmentSubtype) => string;
  subtypeNote: (sub: EquipmentSubtype) => string;
  viewMode: "3d" | "2d";
  activeModelKey: string | null;
  activeCompletionModel: CompletionModelKey | null;
  hasReferenceCasing: boolean;
  showReferenceCasing: boolean;
  autoRotate: boolean;
  wireframe: boolean;
  showAnnotations: boolean;
  isRtl: boolean;
}>();

const emit = defineEmits<{
  (event: "selectSubtype", id: string): void;
  (event: "clearSelection"): void;
  (event: "setViewMode", mode: "3d" | "2d"): void;
  (event: "applyPreset", preset: CameraPreset): void;
  (event: "zoomIn"): void;
  (event: "zoomOut"): void;
  (event: "toggleReferenceCasing"): void;
  (event: "toggleAutoRotate"): void;
  (event: "toggleWireframe"): void;
  (event: "resetView"): void;
  (event: "exportSnapshot"): void;
  (event: "toggleAnnotations"): void;
}>();

const { t } = useI18n();

const cameraPresets: Array<{ id: CameraPreset; key: string }> = [
  { id: "hero", key: "equipmentLib.presetHero" },
  { id: "front", key: "equipmentLib.presetFront" },
  { id: "closeup", key: "equipmentLib.presetCloseup" },
  { id: "top", key: "equipmentLib.presetTop" },
];
</script>

<template>
  <!-- Top Breadcrumb & Quick Variant Selector Bar -->
  <div class="breadcrumb-bar">
    <div class="breadcrumb-path">
      <span class="bc-segment bc-cat">{{ groupLabel }}</span>
      <ChevronLeft v-if="isRtl" :size="13" class="bc-sep" />
      <ChevronRight v-else :size="13" class="bc-sep" />
      <strong
        class="bc-segment bc-item"
        :dir="selectedItem.nameKey ? 'auto' : undefined"
      >
        {{ itemDisplayName }}
      </strong>
      <template v-if="activeSubtype">
        <ChevronLeft v-if="isRtl" :size="13" class="bc-sep" />
        <ChevronRight v-else :size="13" class="bc-sep" />
        <span
          class="bc-segment bc-variant"
          :dir="activeSubtype.nameKey ? 'auto' : undefined"
        >
          {{ subtypeName(activeSubtype) }}
        </span>
      </template>
    </div>

    <div class="breadcrumb-actions">
      <div v-if="selectedItem.subtypes.length > 1" class="quick-variants">
        <button
          v-for="sub in selectedItem.subtypes"
          :key="sub.id"
          type="button"
          class="qv-pill"
          :class="{ active: selectedSubtypeId === sub.id }"
          :title="subtypeNote(sub)"
          draggable="false"
          @click="emit('selectSubtype', sub.id)"
        >
          <span :dir="sub.nameKey ? 'auto' : undefined">{{
            subtypeName(sub)
          }}</span>
        </button>
      </div>
      <button
        type="button"
        class="bc-close"
        :title="t('equipmentLib.closeSelection')"
        :aria-label="t('equipmentLib.closeSelection')"
        draggable="false"
        @click="emit('clearSelection')"
      >
        <X :size="14" />
      </button>
    </div>
  </div>

  <!-- Viewport Toolbar -->
  <div class="viewport-toolbar">
    <div class="tb-group">
      <div class="seg-toggle" role="group">
        <button
          type="button"
          class="seg-btn"
          :class="{ active: viewMode === '3d' }"
          :aria-pressed="viewMode === '3d'"
          draggable="false"
          @click="emit('setViewMode', '3d')"
        >
          {{ t("equipmentLib.view3d") }}
        </button>
        <button
          type="button"
          class="seg-btn"
          :class="{ active: viewMode === '2d' }"
          :aria-pressed="viewMode === '2d'"
          draggable="false"
          @click="emit('setViewMode', '2d')"
        >
          {{ t("equipmentLib.view2d") }}
        </button>
      </div>

      <template v-if="viewMode === '3d' && activeModelKey">
        <span class="tb-sep" />
        <button
          v-for="preset in cameraPresets"
          :key="preset.id"
          type="button"
          class="tb-btn"
          draggable="false"
          @click="emit('applyPreset', preset.id)"
        >
          {{ t(preset.key) }}
        </button>
      </template>
    </div>

    <div class="tb-group">
      <template v-if="viewMode === '3d' && activeModelKey">
        <button
          type="button"
          class="tb-btn icon-only"
          :title="t('equipmentLib.zoomIn')"
          :aria-label="t('equipmentLib.zoomIn')"
          draggable="false"
          @click="emit('zoomIn')"
        >
          <ZoomIn :size="14" />
        </button>
        <button
          type="button"
          class="tb-btn icon-only"
          :title="t('equipmentLib.zoomOut')"
          :aria-label="t('equipmentLib.zoomOut')"
          draggable="false"
          @click="emit('zoomOut')"
        >
          <ZoomOut :size="14" />
        </button>
        <span class="tb-sep" />
        <button
          v-if="hasReferenceCasing"
          type="button"
          class="tb-btn"
          :class="{ active: !showReferenceCasing }"
          :aria-pressed="!showReferenceCasing"
          :title="
            showReferenceCasing
              ? t('equipmentLib.hideCasing')
              : t('equipmentLib.showCasing')
          "
          draggable="false"
          @click="emit('toggleReferenceCasing')"
        >
          <EyeOff v-if="!showReferenceCasing" :size="13" />
          <Layers v-else :size="13" />
          <span>
            {{
              showReferenceCasing
                ? t("equipmentLib.hideCasing")
                : t("equipmentLib.showCasing")
            }}
          </span>
        </button>
        <button
          type="button"
          class="tb-btn"
          :class="{ active: autoRotate }"
          :aria-pressed="autoRotate"
          :title="t('equipmentLib.autoRotate')"
          draggable="false"
          @click="emit('toggleAutoRotate')"
        >
          <RefreshCw :size="13" />
          <span class="hide-narrow">{{ t("equipmentLib.autoRotate") }}</span>
        </button>
        <button
          type="button"
          class="tb-btn icon-only"
          :class="{ active: wireframe }"
          :aria-pressed="wireframe"
          :title="t('equipmentLib.wireframe')"
          :aria-label="t('equipmentLib.wireframe')"
          draggable="false"
          @click="emit('toggleWireframe')"
        >
          <Cuboid :size="14" />
        </button>
        <button
          type="button"
          class="tb-btn icon-only"
          :title="t('equipmentLib.resetView')"
          :aria-label="t('equipmentLib.resetView')"
          draggable="false"
          @click="emit('resetView')"
        >
          <RotateCcw :size="14" />
        </button>
        <span class="tb-sep" />
        <button
          type="button"
          class="tb-btn"
          :title="t('equipmentLib.exportPng')"
          draggable="false"
          @click="emit('exportSnapshot')"
        >
          <Download :size="13" />
          <span>PNG</span>
        </button>
      </template>

      <template v-else-if="viewMode === '2d' && activeCompletionModel">
        <button
          type="button"
          class="tb-btn"
          :class="{ active: showAnnotations }"
          draggable="false"
          @click="emit('toggleAnnotations')"
        >
          <Eye v-if="showAnnotations" :size="13" />
          <EyeOff v-else :size="13" />
          <span>{{ t("completionModels.schematic.annotations") }}</span>
        </button>
        <button
          type="button"
          class="tb-btn"
          :title="t('equipmentLib.exportSvg')"
          draggable="false"
          @click="emit('exportSnapshot')"
        >
          <Download :size="13" />
          <span>SVG</span>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.breadcrumb-bar {
  flex: 0 0 auto;
  min-height: 36px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 4px 10px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
}

.breadcrumb-path {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-wrap: wrap;
  font-size: 0.74rem;
}

.bc-segment {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 260px;
}

.bc-cat {
  color: var(--text-muted);
}

.bc-item {
  color: var(--text-primary);
  font-weight: 700;
}

.bc-variant {
  color: var(--accent-gold);
  font-weight: 600;
}

.bc-sep {
  color: var(--text-muted);
  flex: 0 0 auto;
}

.breadcrumb-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-variants {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.qv-pill {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  background: var(--bg-app);
  color: var(--text-secondary);
  padding: 3px 8px;
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.qv-pill:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.qv-pill.active {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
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

.viewport-toolbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  padding: 5px 10px;
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
}

.tb-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.tb-sep {
  width: 1px;
  height: 16px;
  margin: 0 2px;
  background: var(--border-subtle);
}

.seg-toggle {
  display: inline-flex;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.seg-btn {
  border: none;
  background: var(--bg-app);
  color: var(--text-secondary);
  padding: 3px 10px;
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.seg-btn + .seg-btn {
  border-inline-start: 1px solid var(--border-subtle);
}

.seg-btn.active {
  background: rgba(245, 158, 11, 0.16);
  color: var(--accent-gold);
}

.tb-btn {
  height: 25px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 0 8px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-app);
  color: var(--text-secondary);
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.tb-btn.icon-only {
  width: 25px;
  padding: 0;
}

.tb-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.tb-btn.active {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
}

@media (max-width: 1180px) {
  .hide-narrow {
    display: none;
  }
}
</style>
