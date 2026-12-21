<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cuboid,
  Download,
  Eye,
  EyeOff,
  Folder,
  FolderOpen,
  FolderTree,
  Layers,
  ListTree,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-vue-next";
import PetroleumIcon, {
  type PetroleumIconName,
} from "../../components/icons/PetroleumIcon.vue";
import CompletionSchematic from "./components/CompletionSchematic.vue";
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
  EquipmentViewer3D,
  type CameraPreset,
  type ViewerPartInfo,
} from "./EquipmentViewer3D";

type DomainFilter = "all" | "drilling" | "completion";
type InspectorTab = "specs" | "structure";

interface TreeGroupDef {
  id: string;
  labelKey: string;
  domain: "drilling" | "completion";
  itemIds: string[];
}

const COMPLETION_MODEL_KEYS = new Set<string>([
  "wellhead_spool",
  "xmas_tree",
  "prod_choke",
  "permanent_packer",
  "retrievable_packer",
  "slotted_liner",
  "wire_wrapped_screen",
  "swellable_packer",
  "spm_gas_lift",
  "scssv_valve",
  "ssd_sleeve",
  "landing_nipple",
  "mule_shoe",
  "perforating_gun",
  "production_tubing",
  "storm_choke_sscsv",
  "bpv_wellhead_plug",
]);

const DETAIL_SPEC_KEYS = new Set<string>([
  "equipmentLib.specRows.configuration",
  "equipmentLib.specRows.connectionFamily",
  "equipmentLib.specRows.state",
  "equipmentLib.specRows.confidence",
]);

function isCompletionModelKey(key: string | null): key is CompletionModelKey {
  return key !== null && COMPLETION_MODEL_KEYS.has(key);
}

const TREE_GROUPS: TreeGroupDef[] = [
  {
    id: "wellhead-tree",
    labelKey: "equipmentLib.groups.wellheadTree",
    domain: "completion",
    itemIds: ["wellhead-spool", "xmas-tree", "prod-choke-adjustable"],
  },
  {
    id: "packers-tubing",
    labelKey: "equipmentLib.groups.packersTubing",
    domain: "completion",
    itemIds: ["production-packer", "production-tubing"],
  },
  {
    id: "downhole-flow",
    labelKey: "equipmentLib.groups.downholeFlow",
    domain: "completion",
    itemIds: [
      "spm-gas-lift",
      "scssv-valve",
      "ssd-sleeve",
      "landing-nipple-mule",
      "well-safety-barriers",
    ],
  },
  {
    id: "lower-completion",
    labelKey: "equipmentLib.groups.lowerCompletion",
    domain: "completion",
    itemIds: ["slotted-liner", "perforating-gun"],
  },
  {
    id: "drilling-well-control",
    labelKey: "equipmentLib.groups.drillingWellControl",
    domain: "drilling",
    itemIds: [
      "drill-bit",
      "bop-stack",
      "choke-manifold",
      "triplex-mud-pump",
      "shale-shaker",
      "active-mud-pits",
      "top-drive",
      "drill-collar-bha",
    ],
  },
];

function getEquipmentIcon(item: EquipmentCatalogItem): PetroleumIconName {
  switch (item.modelKey) {
    case "pdc_bit":
      return "tricone-bit";
    case "bop_stack":
      return "bop-stack";
    case "mud_pump":
      return "pump-spm";
    case "shale_shaker":
      return "shale-shaker";
    case "mud_pits":
      return "mud-pits";
    case "choke_manifold":
      return "choke-manifold";
    case "top_drive":
      return "top-drive";
    case "wellhead_spool":
      return "casing-cement";
    case "xmas_tree":
      return "bop-stack";
    case "prod_choke":
      return "choke-manifold";
    case "permanent_packer":
    case "retrievable_packer":
    case "swellable_packer":
      return "casing-cement";
    case "slotted_liner":
    case "wire_wrapped_screen":
      return "pipe-stand";
    case "spm_gas_lift":
    case "scssv_valve":
    case "ssd_sleeve":
    case "landing_nipple":
    case "mule_shoe":
    case "perforating_gun":
    case "storm_choke_sscsv":
    case "bpv_wellhead_plug":
      return "casing-cement";
    case "production_tubing":
    default:
      return "pipe-stand";
  }
}

