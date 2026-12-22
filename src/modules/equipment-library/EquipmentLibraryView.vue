<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import {
  Box,
  FolderTree,
  ListTree,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  X,
} from "lucide-vue-next";
import CompletionSchematic from "./components/CompletionSchematic.vue";
import EquipmentExplorerSidebar from "./components/EquipmentExplorerSidebar.vue";
import EquipmentInspectorPanel from "./components/EquipmentInspectorPanel.vue";
import EquipmentViewportToolbar from "./components/EquipmentViewportToolbar.vue";
import type { CompletionModelKey } from "../../three/models/completion/types";
import {
  completionSpecRows,
  EQUIPMENT_CATALOG,
  EQUIPMENT_CATEGORY_KEYS,
  type EquipmentCatalogItem,
  type EquipmentSpecRow,
  type EquipmentSubtype,
} from "./catalog";
import {
  DETAIL_SPEC_KEYS,
  isCompletionModelKey,
  itemHas2d,
  itemSubtitle,
  TREE_GROUPS,
  type DomainFilter,
  type InspectorTab,
  type RenderedTreeGroup,
} from "./catalogDisplay";
import {
  EquipmentViewer3D,
  type CameraPreset,
  type ViewerPartInfo,
} from "./EquipmentViewer3D";

const { t, locale } = useI18n();
const isRtl = computed(() => locale.value === "ar");

function itemName(item: EquipmentCatalogItem): string {
  return item.nameKey ? t(item.nameKey) : item.name;
}

function itemDescription(item: EquipmentCatalogItem): string {
  return item.descriptionKey ? t(item.descriptionKey) : item.description;
}

function itemCategoryLabel(item: EquipmentCatalogItem): string {
  return t(EQUIPMENT_CATEGORY_KEYS[item.category]);
}

function subtypeName(sub: EquipmentSubtype): string {
  return sub.nameKey ? t(sub.nameKey) : sub.name;
}

function subtypeNote(sub: EquipmentSubtype): string {
  return sub.noteKey ? t(sub.noteKey) : sub.note;
}

function itemGroupLabel(item: EquipmentCatalogItem): string {
  const grp = TREE_GROUPS.find((g) => g.itemIds.includes(item.id));
  return grp ? t(grp.labelKey) : itemCategoryLabel(item);
}

function formatSpecRow(row: EquipmentSpecRow): string {
  if (!row.valueKey) return row.value ?? "";
  if (row.valueParams) return t(row.valueKey, row.valueParams);
  if (row.value !== undefined) return t(row.valueKey, { v: row.value });
  return t(row.valueKey);
}

const SIDEBAR_WIDTH_KEY = "wd_equip_sidebar_width";
const SIDEBAR_MIN_WIDTH = 260;
const SIDEBAR_MAX_WIDTH = 480;
const SIDEBAR_DEFAULT_WIDTH = 340;

const INSPECTOR_WIDTH_KEY = "wd_equip_inspector_width";
const INSPECTOR_MIN_WIDTH = 280;
const INSPECTOR_MAX_WIDTH = 460;
const INSPECTOR_DEFAULT_WIDTH = 330;

function clampWidth(width: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(width)));
}

function readStoredWidth(
  key: string,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw === null ? NaN : Number(raw);
    return Number.isFinite(parsed) ? clampWidth(parsed, min, max) : fallback;
  } catch {
    return fallback;
  }
}

const searchQuery = ref("");
const activeDomain = ref<DomainFilter>("all");
const expandedGroups = ref<Set<string>>(new Set(TREE_GROUPS.map((g) => g.id)));
const selectedItem = ref<EquipmentCatalogItem | null>(null);
const selectedSubtypeId = ref<string>("");
const autoRotate = ref(false);
const wireframe = ref(false);
const viewMode = ref<"3d" | "2d">("3d");
const showAnnotations = ref(true);
const showReferenceCasing = ref(true);
const hasReferenceCasing = ref(false);
const modelParts = ref<ViewerPartInfo[]>([]);

const sidebarOpen = ref(true);
const sidebarWidth = ref<number>(
  readStoredWidth(
    SIDEBAR_WIDTH_KEY,
    SIDEBAR_MIN_WIDTH,
    SIDEBAR_MAX_WIDTH,
    SIDEBAR_DEFAULT_WIDTH
  )
);

const inspectorOpen = ref(false);
const inspectorTab = ref<InspectorTab>("specs");
const inspectorWidth = ref<number>(
  readStoredWidth(
    INSPECTOR_WIDTH_KEY,
    INSPECTOR_MIN_WIDTH,
    INSPECTOR_MAX_WIDTH,
    INSPECTOR_DEFAULT_WIDTH
  )
);
const detailsAccordionOpen = ref(false);

const focusMode = ref(false);
const hoveredPart = ref<ViewerPartInfo | null>(null);
const selectedPart = ref<ViewerPartInfo | null>(null);

const canvasHost = ref<HTMLElement | null>(null);
const schematicRef = ref<InstanceType<typeof CompletionSchematic> | null>(null);

let viewer: EquipmentViewer3D | null = null;
let themeObserver: MutationObserver | null = null;
let sidebarResize: { startX: number; startWidth: number; isRtl: boolean } | null =
  null;
let inspectorResize: {
  startX: number;
  startWidth: number;
  isRtl: boolean;
} | null = null;

const catalogById = computed(() => {
  const map = new Map<string, EquipmentCatalogItem>();
  for (const item of EQUIPMENT_CATALOG) map.set(item.id, item);
  return map;
});

function matchesSearch(item: EquipmentCatalogItem, q: string): boolean {
  if (!q) return true;
  const aliasMatch = (item.searchAliases ?? []).some((alias) =>
    alias.toLowerCase().includes(q)
  );
  const subtypeMatch = item.subtypes.some(
    (sub) =>
      subtypeName(sub).toLowerCase().includes(q) ||
      subtypeNote(sub).toLowerCase().includes(q)
  );
  return (
    itemName(item).toLowerCase().includes(q) ||
    itemSubtitle(item).toLowerCase().includes(q) ||
    itemDescription(item).toLowerCase().includes(q) ||
    itemCategoryLabel(item).toLowerCase().includes(q) ||
    aliasMatch ||
    subtypeMatch
  );
}

const treeGroups = computed<RenderedTreeGroup[]>(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const includedIds = new Set<string>();
  const groups = TREE_GROUPS.filter(
    (g) => activeDomain.value === "all" || g.domain === activeDomain.value
  )
    .map((g) => {
      const items: EquipmentCatalogItem[] = [];
      for (const id of g.itemIds) {
        const item = catalogById.value.get(id);
        if (!item) continue;
        includedIds.add(id);
        if (matchesSearch(item, q)) items.push(item);
      }
      return {
        ...g,
        items,
        isOpen: q.length > 0 || expandedGroups.value.has(g.id),
      };
    })
    .filter((g) => g.items.length > 0);

  const ungrouped = EQUIPMENT_CATALOG.filter((item) => {
    if (includedIds.has(item.id)) return false;
    const isCompletion =
      item.category === "Surface Wellhead & Tree" ||
      item.category === "Completion & Downhole";
    if (activeDomain.value === "completion" && !isCompletion) return false;
    if (activeDomain.value === "drilling" && isCompletion) return false;
    return matchesSearch(item, q);
  });
  if (ungrouped.length > 0) {
    groups.push({
      id: "other",
      labelKey: "equipmentLib.groups.drillingWellControl",
      domain: "drilling",
      itemIds: ungrouped.map((i) => i.id),
      items: ungrouped,
      isOpen: true,
    });
  }
  return groups;
});

const visibleFlatItems = computed<EquipmentCatalogItem[]>(() => {
  const result: EquipmentCatalogItem[] = [];
  for (const g of treeGroups.value) {
    if (g.isOpen) result.push(...g.items);
  }
  return result;
});

const activeSubtype = computed<EquipmentSubtype | null>(() => {
  if (!selectedItem.value) return null;
  return (
    selectedItem.value.subtypes.find((s) => s.id === selectedSubtypeId.value) ??
    null
  );
});

const activeModelKey = computed(() => {
  if (!selectedItem.value) return null;
  if (activeSubtype.value) return activeSubtype.value.modelKey;
  return selectedItem.value.modelKey;
});

const activeCompletionModel = computed<CompletionModelKey | null>(() => {
  const key = activeModelKey.value;
  return isCompletionModelKey(key) ? key : null;
});

const displayedSpecRows = computed<EquipmentSpecRow[]>(() => {
  if (!selectedItem.value) return [];
  if (activeCompletionModel.value) {
    return completionSpecRows(
      activeCompletionModel.value,
      selectedSubtypeId.value
    );
  }
  return selectedItem.value.specRows ?? [];
});