const ITEM_SUBTITLES: Record<string, string> = {
  "drill-bit": "PDC / Tricone Bit",
  "bop-stack": "BOP Stack (10,000 psi)",
  "triplex-mud-pump": "Triplex Mud Pump",
  "shale-shaker": "Linear Shale Shaker",
  "active-mud-pits": "Active Mud Pits & PVT",
  "top-drive": "Top Drive (TDS-115A)",
  "choke-manifold": "Choke Manifold",
  "drill-collar-bha": "HWDP & Drill Collars",
  "wellhead-spool": "Tubing-Head Spool",
  "xmas-tree": "X-mas Tree",
  "prod-choke-adjustable": "Production Choke",
  "production-packer": "Production Packer",
  "slotted-liner": "Slotted Liner & Screen",
  "spm-gas-lift": "SPM — Gas Lift",
  "scssv-valve": "SCSSV / DHSV",
  "ssd-sleeve": "SSD — Sliding Sleeve",
  "landing-nipple-mule": "Nipple (X/XN) & Mule Shoe",
  "perforating-gun": "Hollow-Carrier Gun",
  "production-tubing": "EUE Production Tubing",
  "well-safety-barriers": "SSCSV & BPV Plug",
};

const { t, locale } = useI18n();
const isRtl = computed(() => locale.value === "ar");

function itemName(item: EquipmentCatalogItem): string {
  return item.nameKey ? t(item.nameKey) : item.name;
}