const confidenceText = computed<string | null>(() => {
  const row = displayedSpecRows.value.find(
    (r) => r.keyKey === "equipmentLib.specRows.confidence"
  );
  return row ? formatSpecRow(row) : null;
});

const locationRow = computed<EquipmentSpecRow | null>(
  () =>
    displayedSpecRows.value.find(
      (r) => r.keyKey === "equipmentLib.specRows.location"
    ) ?? null
);

const quickSpecRows = computed<EquipmentSpecRow[]>(() =>
  displayedSpecRows.value.filter(
    (r) =>
      !DETAIL_SPEC_KEYS.has(r.keyKey) &&
      r.keyKey !== "equipmentLib.specRows.location"
  )
);

const detailSpecRows = computed<EquipmentSpecRow[]>(() =>
  displayedSpecRows.value.filter(
    (r) =>
      DETAIL_SPEC_KEYS.has(r.keyKey) &&
      r.keyKey !== "equipmentLib.specRows.confidence"
  )
);

const displayedPart = computed(() => hoveredPart.value ?? selectedPart.value);
const sidebarVisible = computed(() => sidebarOpen.value && !focusMode.value);
const inspectorVisible = computed(
  () => Boolean(selectedItem.value) && inspectorOpen.value && !focusMode.value
);

function isLightTheme(): boolean {
  return document.documentElement.getAttribute("data-theme") === "light";
}

function toggleGroup(groupId: string) {
  const next = new Set(expandedGroups.value);
  if (next.has(groupId)) next.delete(groupId);
  else next.add(groupId);
  expandedGroups.value = next;
}

function selectItem(item: EquipmentCatalogItem) {
  const switchingItem = selectedItem.value?.id !== item.id;
  selectedItem.value = item;
  if (switchingItem) {
    selectedSubtypeId.value = item.subtypes[0]?.id ?? "";
    showReferenceCasing.value = true;
    detailsAccordionOpen.value = false;
    clearPartState();
    if (viewMode.value === "2d" && !itemHas2d(item) && item.modelKey) {
      viewMode.value = "3d";
    }
  }
}

function clearSelection() {
  selectedItem.value = null;
  selectedSubtypeId.value = "";
  modelParts.value = [];
  hasReferenceCasing.value = false;
  showReferenceCasing.value = true;
  inspectorOpen.value = false;
  detailsAccordionOpen.value = false;
  clearPartState();
  disposeViewer();
}

function clearPartState() {
  hoveredPart.value = null;
  selectedPart.value = null;
}

function clearPartSelection() {
  viewer?.clearSelection();
  selectedPart.value = null;
}

function openPartInInspector() {
  if (focusMode.value) focusMode.value = false;
  inspectorTab.value = "structure";
  inspectorOpen.value = true;
}

function selectStructurePart(part: ViewerPartInfo) {
  if (viewMode.value !== "3d" || !viewer) return;
  const same =
    selectedPart.value?.equipmentId === part.equipmentId &&
    selectedPart.value?.partId === part.partId;
  if (same) {
    viewer.clearSelection();
    selectedPart.value = null;
  } else {
    viewer.selectPart(part, true);
  }
}

function setViewMode(mode: "3d" | "2d") {
  viewMode.value = mode;
}

function toggleReferenceCasing() {
  showReferenceCasing.value = !showReferenceCasing.value;
  viewer?.setReferenceCasingVisible(showReferenceCasing.value);
}

function exportSnapshot() {
  if (!selectedItem.value) return;
  const safeName = `${selectedItem.value.id}${
    selectedSubtypeId.value
      ? `-${selectedSubtypeId.value.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : ""
  }`;
  if (viewMode.value === "3d") {
    const dataUrl = viewer?.capturePngDataUrl();
    if (!dataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `${safeName}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } else if (activeCompletionModel.value) {
    schematicRef.value?.exportSvg(`${safeName}.svg`);
  }
}

function toggleSidebar() {
  if (focusMode.value) {
    focusMode.value = false;
    sidebarOpen.value = true;
    return;
  }
  sidebarOpen.value = !sidebarOpen.value;
}

function toggleInspectorTab(tab: InspectorTab) {
  if (!selectedItem.value) return;
  if (focusMode.value) {
    focusMode.value = false;
    inspectorTab.value = tab;
    inspectorOpen.value = true;
    return;
  }
  if (inspectorOpen.value && inspectorTab.value === tab) {
    inspectorOpen.value = false;
  } else {
    inspectorTab.value = tab;
    inspectorOpen.value = true;
  }
}

function applyPreset(preset: CameraPreset) {
  viewer?.setCameraPreset(preset);
}

function ensureViewer() {
  if (!selectedItem.value || viewMode.value !== "3d" || !activeModelKey.value) {
    return;
  }
  if (!canvasHost.value) return;
  if (!viewer) {
    viewer = new EquipmentViewer3D(canvasHost.value);
    viewer.setTheme(isLightTheme());
    viewer.autoRotate = autoRotate.value;
    viewer.onPartHover = (part) => (hoveredPart.value = part);
    viewer.onPartSelect = (part) => (selectedPart.value = part);
    viewer.onPartsChange = (parts) => (modelParts.value = parts);
    viewer.onHasCasingChange = (has) => (hasReferenceCasing.value = has);
    viewer.setWireframe(wireframe.value);
  }
  viewer.setModel(activeModelKey.value, selectedSubtypeId.value);
  viewer.setReferenceCasingVisible(showReferenceCasing.value);
  viewer.setActive(true);
}

function disposeViewer() {
  if (!viewer) return;
  viewer.dispose();
  viewer = null;
}