function itemSubtitle(item: EquipmentCatalogItem): string {
  return ITEM_SUBTITLES[item.id] ?? item.name;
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

function itemHas2d(item: EquipmentCatalogItem): boolean {
  if (isCompletionModelKey(item.modelKey)) return true;
  return item.subtypes.some((s) => isCompletionModelKey(s.modelKey));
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

// Docked opposite side inspector — closed by default so viewport dominates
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
let sidebarResize: {
  startX: number;
  startWidth: number;
  isRtl: boolean;
} | null = null;
let inspectorResize: {
  startX: number;
  startWidth: number;
  isRtl: boolean;
} | null = null;

const cameraPresets: Array<{ id: CameraPreset; key: string }> = [
  { id: "hero", key: "equipmentLib.presetHero" },
  { id: "front", key: "equipmentLib.presetFront" },
  { id: "closeup", key: "equipmentLib.presetCloseup" },
  { id: "top", key: "equipmentLib.presetTop" },
];

const catalogById = computed(() => {
  const map = new Map<string, EquipmentCatalogItem>();
  for (const item of EQUIPMENT_CATALOG) {
    map.set(item.id, item);
  }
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

const treeGroups = computed(() => {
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
    viewer.onPartHover = (part) => {
      hoveredPart.value = part;
    };
    viewer.onPartSelect = (part) => {
      selectedPart.value = part;
    };
    viewer.onPartsChange = (parts) => {
      modelParts.value = parts;
    };
    viewer.onHasCasingChange = (hasCasing) => {
      hasReferenceCasing.value = hasCasing;
    };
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

/* Explorer Sidebar Resizer */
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

/* Opposite Side Inspector Resizer (mirrored math vs explorer) */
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
  // In LTR, inspector is on the RIGHT (moving left grows it -> -dx).
  // In RTL, inspector is on the LEFT (moving right grows it -> +dx).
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
    let nextIdx: number;
    if (event.key === "ArrowDown") {
      nextIdx = currentIdx < items.length - 1 ? currentIdx + 1 : 0;
    } else {
      nextIdx = currentIdx > 0 ? currentIdx - 1 : items.length - 1;
    }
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

watch(wireframe, (val) => {
  viewer?.setWireframe(val);
});

watch(autoRotate, (val) => {
  if (viewer) viewer.autoRotate = val;
});

onMounted(() => {
  themeObserver = new MutationObserver(() => {
    viewer?.setTheme(isLightTheme());
  });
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
    <!-- Start Vertical Tool Window Rail (Right in RTL, Left in LTR) -->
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
    <aside
      v-if="sidebarVisible"
      class="explorer-pane"
      :style="{ '--sidebar-width': `${sidebarWidth}px` }"
    >
      <div class="explorer-header">
        <span class="explorer-title">{{ t("equipmentLib.railExplorer") }}</span>
        <span class="explorer-count mono">{{ visibleFlatItems.length }}</span>
      </div>

      <div class="explorer-controls">
        <div class="search-box">
          <Search :size="13" class="search-ico" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="t('equipmentLib.searchPlaceholder')"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="search-clear"
            aria-label="Clear search"
            @click="searchQuery = ''"
          >
            <X :size="12" />
          </button>
        </div>

        <div class="domain-tabs" role="tablist">
          <button
            type="button"
            class="domain-tab"
            :class="{ active: activeDomain === 'all' }"
            role="tab"
            :aria-selected="activeDomain === 'all'"
            @click="activeDomain = 'all'"
          >
            {{ t("equipmentLib.domainAll") }}
          </button>
          <button
            type="button"
            class="domain-tab"
            :class="{ active: activeDomain === 'drilling' }"
            role="tab"
            :aria-selected="activeDomain === 'drilling'"
            @click="activeDomain = 'drilling'"
          >
            {{ t("equipmentLib.domainDrilling") }}
          </button>
          <button
            type="button"
            class="domain-tab"
            :class="{ active: activeDomain === 'completion' }"
            role="tab"
            :aria-selected="activeDomain === 'completion'"
            @click="activeDomain = 'completion'"
          >
            {{ t("equipmentLib.domainCompletion") }}
          </button>
        </div>
      </div>

      <div class="tree-scroll" role="tree">
        <div v-if="!treeGroups.length" class="tree-empty">
          {{ t("equipmentLib.noResults") }}
        </div>

        <div
          v-for="group in treeGroups"
          :key="group.id"
          class="tree-group"
        >
          <button
            type="button"
            class="tree-folder-row"
            :aria-expanded="group.isOpen"
            draggable="false"
            @click="toggleGroup(group.id)"
          >
            <ChevronDown v-if="group.isOpen" :size="14" class="folder-chev" />
            <ChevronLeft v-else-if="isRtl" :size="14" class="folder-chev" />
            <ChevronRight v-else :size="14" class="folder-chev" />
            <FolderOpen v-if="group.isOpen" :size="15" class="folder-ico" />
            <Folder v-else :size="15" class="folder-ico" />
            <span class="folder-label">{{ t(group.labelKey) }}</span>
            <span class="folder-count mono">{{ group.items.length }}</span>
          </button>

          <div v-show="group.isOpen" class="tree-children" role="group">
            <button
              v-for="item in group.items"
              :key="item.id"
              type="button"
              class="tree-item-row"
              :class="{ active: selectedItem?.id === item.id }"
              role="treeitem"
              :aria-selected="selectedItem?.id === item.id"
              draggable="false"
              @click="selectItem(item)"
            >
              <span class="tree-item-ico">
                <PetroleumIcon :name="getEquipmentIcon(item)" :size="22" />
              </span>
              <span class="tree-item-text">
                <span
                  class="tree-item-title"
                  :dir="item.nameKey ? 'auto' : undefined"
                >
                  {{ itemName(item) }}
                </span>
                <span class="tree-item-sub ltr-inline">
                  {{ itemSubtitle(item) }}
                </span>
              </span>
              <span class="tree-badges">
                <span v-if="item.modelKey" class="micro-badge b3d mono">3D</span>
                <span v-if="itemHas2d(item)" class="micro-badge b2d mono">2D</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </aside>

    <!-- Draggable Explorer Resizer (RTL/LTR aware) -->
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
      <!-- Top Breadcrumb & Quick Variant Selector Bar -->
      <div v-if="selectedItem" class="breadcrumb-bar">
        <div class="breadcrumb-path">
          <span class="bc-segment bc-cat">{{ itemGroupLabel(selectedItem) }}</span>
          <ChevronLeft v-if="isRtl" :size="13" class="bc-sep" />
          <ChevronRight v-else :size="13" class="bc-sep" />
          <strong
            class="bc-segment bc-item"
            :dir="selectedItem.nameKey ? 'auto' : undefined"
          >
            {{ itemName(selectedItem) }}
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
              @click="selectedSubtypeId = sub.id"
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
            @click="clearSelection"
          >
            <X :size="14" />
          </button>
        </div>
      </div>

      <!-- Full-Height Viewport Shell -->
      <div class="viewport-shell">
        <div v-if="selectedItem" class="viewport-toolbar">
          <div class="tb-group">
            <div class="seg-toggle" role="group">
              <button
                type="button"
                class="seg-btn"
                :class="{ active: viewMode === '3d' }"
                :aria-pressed="viewMode === '3d'"
                draggable="false"
                @click="setViewMode('3d')"
              >
                {{ t("equipmentLib.view3d") }}
              </button>
              <button
                type="button"
                class="seg-btn"
                :class="{ active: viewMode === '2d' }"
                :aria-pressed="viewMode === '2d'"
                draggable="false"
                @click="setViewMode('2d')"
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
                @click="applyPreset(preset.id)"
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
                @click="viewer?.zoomIn()"
              >
                <ZoomIn :size="14" />
              </button>
              <button
                type="button"
                class="tb-btn icon-only"
                :title="t('equipmentLib.zoomOut')"
                :aria-label="t('equipmentLib.zoomOut')"
                draggable="false"
                @click="viewer?.zoomOut()"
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
                @click="toggleReferenceCasing"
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
                @click="autoRotate = !autoRotate"
              >
                <RefreshCw :size="13" />
                <span class="hide-narrow">{{
                  t("equipmentLib.autoRotate")
                }}</span>
              </button>
              <button
                type="button"
                class="tb-btn icon-only"
                :class="{ active: wireframe }"
                :aria-pressed="wireframe"
                :title="t('equipmentLib.wireframe')"
                :aria-label="t('equipmentLib.wireframe')"
                draggable="false"
                @click="wireframe = !wireframe"
              >
                <Cuboid :size="14" />
              </button>
              <button
                type="button"
                class="tb-btn icon-only"
                :title="t('equipmentLib.resetView')"
                :aria-label="t('equipmentLib.resetView')"
                draggable="false"
                @click="viewer?.resetView()"
              >
                <RotateCcw :size="14" />
              </button>
              <span class="tb-sep" />
              <button
                type="button"
                class="tb-btn"
                :title="t('equipmentLib.exportPng')"
                draggable="false"
                @click="exportSnapshot"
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
                @click="showAnnotations = !showAnnotations"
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
                @click="exportSnapshot"
              >
                <Download :size="13" />
                <span>SVG</span>
              </button>
            </template>
          </div>
        </div>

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
                <span class="kbd-group">
                  <kbd>↑</kbd><kbd>↓</kbd>
                </span>
                <span>{{ t("equipmentLib.shortcutNavigate") }}</span>
              </div>
              <div class="shortcut-row">
                <span class="kbd-group">
                  <kbd>Esc</kbd>
                </span>
                <span>{{ t("equipmentLib.shortcutFocus") }}</span>
              </div>
              <div class="shortcut-row">
                <span class="kbd-group">
                  <kbd>3</kbd><kbd>2</kbd>
                </span>
                <span>{{ t("equipmentLib.shortcutSwitchView") }}</span>
              </div>
            </div>
          </div>

          <!-- 3D WebGL Canvas Host (100% height, mounted only when active) -->
          <div
            v-else-if="viewMode === '3d' && activeModelKey"
            ref="canvasHost"
            class="canvas-host"
          />

          <!-- 2D SVG Schematic Stage -->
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

          <!-- Empty 2D / 3D placeholder notes -->
          <div v-else-if="viewMode === '2d'" class="no-asset-overlay">
            <Box :size="32" :stroke-width="1.5" />
            <p>{{ t("equipmentLib.no2dNote") }}</p>
          </div>
          <div v-else class="no-asset-overlay">
            <Box :size="32" :stroke-width="1.5" />
            <p>{{ t("equipmentLib.no3dNote") }}</p>
          </div>

          <!-- Floating Part Inspector HUD Card (bottom corner) -->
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

    <!-- Draggable Opposite Side Inspector Resizer (RTL/LTR aware) -->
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

    <!-- Docked Opposite Side Inspector Tool Window (closed by default) -->
    <aside
      v-if="inspectorVisible && selectedItem"
      class="inspector-pane"
      :style="{ '--inspector-width': `${inspectorWidth}px` }"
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
            @click="inspectorOpen = false"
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
              @click="detailsAccordionOpen = !detailsAccordionOpen"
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
                  <span class="detail-row-k" dir="auto">{{
                    t(row.keyKey)
                  }}</span>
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
              @click="selectStructurePart(part)"
            >
              <Cuboid :size="14" class="struct-ico" />
              <span class="struct-text">
                <span class="struct-name" dir="auto">{{
                  t(part.nameKey)
                }}</span>
                <span class="struct-role" dir="auto">{{
                  t(part.roleKey)
                }}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </aside>

    <!-- Opposite Vertical Tool Window Rail (Left in RTL, Right in LTR) -->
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
/* =========================================================================
   Android Studio / JetBrains New UI Desktop Workspace Shell
   - Start Rail + Explorer Sidebar | 100%-Height Viewport | Opposite Inspector + End Rail
   - Strict CSS logical properties & zero RTL scaleX transforms
   - Native desktop feel: user-select: none on chrome, text selectable on values/inputs
   ========================================================================= */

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

/* Slim Vertical Tool Window Rails */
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

/* Collapsible Explorer Sidebar */
.explorer-pane {
  width: var(--sidebar-width, 340px);
  flex: 0 0 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--bg-panel);
  overflow: hidden;
}

.explorer-header,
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

.explorer-title,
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

.explorer-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 10px 8px;
  border-bottom: 1px solid var(--border-subtle);
}

.search-box {
  height: 32px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 9px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.search-box:focus-within {
  border-color: var(--accent-gold);
}

.search-ico {
  color: var(--text-muted);
  flex: 0 0 auto;
}

.search-box input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 0.8rem;
  outline: none;
  user-select: text;
  -webkit-user-select: text;
}

.search-clear {
  border: none;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  padding: 1px;
  display: inline-flex;
}

.search-clear:hover {
  color: var(--text-primary);
}

/* 3-Segment Domain Tabs */
.domain-tabs {
  display: grid;
  grid-template-columns: auto 1fr 1fr;
  gap: 2px;
  padding: 2px;
  background: var(--bg-app);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
}

.domain-tab {
  min-width: 0;
  border: none;
  border-radius: var(--radius-xs);
  padding: 5px 8px;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-muted);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.domain-tab:hover {
  color: var(--text-primary);
}

.domain-tab.active {
  color: var(--accent-gold);
  background: var(--bg-panel-elevated);
}

/* Collapsible Project Tree */
.tree-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 4px 0 12px;
}

.tree-empty {
  padding: 18px 12px;
  font-size: 0.76rem;
  color: var(--text-muted);
  text-align: center;
}

.tree-group {
  display: flex;
  flex-direction: column;
}

.tree-folder-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  text-align: start;
}

.tree-folder-row:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.folder-chev {
  color: var(--text-muted);
  flex: 0 0 auto;
}

.folder-ico {
  color: var(--accent-gold);
  opacity: 0.85;
  flex: 0 0 auto;
}

.folder-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.folder-count {
  font-size: 0.64rem;
  color: var(--text-muted);
  flex: 0 0 auto;
}

.tree-children {
  display: flex;
  flex-direction: column;
}

.tree-item-row {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding-block: 7px;
  padding-inline: 16px 10px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  text-align: start;
  cursor: pointer;
  transition: background 0.1s ease;
}

.tree-item-row:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.tree-item-row.active {
  background: var(--bg-panel-elevated);
  color: var(--text-primary);
}

.tree-item-row.active::before {
  content: "";
  position: absolute;
  inset-block: 3px;
  inset-inline-start: 0;
  width: 2px;
  background: var(--accent-gold);
}

.tree-item-ico {
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  transition: border-color 0.12s ease, color 0.12s ease, background 0.12s ease;
}

.tree-item-row:hover .tree-item-ico {
  border-color: var(--border-strong);
  color: var(--accent-gold);
}

.tree-item-row.active .tree-item-ico {
  border-color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
  color: var(--accent-gold);
}

.tree-item-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tree-item-title {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  unicode-bidi: plaintext;
}

.tree-item-sub {
  font-size: 0.7rem;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-badges {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: 0 0 auto;
}

.micro-badge {
  font-size: 0.6rem;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: var(--radius-xs);
  line-height: 1.25;
}

.micro-badge.b3d {
  color: var(--status-info);
  background: rgba(6, 182, 212, 0.14);
  border: 1px solid rgba(6, 182, 212, 0.35);
}

.micro-badge.b2d {
  color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.35);
}

/* Hairline Vertical Resizers */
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

/* Main Editor Column (100% Height Viewport) */
.editor-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-app);
}

/* Top Breadcrumb & Quick Variant Selector Bar */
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

/* Viewport Shell */
.viewport-shell {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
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

/* Android Studio Empty Welcome State */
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

/* Floating Part Inspector HUD Card (bottom corner) */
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

/* Opposite Docked Side Inspector Tool Window */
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

/* 2-Column Scannable Quick Specs Grid */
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

/* Collapsible Accordion for Long Notes */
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

/* Full-Height Parts Structure Tab */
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

@media (max-width: 1180px) {
  .hide-narrow {
    display: none;
  }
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

  .explorer-pane,
  .inspector-pane {
    width: 100%;
    max-height: 36vh;
    border-bottom: 1px solid var(--border-subtle);
  }

  .side-resizer {
    display: none;
  }

  .viewer-stage {
    min-height: 50vh;
  }
}
</style>