function persistWidth(key: string, value: number) {
  try {
    window.localStorage.setItem(key, String(Math.round(value)));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function startSidebarResize(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  sidebarResize = {
    startX: event.clientX,
    startWidth: sidebarWidth.value,
    isRtl: document.documentElement.dir === "rtl",
  };
  window.addEventListener("pointermove", onSidebarResizeMove);
  window.addEventListener("pointerup", endSidebarResize);
  window.addEventListener("pointercancel", endSidebarResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function onSidebarResizeMove(event: PointerEvent) {
  if (!sidebarResize) return;
  const dx = event.clientX - sidebarResize.startX;
  const delta = sidebarResize.isRtl ? -dx : dx;
  sidebarWidth.value = clampWidth(
    sidebarResize.startWidth + delta,
    SIDEBAR_MIN_WIDTH,
    SIDEBAR_MAX_WIDTH
  );
}

function endSidebarResize() {
  if (!sidebarResize) return;
  sidebarResize = null;
  window.removeEventListener("pointermove", onSidebarResizeMove);
  window.removeEventListener("pointerup", endSidebarResize);
  window.removeEventListener("pointercancel", endSidebarResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
  persistWidth(SIDEBAR_WIDTH_KEY, sidebarWidth.value);
}

function resetSidebarWidth() {
  sidebarWidth.value = SIDEBAR_DEFAULT_WIDTH;
  persistWidth(SIDEBAR_WIDTH_KEY, sidebarWidth.value);
}

function onSidebarResizerKeydown(event: KeyboardEvent) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const rtl = document.documentElement.dir === "rtl";
  const grow = event.key === "ArrowRight" ? !rtl : rtl;
  sidebarWidth.value = clampWidth(
    sidebarWidth.value + (grow ? 16 : -16),
    SIDEBAR_MIN_WIDTH,
    SIDEBAR_MAX_WIDTH
  );
  persistWidth(SIDEBAR_WIDTH_KEY, sidebarWidth.value);
  event.preventDefault();
}

function startInspectorResize(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  inspectorResize = {
    startX: event.clientX,
    startWidth: inspectorWidth.value,
    isRtl: document.documentElement.dir === "rtl",
  };
  window.addEventListener("pointermove", onInspectorResizeMove);
  window.addEventListener("pointerup", endInspectorResize);
  window.addEventListener("pointercancel", endInspectorResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function onInspectorResizeMove(event: PointerEvent) {
  if (!inspectorResize) return;
  const dx = event.clientX - inspectorResize.startX;
  const delta = inspectorResize.isRtl ? dx : -dx;
  inspectorWidth.value = clampWidth(
    inspectorResize.startWidth + delta,
    INSPECTOR_MIN_WIDTH,
    INSPECTOR_MAX_WIDTH
  );
}

function endInspectorResize() {
  if (!inspectorResize) return;
  inspectorResize = null;
  window.removeEventListener("pointermove", onInspectorResizeMove);
  window.removeEventListener("pointerup", endInspectorResize);
  window.removeEventListener("pointercancel", endInspectorResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
  persistWidth(INSPECTOR_WIDTH_KEY, inspectorWidth.value);
}

function resetInspectorWidth() {
  inspectorWidth.value = INSPECTOR_DEFAULT_WIDTH;
  persistWidth(INSPECTOR_WIDTH_KEY, inspectorWidth.value);
}

function onInspectorResizerKeydown(event: KeyboardEvent) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const rtl = document.documentElement.dir === "rtl";
  const grow = event.key === "ArrowLeft" ? !rtl : rtl;
  inspectorWidth.value = clampWidth(
    inspectorWidth.value + (grow ? 16 : -16),
    INSPECTOR_MIN_WIDTH,
    INSPECTOR_MAX_WIDTH
  );
  persistWidth(INSPECTOR_WIDTH_KEY, inspectorWidth.value);
  event.preventDefault();
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    if (focusMode.value) {
      focusMode.value = false;
      event.preventDefault();
      return;
    }
    if (selectedPart.value) {
      clearPartSelection();
      event.preventDefault();
      return;
    }
    if (selectedItem.value && !isTypingTarget(event.target)) {
      focusMode.value = true;
      event.preventDefault();
    }
    return;
  }

  if (isTypingTarget(event.target)) return;

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const items = visibleFlatItems.value;
    if (!items.length) return;
    event.preventDefault();
    const currentIdx = selectedItem.value
      ? items.findIndex((i) => i.id === selectedItem.value!.id)
      : -1;
    const nextIdx =
      event.key === "ArrowDown"
        ? currentIdx < items.length - 1
          ? currentIdx + 1
          : 0
        : currentIdx > 0
          ? currentIdx - 1
          : items.length - 1;
    selectItem(items[nextIdx]);
    return;
  }

  if (event.key === "3" && selectedItem.value) {
    setViewMode("3d");
    return;
  }
  if (event.key === "2" && selectedItem.value && itemHas2d(selectedItem.value)) {
    setViewMode("2d");
  }
}

watch([activeModelKey, selectedSubtypeId, viewMode], async ([key, , mode]) => {
  clearPartState();
  if (!selectedItem.value || mode !== "3d" || !key) {
    disposeViewer();
    if (!selectedItem.value) {
      modelParts.value = [];
      hasReferenceCasing.value = false;
    }
    return;
  }
  await nextTick();
  ensureViewer();
});

watch(wireframe, (val) => viewer?.setWireframe(val));
watch(autoRotate, (val) => {
  if (!viewer) return;
  viewer.autoRotate = val;
  viewer.requestRender();
});

onMounted(() => {
  themeObserver = new MutationObserver(() => viewer?.setTheme(isLightTheme()));
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeydown);
  themeObserver?.disconnect();
  themeObserver = null;
  endSidebarResize();
  endInspectorResize();
  disposeViewer();
});
</script>

<template>
  <section
    class="eqlib-ide"
    :class="{ 'focus-mode': focusMode }"
    @contextmenu.prevent
    @dragstart.prevent
  >
    <!-- Start Vertical Tool Window Rail -->
    <nav class="tool-rail rail-start" aria-label="Explorer Tool Window">
      <div class="rail-group">
        <button
          type="button"
          class="rail-btn"
          :class="{ active: sidebarVisible }"
          :title="t('equipmentLib.railExplorer')"
          :aria-label="t('equipmentLib.railExplorer')"
          draggable="false"
          @click="toggleSidebar"
        >
          <FolderTree :size="19" />
        </button>
      </div>

      <div class="rail-group">
        <button
          type="button"
          class="rail-btn"
          :class="{ active: focusMode }"
          :title="
            focusMode
              ? t('equipmentLib.exitFocusMode')
              : t('equipmentLib.railFocus')
          "
          :aria-label="
            focusMode
              ? t('equipmentLib.exitFocusMode')
              : t('equipmentLib.railFocus')
          "
          draggable="false"
          @click="focusMode = !focusMode"
        >
          <Minimize2 v-if="focusMode" :size="19" />
          <Maximize2 v-else :size="19" />
        </button>
      </div>
    </nav>

    <!-- Collapsible Project Tree Explorer -->
    <EquipmentExplorerSidebar
      v-if="sidebarVisible"
      :width="sidebarWidth"
      :search-query="searchQuery"
      :active-domain="activeDomain"
      :tree-groups="treeGroups"
      :visible-count="visibleFlatItems.length"
      :selected-id="selectedItem?.id ?? null"
      :is-rtl="isRtl"
      :item-name="itemName"
      @update:search-query="searchQuery = $event"
      @update:active-domain="activeDomain = $event"
      @toggle-group="toggleGroup"
      @select-item="selectItem"
    />

    <!-- Draggable Explorer Resizer -->
    <div
      v-if="sidebarVisible"
      class="side-resizer resizer-start"
      role="separator"
      aria-orientation="vertical"
      :aria-label="t('equipmentLib.resizeSidebar')"
      :aria-valuemin="SIDEBAR_MIN_WIDTH"
      :aria-valuemax="SIDEBAR_MAX_WIDTH"
      :aria-valuenow="sidebarWidth"
      :title="t('equipmentLib.resizeSidebar')"
      tabindex="0"
      @pointerdown="startSidebarResize"
      @dblclick="resetSidebarWidth"
      @keydown="onSidebarResizerKeydown"
    />

    <!-- Full-Height Main Editor & Viewport Area -->
    <div class="editor-main">
      <div class="viewport-shell">
        <EquipmentViewportToolbar
          v-if="selectedItem"
          :selected-item="selectedItem"
          :group-label="itemGroupLabel(selectedItem)"
          :item-display-name="itemName(selectedItem)"
          :active-subtype="activeSubtype"
          :selected-subtype-id="selectedSubtypeId"
          :subtype-name="subtypeName"
          :subtype-note="subtypeNote"
          :view-mode="viewMode"
          :active-model-key="activeModelKey"
          :active-completion-model="activeCompletionModel"
          :has-reference-casing="hasReferenceCasing"
          :show-reference-casing="showReferenceCasing"
          :auto-rotate="autoRotate"
          :wireframe="wireframe"
          :show-annotations="showAnnotations"
          :is-rtl="isRtl"
          @select-subtype="selectedSubtypeId = $event"
          @clear-selection="clearSelection"
          @set-view-mode="setViewMode"
          @apply-preset="applyPreset"
          @zoom-in="viewer?.zoomIn()"
          @zoom-out="viewer?.zoomOut()"
          @toggle-reference-casing="toggleReferenceCasing"
          @toggle-auto-rotate="autoRotate = !autoRotate"
          @toggle-wireframe="wireframe = !wireframe"
          @reset-view="viewer?.resetView()"
          @export-snapshot="exportSnapshot"
          @toggle-annotations="showAnnotations = !showAnnotations"
        />

        <div class="viewer-stage">
          <!-- Empty Welcome State (zero WebGL initialized) -->
          <div v-if="!selectedItem" class="empty-welcome">
            <div class="empty-icon-wrap">
              <Box :size="38" :stroke-width="1.4" />
            </div>
            <h2>{{ t("equipmentLib.emptyTitle") }}</h2>
            <p>{{ t("equipmentLib.emptyPrompt") }}</p>
            <div class="shortcut-hints">
              <div class="shortcut-row">
                <span class="kbd-group"><kbd>↑</kbd><kbd>↓</kbd></span>
                <span>{{ t("equipmentLib.shortcutNavigate") }}</span>
              </div>
              <div class="shortcut-row">
                <span class="kbd-group"><kbd>Esc</kbd></span>
                <span>{{ t("equipmentLib.shortcutFocus") }}</span>
              </div>
              <div class="shortcut-row">
                <span class="kbd-group"><kbd>3</kbd><kbd>2</kbd></span>
                <span>{{ t("equipmentLib.shortcutSwitchView") }}</span>
              </div>
            </div>
          </div>

          <div
            v-else-if="viewMode === '3d' && activeModelKey"
            ref="canvasHost"
            class="canvas-host"
          />

          <div
            v-else-if="viewMode === '2d' && activeCompletionModel"
            class="schematic-stage"
          >
            <CompletionSchematic
              ref="schematicRef"
              v-model:show-annotations="showAnnotations"
              :model-key="activeCompletionModel"
              :variant="selectedSubtypeId"
              hide-header-toggle
            />
          </div>

          <div v-else-if="viewMode === '2d'" class="no-asset-overlay">
            <Box :size="32" :stroke-width="1.5" />
            <p>{{ t("equipmentLib.no2dNote") }}</p>
          </div>
          <div v-else class="no-asset-overlay">
            <Box :size="32" :stroke-width="1.5" />
            <p>{{ t("equipmentLib.no3dNote") }}</p>
          </div>

          <!-- Floating Part Inspector HUD Card -->
          <div
            v-if="selectedItem && viewMode === '3d' && displayedPart"
            class="part-hud"
            dir="auto"
          >
            <div class="part-hud-head">
              <span class="part-hud-tag">{{
                t("equipmentLib.partInspector")
              }}</span>
              <div class="part-hud-actions">
                <button
                  v-if="selectedPart"
                  type="button"
                  class="part-hud-inspect"
                  draggable="false"
                  @click="openPartInInspector"
                >
                  {{ t("equipmentLib.inspectPartBtn") }}
                </button>
                <button
                  v-if="selectedPart"
                  type="button"
                  class="part-hud-close"
                  :title="t('equipmentLib.clearPart')"
                  :aria-label="t('equipmentLib.clearPart')"
                  draggable="false"
                  @click="clearPartSelection"
                >
                  <X :size="12" />
                </button>
              </div>
            </div>
            <strong class="part-hud-name">{{ t(displayedPart.nameKey) }}</strong>
            <span class="part-hud-role">{{ t(displayedPart.roleKey) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Draggable Opposite Side Inspector Resizer -->
    <div
      v-if="inspectorVisible"
      class="side-resizer resizer-end"
      role="separator"
      aria-orientation="vertical"
      :aria-label="t('equipmentLib.resizeInspector')"
      :aria-valuemin="INSPECTOR_MIN_WIDTH"
      :aria-valuemax="INSPECTOR_MAX_WIDTH"
      :aria-valuenow="inspectorWidth"
      :title="t('equipmentLib.resizeInspector')"
      tabindex="0"
      @pointerdown="startInspectorResize"
      @dblclick="resetInspectorWidth"
      @keydown="onInspectorResizerKeydown"
    />

    <!-- Docked Opposite Side Inspector Tool Window -->
    <EquipmentInspectorPanel
      v-if="inspectorVisible && selectedItem"
      :width="inspectorWidth"
      :inspector-tab="inspectorTab"
      :selected-item="selectedItem"
      :active-subtype="activeSubtype"
      :subtype-name="subtypeName"
      :subtype-note="subtypeNote"
      :confidence-text="confidenceText"
      :location-row="locationRow"
      :quick-spec-rows="quickSpecRows"
      :detail-spec-rows="detailSpecRows"
      :item-description="itemDescription"
      :format-spec-row="formatSpecRow"
      :view-mode="viewMode"
      :model-parts="modelParts"
      :selected-part="selectedPart"
      :details-accordion-open="detailsAccordionOpen"
      :is-rtl="isRtl"
      @close="inspectorOpen = false"
      @toggle-accordion="detailsAccordionOpen = !detailsAccordionOpen"
      @select-structure-part="selectStructurePart"
    />

    <!-- Opposite Vertical Tool Window Rail -->
    <nav class="tool-rail rail-end" aria-label="Inspector Tool Window">
      <div class="rail-group">
        <button
          type="button"
          class="rail-btn"
          :class="{ active: inspectorVisible && inspectorTab === 'specs' }"
          :disabled="!selectedItem"
          :title="t('equipmentLib.railInspector')"
          :aria-label="t('equipmentLib.railInspector')"
          draggable="false"
          @click="toggleInspectorTab('specs')"
        >
          <SlidersHorizontal :size="19" />
        </button>
        <button
          type="button"
          class="rail-btn"
          :class="{ active: inspectorVisible && inspectorTab === 'structure' }"
          :disabled="!selectedItem"
          :title="t('equipmentLib.railStructure')"
          :aria-label="t('equipmentLib.railStructure')"
          draggable="false"
          @click="toggleInspectorTab('structure')"
        >
          <ListTree :size="19" />
        </button>
      </div>
    </nav>
  </section>
</template>

<style scoped>
.eqlib-ide {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: row;
  background: var(--bg-app);
  color: var(--text-primary);
  overflow: hidden;
  border-top: 1px solid var(--border-subtle);
  user-select: none;
  -webkit-user-select: none;
}

.eqlib-ide :deep(svg),
.eqlib-ide :deep(img),
.eqlib-ide button {
  -webkit-user-drag: none;
}

.tool-rail {
  flex: 0 0 42px;
  width: 42px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  background: var(--bg-panel);
}

.rail-start {
  border-inline-end: 1px solid var(--border-subtle);
}

.rail-end {
  border-inline-start: 1px solid var(--border-subtle);
}

.rail-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.rail-btn {
  position: relative;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.rail-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.rail-btn.active {
  background: var(--bg-hover);
  color: var(--accent-gold);
}

.rail-start .rail-btn.active::before {
  content: "";
  position: absolute;
  inset-block: 5px;
  inset-inline-start: -4px;
  width: 2px;
  background: var(--accent-gold);
}

.rail-end .rail-btn.active::after {
  content: "";
  position: absolute;
  inset-block: 5px;
  inset-inline-end: -4px;
  width: 2px;
  background: var(--accent-gold);
}

.rail-btn:disabled {
  opacity: 0.32;
  cursor: default;
}

.side-resizer {
  position: relative;
  flex: 0 0 5px;
  width: 5px;
  cursor: col-resize;
  touch-action: none;
  background: transparent;
  outline: none;
}

.side-resizer::before {
  content: "";
  position: absolute;
  inset-block: 0;
  width: 1px;
  background: var(--border-subtle);
  transition: background 0.12s ease, width 0.12s ease;
}

.resizer-start::before {
  inset-inline-start: 0;
}

.resizer-end::before {
  inset-inline-end: 0;
}

.side-resizer:hover::before,
.side-resizer:focus-visible::before {
  width: 2px;
  background: var(--accent-gold);
}

.editor-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-app);
}

.viewport-shell {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.viewer-stage {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--bg-app);
}

.canvas-host {
  width: 100%;
  height: 100%;
  touch-action: none;
}

.schematic-stage {
  position: absolute;
  inset: 0;
  overflow: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.schematic-stage :deep(.schematic-svg) {
  max-height: min(76vh, 640px);
}

.empty-welcome {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  text-align: center;
}

.empty-icon-wrap {
  width: 68px;
  height: 68px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-panel);
  color: var(--text-muted);
}

.empty-welcome h2 {
  font-size: 1.04rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 2px 0 0;
}

.empty-welcome p {
  max-width: 440px;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--text-secondary);
  margin: 0;
}

.shortcut-hints {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.shortcut-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.kbd-group {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.shortcut-row kbd {
  min-width: 20px;
  padding: 1px 5px;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  color: var(--text-secondary);
  background: var(--bg-panel);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
}

.no-asset-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 20px;
  color: var(--text-muted);
  font-size: 0.8rem;
  text-align: center;
}

.part-hud {
  position: absolute;
  inset-block-end: 12px;
  inset-inline-start: 12px;
  z-index: 4;
  max-width: min(320px, calc(100% - 24px));
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 9px 11px;
  background: var(--bg-panel);
  border: 1px solid var(--accent-gold);
  border-radius: var(--radius-md);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  text-align: start;
  unicode-bidi: plaintext;
}

.part-hud-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.part-hud-tag {
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--accent-gold);
  text-transform: uppercase;
}

.part-hud-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.part-hud-inspect {
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background: var(--bg-panel-elevated);
  color: var(--text-primary);
  padding: 1px 6px;
  font-size: 0.64rem;
  font-weight: 600;
  cursor: pointer;
}

.part-hud-inspect:hover {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
}

.part-hud-close {
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
  padding: 2px;
  cursor: pointer;
  display: inline-flex;
}

.part-hud-close:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.part-hud-name {
  font-size: 0.8rem;
  color: var(--text-primary);
  line-height: 1.3;
}

.part-hud-role {
  font-size: 0.7rem;
  color: var(--text-secondary);
  line-height: 1.35;
}

@media (max-width: 960px) {
  .eqlib-ide {
    flex-direction: column;
  }

  .tool-rail {
    width: 100%;
    flex: 0 0 40px;
    flex-direction: row;
    padding: 0 8px;
    border-inline-start: none;
    border-inline-end: none;
    border-bottom: 1px solid var(--border-subtle);
  }

  .rail-end {
    border-bottom: none;
    border-top: 1px solid var(--border-subtle);
  }

  .rail-group {
    flex-direction: row;
  }

  .side-resizer {
    display: none;
  }

  .viewer-stage {
    min-height: 50vh;
  }
}
</style>
