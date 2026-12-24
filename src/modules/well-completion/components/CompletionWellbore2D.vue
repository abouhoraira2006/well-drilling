<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  AlertTriangle,
  Crosshair,
  Eye,
  EyeOff,
  Info,
  Layers,
  Pencil,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-vue-next";
import type {
  CompletionSlotType,
  CompletionState,
  CompletionStepOutput,
  CompletionStringItem,
} from "../../../types/completion";
import type { UnitSystem } from "../../../utils/units";
import { fmtDepth, fmtPressure } from "../../../utils/units";
import {
  COMPLETION_PALETTE,
  SLOT_LABEL_KEYS,
  TUBING_SIZE_OPTIONS,
  findPaletteEntry,
  isSlotCompatible,
  paletteVariantsForModel,
  type CompletionPaletteEntry,
} from "../catalogMap";
import WellDepthNavigator, { type DepthMarker } from "../../../components/WellDepthNavigator.vue";

const props = defineProps<{
  state: CompletionState | null;
  output: CompletionStepOutput | null;
  draggingEntry: CompletionPaletteEntry | null;
  unitSystem: UnitSystem;
}>();

const emit = defineEmits<{
  (event: "drop-item", slot: CompletionSlotType, entry: CompletionPaletteEntry): void;
  (event: "remove", slot: CompletionSlotType): void;
  (event: "remove-by-id", id: string): void;
  (
    event: "update",
    slot: CompletionSlotType,
    patch: { depth_m?: number; variant?: string | null; od_mm?: number }
  ): void;
  (
    event: "update-by-id",
    id: string,
    patch: { depth_m?: number; variant?: string | null; od_mm?: number }
  ): void;
}>();

const { t } = useI18n();

const canvasRef = ref<HTMLElement | null>(null);
const depthInputRef = ref<HTMLInputElement | null>(null);
const selectedItemId = ref<string | null>(null);
const hoverItemId = ref<string | null>(null);
const hoverDropSlot = ref<CompletionSlotType | null>(null);
const zoom = ref(1);
const showInfo = ref(true);
const fitW = ref(420);
const fitH = ref(564);
const navDepthM = ref(0);
const navVisibleSpanM = ref<number | undefined>(undefined);
let suppressScrollSync = false;

const VIEWBOX_W = 640;
const VIEWBOX_H = 860;

// SVG geometry constants (viewBox 0 0 640 860)
const CX = 290;
const Y_SURFACE = 128;
const Y_TD = 800;

const DROP_ZONES: { slot: CompletionSlotType; yTop: number; yBottom: number }[] = [
  { slot: "wellhead_tree", yTop: 32, yBottom: 132 },
  { slot: "safety_valve", yTop: 145, yBottom: 255 },
  { slot: "downhole_accessory", yTop: 260, yBottom: 510 },
  { slot: "packer", yTop: 515, yBottom: 625 },
  { slot: "lower_completion", yTop: 630, yBottom: 805 },
];

const profile = computed(() => props.state?.well_profile ?? null);
const items = computed(() => props.state?.string_items ?? []);
const phase = computed(() => props.state?.phase ?? "designing");
const isDesigning = computed(() => phase.value === "designing");
const isProducing = computed(() => phase.value === "producing");
const isPerforated = computed(
  () =>
    Boolean(props.state?.perforated) ||
    phase.value === "perforated" ||
    phase.value === "producing"
);
const isOpenHole = computed(() => Boolean(profile.value?.open_hole));
const targetDepth = computed(() => Math.max(200, profile.value?.target_depth_m ?? 3500));

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function depthToY(depthM: number): number {
  const frac = clamp(depthM, 0, targetDepth.value) / targetDepth.value;
  return Y_SURFACE + frac * (Y_TD - Y_SURFACE);
}

function yToDepth(svgY: number): number {
  const frac = clamp((svgY - Y_SURFACE) / (Y_TD - Y_SURFACE), 0, 1);
  return Math.round(frac * targetDepth.value);
}

// Telescoping casing shoe depths
const surfaceShoeM = computed(() => Math.round(targetDepth.value * 0.18));
const interShoeM = computed(() => Math.round(targetDepth.value * 0.55));
const prodShoeM = computed(() =>
  Math.round(targetDepth.value * (isOpenHole.value ? 0.84 : 0.9))
);
const reservoirTopM = computed(() => Math.round(targetDepth.value * 0.86));

const surfaceShoeY = computed(() => depthToY(surfaceShoeM.value));
const interShoeY = computed(() => depthToY(interShoeM.value));
const prodShoeY = computed(() => depthToY(prodShoeM.value));
const reservoirTopY = computed(() => depthToY(reservoirTopM.value));

// Active tubing half-width mapped from selected_tubing_size
const tubingHalfW = computed(() => {
  const size = props.state?.selected_tubing_size ?? '3-1/2"';
  const idx = TUBING_SIZE_OPTIONS.findIndex((o) => o.size === size);
  const widths = [5.5, 7.0, 8.5, 10.5];
  return widths[idx >= 0 ? idx : 2];
});

// Rough open-hole wall path from prodShoeY to Y_TD
const openHolePaths = computed(() => {
  const y0 = prodShoeY.value;
  const y1 = Y_TD;
  const steps = 14;
  const dy = (y1 - y0) / steps;
  let leftD = `M ${CX - 26} ${y0}`;
  let rightD = `M ${CX + 26} ${y0}`;
  for (let i = 1; i <= steps; i++) {
    const y = y0 + i * dy;
    const jitter = i % 2 === 0 ? 3 : -2.5;
    leftD += ` L ${CX - 26 + jitter} ${y.toFixed(1)}`;
    rightD += ` L ${CX + 26 - jitter} ${y.toFixed(1)}`;
  }
  return { leftD, rightD };
});

// Sorted items & item key helper
function itemKey(item: CompletionStringItem, idx: number): string {
  return item.id && item.id.length > 0 ? item.id : `${item.slot}-${item.model_key}-${idx}`;
}

const sortedItems = computed(() =>
  items.value
    .map((item, idx) => ({ item, key: itemKey(item, idx) }))
    .sort((a, b) => a.item.depth_m - b.item.depth_m)
);

const surfaceItems = computed(() =>
  sortedItems.value.filter(({ item }) => item.slot === "wellhead_tree")
);

const downholeItems = computed(() =>
  sortedItems.value.filter(({ item }) => item.slot !== "wellhead_tree")
);

const hasWellheadSpool = computed(() =>
  surfaceItems.value.some(({ item }) => item.model_key === "wellhead_spool")
);
const hasXmasTree = computed(() =>
  surfaceItems.value.some(({ item }) => item.model_key === "xmas_tree")
);
const hasProdChoke = computed(() =>
  surfaceItems.value.some(({ item }) => item.model_key === "prod_choke")
);
const hasBpv = computed(() =>
  surfaceItems.value.some(({ item }) => item.model_key === "bpv_wellhead_plug")
);

const packerItem = computed(
  () => downholeItems.value.find(({ item }) => item.slot === "packer") ?? null
);

const scssvItem = computed(
  () =>
    downholeItems.value.find(({ item }) => item.model_key === "scssv_valve") ?? null
);

// Smart anti-overlap visual Y positions for downhole tools
function toolHalfHeight(item: CompletionStringItem): number {
  if (
    item.model_key === "slotted_liner" ||
    item.model_key === "wire_wrapped_screen" ||
    item.model_key === "perforating_gun"
  ) {
    return 20;
  }
  if (item.model_key === "spm_gas_lift" || item.slot === "packer") {
    return 16;
  }
  if (item.model_key === "landing_nipple") {
    return 11;
  }
  return 14;
}

const downholeVisualY = computed<Map<string, number>>(() => {
  const map = new Map<string, number>();
  const entries = downholeItems.value.map(({ item, key }) => ({
    key,
    halfH: toolHalfHeight(item),
    y: clamp(depthToY(item.depth_m), Y_SURFACE + 28, Y_TD - 14),
  }));

  const MIN_CLEARANCE = 6;
  // Forward pass: push overlapping tools downward
  for (let i = 1; i < entries.length; i++) {
    const minAllowed = entries[i - 1].y + entries[i - 1].halfH + entries[i].halfH + MIN_CLEARANCE;
    if (entries[i].y < minAllowed) {
      entries[i].y = minAllowed;
    }
  }
  // Backward pass: clamp bottom at TD and push upward if needed
  for (let i = entries.length - 1; i >= 0; i--) {
    const maxAllowed = Y_TD - entries[i].halfH - 4;
    if (entries[i].y > maxAllowed) {
      entries[i].y = maxAllowed;
    }
    if (i > 0) {
      const prevMax = entries[i].y - (entries[i - 1].halfH + entries[i].halfH + MIN_CLEARANCE);
      if (entries[i - 1].y > prevMax) {
        entries[i - 1].y = Math.max(Y_SURFACE + 28, prevMax);
      }
    }
  }

  for (const e of entries) {
    map.set(e.key, e.y);
  }
  return map;
});

function toolY(key: string, depthM: number): number {
  return downholeVisualY.value.get(key) ?? depthToY(depthM);
}

// Continuous tubing bottom Y: spans from surface wellhead down to deepest downhole tool
const tubingBottomY = computed(() => {
  if (!downholeItems.value.length) return Y_SURFACE + 56;
  const maxY = Math.max(
    ...downholeItems.value.map(({ item, key }) => toolY(key, item.depth_m))
  );
  return Math.max(Y_SURFACE + 40, maxY);
});

// Perforation tunnel Y positions inside the reservoir interval
const perfLevelsY = computed(() => {
  const top = Math.max(reservoirTopY.value + 14, prodShoeY.value - 24);
  const bottom = Y_TD - 12;
  if (bottom <= top) return [Y_TD - 24];
  const count = 4;
  return Array.from({ length: count }, (_, i) => top + (i / (count - 1)) * (bottom - top));
});

// Depth ruler ticks + key engineering markers
const rulerTicks = computed(() => {
  const td = targetDepth.value;
  const fracs = [0, 0.25, 0.5, 0.75, 1];
  return fracs.map((f) => ({
    depth: Math.round(td * f),
    y: depthToY(td * f),
  }));
});

const keyMarkers = computed(() => {
  const list: { label: string; depth: number; y: number; color: string }[] = [
    {
      label: "13-3/8\"",
      depth: surfaceShoeM.value,
      y: surfaceShoeY.value,
      color: "var(--text-muted)",
    },
    {
      label: "9-5/8\"",
      depth: interShoeM.value,
      y: interShoeY.value,
      color: "var(--text-muted)",
    },
    {
      label: "7\"",
      depth: prodShoeM.value,
      y: prodShoeY.value,
      color: "var(--accent-gold)",
    },
  ];
  if (packerItem.value) {
    list.push({
      label: "Pkr",
      depth: packerItem.value.item.depth_m,
      y: depthToY(packerItem.value.item.depth_m),
      color: "var(--status-info)",
    });
  }
  return list;
});

const navMarkers = computed<DepthMarker[]>(() => {
  const list: DepthMarker[] = [
    { depthM: 0, label: "GL / 0 m", kind: "surface" },
    { depthM: surfaceShoeM.value, label: '13-3/8" Shoe', kind: "casing" },
    { depthM: interShoeM.value, label: '9-5/8" Shoe', kind: "casing" },
    { depthM: prodShoeM.value, label: '7" Shoe', kind: "casing", color: "var(--accent-gold)" },
    { depthM: reservoirTopM.value, label: t("completion.schematic.productionZone"), kind: "reservoir" },
  ];
  for (const { item } of downholeItems.value) {
    list.push({
      depthM: item.depth_m,
      label: shortLabelForItem(item),
      kind: "tool",
    });
  }
  return list;
});

function shortLabelForItem(item: CompletionStringItem): string {
  const entry = findPaletteEntry(item.model_key, item.variant);
  return entry ? entry.shortCode : item.model_key;
}

function fullLabelForItem(item: CompletionStringItem): string {
  const entry = findPaletteEntry(item.model_key, item.variant);
  return entry ? t(entry.labelKey) : item.model_key;
}

// Compute non-overlapping callout pills on the right side (x = 468..630)
interface CalloutEntry {
  key: string;
  item: CompletionStringItem;
  anchorX: number;
  anchorY: number;
  pillY: number;
  label: string;
  depthText: string;
}

const callouts = computed<CalloutEntry[]>(() => {
  const raw: CalloutEntry[] = [];

  for (const { item, key } of sortedItems.value) {
    let anchorY =
      item.slot === "wellhead_tree" ? depthToY(item.depth_m) : toolY(key, item.depth_m);
    let anchorX = CX + tubingHalfW.value + 6;

    if (item.slot === "wellhead_tree") {
      if (item.model_key === "xmas_tree") {
        anchorY = 66;
        anchorX = CX + 22;
      } else if (item.model_key === "prod_choke") {
        anchorY = 86;
        anchorX = CX + 54;
      } else if (item.model_key === "bpv_wellhead_plug") {
        anchorY = 104;
        anchorX = CX + 14;
      } else {
        anchorY = 122;
        anchorX = CX + 28;
      }
    } else if (item.slot === "packer") {
      anchorX = CX + 35;
    } else if (item.model_key === "spm_gas_lift") {
      anchorX = CX + tubingHalfW.value + 13;
    }

    raw.push({
      key,
      item,
      anchorX,
      anchorY,
      pillY: anchorY,
      label: shortLabelForItem(item),
      depthText: fmtDepth(item.depth_m, props.unitSystem, 0),
    });
  }

  // De-overlap pills vertically (minimum 26px spacing)
  raw.sort((a, b) => a.anchorY - b.anchorY);
  const MIN_GAP = 26;
  for (let i = 1; i < raw.length; i++) {
    if (raw[i].pillY - raw[i - 1].pillY < MIN_GAP) {
      raw[i].pillY = raw[i - 1].pillY + MIN_GAP;
    }
  }
  // Clamp bottom if pushed past viewBox
  for (let i = raw.length - 1; i >= 0; i--) {
    if (raw[i].pillY > 838) {
      raw[i].pillY = 838;
      if (i > 0 && raw[i].pillY - raw[i - 1].pillY < MIN_GAP) {
        raw[i - 1].pillY = raw[i].pillY - MIN_GAP;
      }
    }
  }
  return raw;
});

const selectedRecord = computed(() => {
  if (!selectedItemId.value) return null;
  return sortedItems.value.find((r) => r.key === selectedItemId.value) ?? null;
});

const selectedItem = computed(() => selectedRecord.value?.item ?? null);
const selectedVariants = computed(() =>
  selectedItem.value ? paletteVariantsForModel(selectedItem.value.model_key) : []
);

function selectTool(key: string) {
  selectedItemId.value = key;
}

function focusDepthEditor(key: string) {
  selectedItemId.value = key;
  setTimeout(() => {
    depthInputRef.value?.focus();
    depthInputRef.value?.select();
  }, 20);
}

function removeTool(item: CompletionStringItem, key: string) {
  if (!isDesigning.value) return;
  if (item.id) {
    emit("remove-by-id", item.id);
  } else {
    emit("remove", item.slot);
  }
  if (selectedItemId.value === key) {
    selectedItemId.value = null;
  }
}

function updateTool(
  item: CompletionStringItem,
  patch: { depth_m?: number; variant?: string | null; od_mm?: number }
) {
  if (!isDesigning.value) return;
  if (item.id) {
    emit("update-by-id", item.id, patch);
  } else {
    emit("update", item.slot, patch);
  }
}

function onDepthInput(event: Event) {
  if (!selectedItem.value) return;
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(value)) updateTool(selectedItem.value, { depth_m: value });
}

function onOdInput(event: Event) {
  if (!selectedItem.value) return;
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(value) && value > 0) updateTool(selectedItem.value, { od_mm: value });
}

function onVariantInput(event: Event) {
  if (!selectedItem.value) return;
  const value = (event.target as HTMLSelectElement).value;
  updateTool(selectedItem.value, { variant: value === "__base__" ? null : value });
}

// Drag & Drop handlers
function slotCompatible(slot: CompletionSlotType): boolean {
  return isSlotCompatible(props.draggingEntry, slot);
}

function entryFromTransfer(transfer: DataTransfer | null): CompletionPaletteEntry | null {
  const id = transfer?.getData("application/x-well-completion-item");
  if (id) {
    const found = COMPLETION_PALETTE.find((e) => e.id === id);
    if (found) return found;
  }
  const modelKey = transfer?.getData("text/plain");
  if (modelKey) {
    return COMPLETION_PALETTE.find((e) => e.modelKey === modelKey) ?? null;
  }
  return props.draggingEntry;
}

function onDragOver(event: DragEvent, slot: CompletionSlotType) {
  if (!slotCompatible(slot)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  hoverDropSlot.value = slot;
}

function onDragLeave(slot: CompletionSlotType) {
  if (hoverDropSlot.value === slot) hoverDropSlot.value = null;
}

function onDrop(event: DragEvent, slot: CompletionSlotType) {
  const entry = entryFromTransfer(event.dataTransfer ?? null);
  hoverDropSlot.value = null;
  if (!isSlotCompatible(entry, slot)) return;
  event.preventDefault();
  if (entry) {
    emit("drop-item", slot, entry);
  }
}

// Fit-to-view + local pinch/wheel zoom & reset view
function updateFitSize() {
  const el = canvasRef.value;
  if (!el) return;
  const availW = Math.max(200, el.clientWidth - 16);
  const availH = Math.max(240, el.clientHeight - 16);
  const scale = Math.min(availW / VIEWBOX_W, availH / VIEWBOX_H);
  fitW.value = Math.max(180, Math.round(VIEWBOX_W * scale));
  fitH.value = Math.max(240, Math.round(VIEWBOX_H * scale));
  syncNavFromCanvasScroll();
}

function syncNavFromCanvasScroll() {
  const el = canvasRef.value;
  if (!el || suppressScrollSync) return;
  const stageH = Math.max(1, fitH.value * zoom.value);
  const centerPx = el.scrollTop + el.clientHeight / 2 - 8;
  const svgY = (centerPx / stageH) * VIEWBOX_H;
  navDepthM.value = yToDepth(svgY);

  const visibleSvgH = (el.clientHeight / stageH) * VIEWBOX_H;
  const spanM = Math.round((visibleSvgH / (Y_TD - Y_SURFACE)) * targetDepth.value);
  navVisibleSpanM.value = Math.min(targetDepth.value, Math.max(50, spanM));
}

async function onNavJumpToDepth(depthM: number) {
  navDepthM.value = depthM;
  const el = canvasRef.value;
  if (!el) return;

  if (zoom.value < 1.35) {
    zoom.value = 1.45;
    await nextTick();
  }

  const stageH = Math.max(1, fitH.value * zoom.value);
  const targetPx = (depthToY(depthM) / VIEWBOX_H) * stageH + 8;
  const nextScrollTop = Math.max(0, targetPx - el.clientHeight / 2);

  suppressScrollSync = true;
  el.scrollTop = nextScrollTop;
  syncNavFromCanvasScroll();
  requestAnimationFrame(() => {
    suppressScrollSync = false;
  });
}

async function adjustZoom(delta: number) {
  zoom.value = Number(clamp(zoom.value + delta, 0.75, 2.5).toFixed(2));
  await nextTick();
  syncNavFromCanvasScroll();
}

async function resetView() {
  zoom.value = 1;
  updateFitSize();
  await nextTick();
  if (canvasRef.value) {
    canvasRef.value.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }
  syncNavFromCanvasScroll();
}

async function onCanvasWheel(event: WheelEvent) {
  if (!event.ctrlKey) return;
  event.preventDefault();
  event.stopPropagation();

  const el = canvasRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const cx = event.clientX - rect.left;
  const cy = event.clientY - rect.top;
  const oldW = Math.max(1, fitW.value * zoom.value);
  const oldH = Math.max(1, fitH.value * zoom.value);
  const fx = (el.scrollLeft + cx) / oldW;
  const fy = (el.scrollTop + cy) / oldH;

  const factor = Math.exp(-event.deltaY * 0.008);
  const nextZoom = clamp(zoom.value * factor, 0.75, 2.5);
  zoom.value = Number(nextZoom.toFixed(3));

  await nextTick();
  const newW = fitW.value * zoom.value;
  const newH = fitH.value * zoom.value;
  el.scrollLeft = Math.max(0, fx * newW - cx);
  el.scrollTop = Math.max(0, fy * newH - cy);
  syncNavFromCanvasScroll();
}

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  updateFitSize();
  if (canvasRef.value) {
    canvasRef.value.addEventListener("wheel", onCanvasWheel, { passive: false });
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => updateFitSize());
      resizeObserver.observe(canvasRef.value);
    }
  }
});

onUnmounted(() => {
  if (canvasRef.value) {
    canvasRef.value.removeEventListener("wheel", onCanvasWheel);
  }
  resizeObserver?.disconnect();
  resizeObserver = null;
});

function depthLabel(depthM: number): string {
  return fmtDepth(depthM, props.unitSystem, 0);
}
</script>

<template>
  <div class="schematic-panel">
    <!-- Top Header & View Controls -->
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
            @click="showInfo = !showInfo"
          >
            <Eye v-if="showInfo" :size="12" />
            <EyeOff v-else :size="12" />
            <span>{{ t("completion.schematic.toggleInfo") }}</span>
          </button>
          <button
            type="button"
            class="zoom-btn"
            :title="t('completion.schematic.zoomOut')"
            @click="adjustZoom(-0.15)"
          >
            <ZoomOut :size="12" />
          </button>
          <span class="zoom-readout mono ltr-inline">{{ Math.round(zoom * 100) }}%</span>
          <button
            type="button"
            class="zoom-btn"
            :title="t('completion.schematic.zoomIn')"
            @click="adjustZoom(0.15)"
          >
            <ZoomIn :size="12" />
          </button>
          <button
            type="button"
            class="zoom-btn reset-view-btn"
            :title="t('completion.schematic.resetView')"
            @click="resetView"
          >
            <Crosshair :size="12" />
            <span>{{ t("completion.schematic.resetView") }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Scrollable / Zoomable Engineering SVG Canvas -->
    <div class="schematic-body">
      <div
        ref="canvasRef"
        class="schematic-canvas"
        data-viewport-zoom="true"
        @scroll="syncNavFromCanvasScroll"
      >
        <div
          class="svg-stage"
          :style="{
            width: `${Math.round(fitW * zoom)}px`,
            height: `${Math.round(fitH * zoom)}px`,
          }"
        >
        <svg
          viewBox="0 0 640 860"
          class="wellsvg"
          role="img"
          :aria-label="t('completion.schematic.title')"
        >
          <defs>
            <!-- Diagonal Cement Hatching -->
            <pattern
              id="wc-cement-hatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="8" height="8" fill="var(--bg-panel-elevated)" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="var(--border-strong)"
                stroke-width="1.6"
                stroke-opacity="0.75"
              />
            </pattern>

            <!-- Geological Formation Background -->
            <pattern id="wc-formation-strata" width="40" height="24" patternUnits="userSpaceOnUse">
              <line
                x1="0"
                y1="12"
                x2="40"
                y2="12"
                stroke="var(--border-subtle)"
                stroke-width="0.7"
                stroke-dasharray="6 4"
                stroke-opacity="0.55"
              />
            </pattern>

            <!-- Reservoir Sandstone Stippling -->
            <pattern id="wc-reservoir-stipple" width="16" height="14" patternUnits="userSpaceOnUse">
              <rect width="16" height="14" fill="var(--accent-gold)" fill-opacity="0.14" />
              <circle cx="3" cy="4" r="1.1" fill="var(--accent-gold)" fill-opacity="0.45" />
              <circle cx="11" cy="3" r="0.9" fill="var(--accent-orange)" fill-opacity="0.4" />
              <circle cx="7" cy="10" r="1.1" fill="var(--accent-gold)" fill-opacity="0.45" />
              <circle cx="14" cy="11" r="0.8" fill="var(--accent-orange)" fill-opacity="0.35" />
            </pattern>
          </defs>

          <!-- 1. FORMATION & RESERVOIR LAYER -->
          <rect
            x="124"
            :y="Y_SURFACE"
            width="332"
            :height="Y_TD - Y_SURFACE + 42"
            fill="url(#wc-formation-strata)"
          />

          <!-- Ground / Surface Datum Line -->
          <line
            x1="108"
            :y1="Y_SURFACE"
            x2="462"
            :y2="Y_SURFACE"
            stroke="var(--border-strong)"
            stroke-width="2"
          />
          <text v-if="showInfo" x="128" :y="Y_SURFACE - 6" class="svg-mono" fill="var(--text-muted)">
            GL / 0 m
          </text>

          <!-- Reservoir Formation Band -->
          <rect
            x="124"
            :y="reservoirTopY"
            width="332"
            :height="Y_TD - reservoirTopY + 42"
            fill="url(#wc-reservoir-stipple)"
            stroke="var(--accent-orange)"
            stroke-opacity="0.5"
            stroke-width="1"
          />
          <template v-if="showInfo">
            <text x="130" :y="Y_TD + 18" class="svg-tag" fill="var(--accent-gold)">
              {{ t("completion.schematic.productionZone") }}
            </text>
            <text x="130" :y="Y_TD + 32" class="svg-mono" fill="var(--text-secondary)">
              Pr: {{ profile ? fmtPressure(profile.reservoir_pressure_bar, unitSystem, 0) : "—" }} · TD:
              {{ depthLabel(targetDepth) }}
            </text>
          </template>

          <!-- 2. TELESCOPING CASINGS & CEMENT SHEATHS -->
          <!-- 2a. Surface Casing 13-3/8" (0 to surfaceShoeY) -->
          <rect
            :x="CX - 76"
            :y="Y_SURFACE"
            width="12"
            :height="surfaceShoeY - Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <rect
            :x="CX + 64"
            :y="Y_SURFACE"
            width="12"
            :height="surfaceShoeY - Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <line
            :x1="CX - 64"
            :y1="Y_SURFACE"
            :x2="CX - 64"
            :y2="surfaceShoeY"
            stroke="var(--completion-metal)"
            stroke-width="4"
          />
          <line
            :x1="CX + 64"
            :y1="Y_SURFACE"
            :x2="CX + 64"
            :y2="surfaceShoeY"
            stroke="var(--completion-metal)"
            stroke-width="4"
          />
          <!-- Surface Casing Shoe Triangles -->
          <polygon
            :points="`${CX - 66},${surfaceShoeY - 10} ${CX - 66},${surfaceShoeY} ${CX - 76},${surfaceShoeY}`"
            fill="var(--completion-machined)"
          />
          <polygon
            :points="`${CX + 66},${surfaceShoeY - 10} ${CX + 66},${surfaceShoeY} ${CX + 76},${surfaceShoeY}`"
            fill="var(--completion-machined)"
          />
          <text v-if="showInfo" :x="CX - 82" :y="surfaceShoeY - 4" text-anchor="end" class="svg-casing-lbl">
            13-3/8"
          </text>

          <!-- 2b. Intermediate Casing 9-5/8" (0 to interShoeY) -->
          <rect
            :x="CX - 58"
            :y="Y_SURFACE"
            width="10"
            :height="interShoeY - Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <rect
            :x="CX + 48"
            :y="Y_SURFACE"
            width="10"
            :height="interShoeY - Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <line
            :x1="CX - 48"
            :y1="Y_SURFACE"
            :x2="CX - 48"
            :y2="interShoeY"
            stroke="var(--completion-metal)"
            stroke-width="3.5"
          />
          <line
            :x1="CX + 48"
            :y1="Y_SURFACE"
            :x2="CX + 48"
            :y2="interShoeY"
            stroke="var(--completion-metal)"
            stroke-width="3.5"
          />
          <!-- Intermediate Casing Shoe Triangles -->
          <polygon
            :points="`${CX - 50},${interShoeY - 10} ${CX - 50},${interShoeY} ${CX - 59},${interShoeY}`"
            fill="var(--completion-machined)"
          />
          <polygon
            :points="`${CX + 50},${interShoeY - 10} ${CX + 50},${interShoeY} ${CX + 59},${interShoeY}`"
            fill="var(--completion-machined)"
          />
          <text v-if="showInfo" :x="CX - 64" :y="interShoeY - 4" text-anchor="end" class="svg-casing-lbl">
            9-5/8"
          </text>

          <!-- 2c. Production Casing 7" (0 to prodShoeY) -->
          <rect
            :x="CX - 44"
            :y="Y_SURFACE"
            width="9"
            :height="prodShoeY - Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <rect
            :x="CX + 35"
            :y="Y_SURFACE"
            width="9"
            :height="prodShoeY - Y_SURFACE"
            fill="url(#wc-cement-hatch)"
          />
          <!-- Wellbore inner fluid / annulus background -->
          <rect
            :x="CX - 34"
            :y="Y_SURFACE"
            width="68"
            :height="prodShoeY - Y_SURFACE"
            fill="var(--svg-plot-bg)"
          />
          <!-- Annulus Pressure Warning Tint -->
          <rect
            v-if="output && output.annulus_pressure_bar > 0"
            :x="CX - 33"
            :y="Y_SURFACE + 2"
            width="66"
            :height="Math.max(0, (packerItem ? depthToY(packerItem.item.depth_m) : prodShoeY) - Y_SURFACE - 4)"
            fill="var(--status-danger)"
            fill-opacity="0.18"
          />
          <line
            :x1="CX - 35"
            :y1="Y_SURFACE"
            :x2="CX - 35"
            :y2="prodShoeY"
            stroke="var(--completion-metal-dark)"
            stroke-width="3.5"
          />
          <line
            :x1="CX + 35"
            :y1="Y_SURFACE"
            :x2="CX + 35"
            :y2="prodShoeY"
            stroke="var(--completion-metal-dark)"
            stroke-width="3.5"
          />
          <!-- Production Casing Shoe Triangles -->
          <polygon
            :points="`${CX - 37},${prodShoeY - 10} ${CX - 37},${prodShoeY} ${CX - 46},${prodShoeY}`"
            fill="var(--accent-gold)"
          />
          <polygon
            :points="`${CX + 37},${prodShoeY - 10} ${CX + 37},${prodShoeY} ${CX + 46},${prodShoeY}`"
            fill="var(--accent-gold)"
          />
          <text v-if="showInfo" :x="CX - 50" :y="prodShoeY - 4" text-anchor="end" class="svg-casing-lbl" fill="var(--accent-gold)">
            7"
          </text>

          <!-- 2d. Lower Section: Open Hole OR 4-1/2" Production Liner -->
          <template v-if="isOpenHole">
            <rect
              :x="CX - 25"
              :y="prodShoeY"
              width="50"
              :height="Y_TD - prodShoeY"
              fill="var(--svg-plot-bg)"
              fill-opacity="0.7"
            />
            <path
              :d="openHolePaths.leftD"
              fill="none"
              stroke="var(--accent-orange)"
              stroke-width="2.5"
            />
            <path
              :d="openHolePaths.rightD"
              fill="none"
              stroke="var(--accent-orange)"
              stroke-width="2.5"
            />
            <text v-if="showInfo" :x="CX - 32" :y="Y_TD - 6" text-anchor="end" class="svg-casing-lbl">
              Open Hole
            </text>
          </template>
          <template v-else>
            <!-- Liner Cement Sheath -->
            <rect
              :x="CX - 31"
              :y="prodShoeY"
              width="7"
              :height="Y_TD - prodShoeY"
              fill="url(#wc-cement-hatch)"
            />
            <rect
              :x="CX + 24"
              :y="prodShoeY"
              width="7"
              :height="Y_TD - prodShoeY"
              fill="url(#wc-cement-hatch)"
            />
            <rect
              :x="CX - 23"
              :y="prodShoeY"
              width="46"
              :height="Y_TD - prodShoeY"
              fill="var(--svg-plot-bg)"
            />
            <!-- Liner Hanger overlap inside 7" shoe -->
            <rect
              :x="CX - 33"
              :y="prodShoeY - 26"
              width="8"
              height="16"
              fill="var(--completion-elastomer)"
              stroke="var(--completion-machined)"
              stroke-width="1"
            />
            <rect
              :x="CX + 25"
              :y="prodShoeY - 26"
              width="8"
              height="16"
              fill="var(--completion-elastomer)"
              stroke="var(--completion-machined)"
              stroke-width="1"
            />
            <!-- 4-1/2" Liner Walls -->
            <line
              :x1="CX - 24"
              :y1="prodShoeY - 28"
              :x2="CX - 24"
              :y2="Y_TD"
              stroke="var(--completion-metal)"
              stroke-width="3"
            />
            <line
              :x1="CX + 24"
              :y1="prodShoeY - 28"
              :x2="CX + 24"
              :y2="Y_TD"
              stroke="var(--completion-metal)"
              stroke-width="3"
            />
            <!-- Liner Shoe Triangles -->
            <polygon
              :points="`${CX - 25},${Y_TD - 8} ${CX - 25},${Y_TD} ${CX - 32},${Y_TD}`"
              fill="var(--completion-machined)"
            />
            <polygon
              :points="`${CX + 25},${Y_TD - 8} ${CX + 25},${Y_TD} ${CX + 32},${Y_TD}`"
              fill="var(--completion-machined)"
            />
            <text v-if="showInfo" :x="CX - 35" :y="Y_TD - 4" text-anchor="end" class="svg-casing-lbl">
              4-1/2"
            </text>
          </template>

          <!-- 3. PERFORATIONS & PRODUCTION FLOW ARROWS -->
          <g v-if="isPerforated" class="perf-tunnels">
            <g v-for="(py, idx) in perfLevelsY" :key="`perf-${idx}`">
              <!-- Left lateral perforation tunnel -->
              <polygon
                :points="`${CX - 22},${py - 2} ${CX - 54},${py} ${CX - 22},${py + 2}`"
                fill="var(--status-safe)"
                fill-opacity="0.85"
              />
              <!-- Right lateral perforation tunnel -->
              <polygon
                :points="`${CX + 22},${py - 2} ${CX + 54},${py} ${CX + 22},${py + 2}`"
                fill="var(--status-safe)"
                fill-opacity="0.85"
              />
              <!-- Inflow arrows ONLY while phase === 'producing' -->
              <template v-if="isProducing">
                <path
                  :d="`M ${CX - 66} ${py} L ${CX - 56} ${py} M ${CX - 60} ${py - 3} L ${CX - 56} ${py} L ${CX - 60} ${py + 3}`"
                  fill="none"
                  stroke="var(--completion-production)"
                  stroke-width="1.5"
                />
                <path
                  :d="`M ${CX + 66} ${py} L ${CX + 56} ${py} M ${CX + 60} ${py - 3} L ${CX + 56} ${py} L ${CX + 60} ${py + 3}`"
                  fill="none"
                  stroke="var(--completion-production)"
                  stroke-width="1.5"
                />
              </template>
            </g>
          </g>

          <!-- 4. DEPTH RULER (LEFT) -->
          <g v-if="showInfo" class="depth-ruler">
            <line
              x1="104"
              :y1="Y_SURFACE"
              x2="104"
              :y2="Y_TD"
              stroke="var(--border-strong)"
              stroke-width="1.2"
            />
            <g v-for="tick in rulerTicks" :key="`tick-${tick.depth}`">
              <line
                x1="95"
                :y1="tick.y"
                x2="106"
                :y2="tick.y"
                stroke="var(--border-strong)"
                stroke-width="1.2"
              />
              <text
                x="91"
                :y="tick.y + 3"
                text-anchor="end"
                class="svg-mono"
                fill="var(--text-secondary)"
              >
                {{ depthLabel(tick.depth) }}
              </text>
            </g>
            <!-- Key Engineering Depth Markers -->
            <g v-for="(mk, idx) in keyMarkers" :key="`mk-${idx}`">
              <line
                x1="99"
                :y1="mk.y"
                x2="112"
                :y2="mk.y"
                :stroke="mk.color"
                stroke-width="1.4"
                stroke-dasharray="2 2"
              />
              <text
                x="91"
                :y="mk.y + 3"
                text-anchor="end"
                class="svg-marker-lbl"
                :fill="mk.color"
              >
                {{ mk.label }} · {{ mk.depth }}m
              </text>
            </g>
          </g>

          <!-- 5. CONTINUOUS PRODUCTION TUBING STRING -->
          <g class="continuous-tubing">
            <!-- Tubing Bore -->
            <rect
              :x="CX - tubingHalfW"
              :y="Y_SURFACE"
              :width="tubingHalfW * 2"
              :height="tubingBottomY - Y_SURFACE"
              :fill="isProducing ? 'var(--completion-production)' : 'var(--completion-bore)'"
              :fill-opacity="isProducing ? 0.22 : 0.9"
            />
            <!-- Tubing Walls -->
            <line
              :x1="CX - tubingHalfW"
              :y1="Y_SURFACE"
              :x2="CX - tubingHalfW"
              :y2="tubingBottomY"
              stroke="var(--completion-machined)"
              stroke-width="2.4"
            />
            <line
              :x1="CX + tubingHalfW"
              :y1="Y_SURFACE"
              :x2="CX + tubingHalfW"
              :y2="tubingBottomY"
              stroke="var(--completion-machined)"
              stroke-width="2.4"
            />
            <!-- Upward Production Flow Arrows inside Tubing -->
            <g v-if="isProducing" class="tubing-flow-arrows">
              <path
                v-for="frac in [0.22, 0.45, 0.68, 0.88]"
                :key="`flow-${frac}`"
                :d="`M ${CX} ${Y_SURFACE + frac * (tubingBottomY - Y_SURFACE) + 8} L ${CX} ${Y_SURFACE + frac * (tubingBottomY - Y_SURFACE) - 8} M ${CX - 3} ${Y_SURFACE + frac * (tubingBottomY - Y_SURFACE) - 3} L ${CX} ${Y_SURFACE + frac * (tubingBottomY - Y_SURFACE) - 8} L ${CX + 3} ${Y_SURFACE + frac * (tubingBottomY - Y_SURFACE) - 3}`"
                fill="none"
                stroke="var(--completion-production)"
                stroke-width="1.6"
              />
            </g>
          </g>

          <!-- SCSSV Hydraulic Control Line (runs from SCSSV up to Surface Wellhead) -->
          <path
            v-if="scssvItem"
            :d="`M ${CX - tubingHalfW - 6} ${toolY(scssvItem.key, scssvItem.item.depth_m)} L ${CX - tubingHalfW - 8} ${Y_SURFACE + 4} L ${CX - 22} ${Y_SURFACE - 6}`"
            fill="none"
            stroke="var(--accent-gold)"
            stroke-width="1.4"
            stroke-dasharray="4 3"
          />

          <!-- 6. DROP ZONES (Visible/highlighted during dragover) -->
          <g
            v-for="dz in DROP_ZONES"
            :key="`dz-${dz.slot}`"
            class="drop-zone-group"
            :class="{
              'dz-active': Boolean(draggingEntry) && slotCompatible(dz.slot),
              'dz-hover': hoverDropSlot === dz.slot,
            }"
            @dragover="onDragOver($event, dz.slot)"
            @dragleave="onDragLeave(dz.slot)"
            @drop="onDrop($event, dz.slot)"
          >
            <rect
              x="160"
              :y="dz.yTop"
              width="260"
              :height="dz.yBottom - dz.yTop"
              rx="3"
              class="dz-rect"
            />
            <text
              v-if="Boolean(draggingEntry) && slotCompatible(dz.slot)"
              :x="CX"
              :y="(dz.yTop + dz.yBottom) / 2"
              text-anchor="middle"
              class="dz-hint"
            >
              {{ t(SLOT_LABEL_KEYS[dz.slot]) }} — {{ t("completion.schematic.dropHere") }}
            </text>
          </g>

          <!-- 7. SURFACE WELLHEAD & X-MAS TREE (0 m) -->
          <g class="surface-assembly">
            <!-- Wellhead Spool (Casing Head + Tubing Head + Hanger) -->
            <g
              v-if="hasWellheadSpool"
              class="tool-node"
              :class="{
                selected: surfaceItems.some((s) => s.item.model_key === 'wellhead_spool' && s.key === selectedItemId),
              }"
              @click="selectTool(surfaceItems.find((s) => s.item.model_key === 'wellhead_spool')!.key)"
            >
              <!-- Casing Head Flange -->
              <rect
                :x="CX - 34"
                :y="Y_SURFACE - 8"
                width="68"
                height="8"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <!-- Tubing Head Spool -->
              <rect
                :x="CX - 22"
                :y="Y_SURFACE - 22"
                width="44"
                height="14"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <!-- Tubing Hanger -->
              <polygon
                :points="`${CX - 14},${Y_SURFACE - 22} ${CX + 14},${Y_SURFACE - 22} ${CX + tubingHalfW},${Y_SURFACE} ${CX - tubingHalfW},${Y_SURFACE}`"
                fill="var(--completion-copper)"
                stroke="var(--completion-machined)"
                stroke-width="1"
              />
            </g>

            <!-- X-mas Tree (Master Valve + Kill Wing Left + Prod Wing + Choke + Bent Flowline Right) -->
            <g
              v-if="hasXmasTree"
              class="tool-node"
              :class="{
                selected: surfaceItems.some((s) => s.item.model_key === 'xmas_tree' && s.key === selectedItemId),
              }"
              @click="selectTool(surfaceItems.find((s) => s.item.model_key === 'xmas_tree')!.key)"
            >
              <!-- Lower & Upper Master Valves -->
              <rect
                :x="CX - 12"
                :y="Y_SURFACE - 48"
                width="24"
                height="26"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Flow Cross / Tee -->
              <rect
                :x="CX - 14"
                :y="Y_SURFACE - 66"
                width="28"
                height="18"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Swab Valve & Tree Cap -->
              <rect
                :x="CX - 10"
                :y="Y_SURFACE - 84"
                width="20"
                height="18"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <rect
                :x="CX - 13"
                :y="Y_SURFACE - 90"
                width="26"
                height="6"
                rx="1"
                fill="var(--completion-machined)"
              />

              <!-- KILL WING (Left: Straight Wing Valve + Kill Flange) -->
              <line
                :x1="CX - 14"
                :y1="Y_SURFACE - 57"
                :x2="CX - 54"
                :y2="Y_SURFACE - 57"
                stroke="var(--completion-metal)"
                stroke-width="5"
              />
              <!-- Kill Wing Gate Valve -->
              <rect
                :x="CX - 42"
                :y="Y_SURFACE - 65"
                width="16"
                height="16"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <line
                :x1="CX - 34"
                :y1="Y_SURFACE - 65"
                :x2="CX - 34"
                :y2="Y_SURFACE - 73"
                stroke="var(--completion-machined)"
                stroke-width="2"
              />
              <line
                :x1="CX - 40"
                :y1="Y_SURFACE - 73"
                :x2="CX - 28"
                :y2="Y_SURFACE - 73"
                stroke="var(--status-danger)"
                stroke-width="2"
              />
              <!-- Kill Blind Flange -->
              <line
                :x1="CX - 55"
                :y1="Y_SURFACE - 64"
                :x2="CX - 55"
                :y2="Y_SURFACE - 50"
                stroke="var(--completion-machined)"
                stroke-width="3"
              />
              <text v-if="showInfo" :x="CX - 60" :y="Y_SURFACE - 54" text-anchor="end" class="svg-mono" fill="var(--text-muted)">
                Kill
              </text>

              <!-- PRODUCTION WING (Right: Wing Valve + Choke + Bent Downward Flowline Elbow) -->
              <line
                :x1="CX + 14"
                :y1="Y_SURFACE - 57"
                :x2="CX + 46"
                :y2="Y_SURFACE - 57"
                stroke="var(--completion-metal)"
                stroke-width="5"
              />
              <!-- Prod Wing Valve -->
              <rect
                :x="CX + 22"
                :y="Y_SURFACE - 65"
                width="16"
                height="16"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <circle
                :cx="CX + 30"
                :cy="Y_SURFACE - 71"
                r="4"
                :fill="props.state?.tree_wing_open ? 'var(--status-safe)' : 'var(--status-danger)'"
              />
              <!-- Angled/Bent Downward Flowline Elbow -->
              <path
                :d="`M ${CX + 62} ${Y_SURFACE - 57} L ${CX + 80} ${Y_SURFACE - 57} Q ${CX + 90} ${Y_SURFACE - 57} ${CX + 90} ${Y_SURFACE - 47} L ${CX + 90} ${Y_SURFACE - 16}`"
                fill="none"
                stroke="var(--completion-metal)"
                stroke-width="5"
              />
              <!-- Flowline Production Arrow when producing -->
              <path
                v-if="isProducing"
                :d="`M ${CX + 90} ${Y_SURFACE - 40} L ${CX + 90} ${Y_SURFACE - 22} M ${CX + 86} ${Y_SURFACE - 27} L ${CX + 90} ${Y_SURFACE - 22} L ${CX + 94} ${Y_SURFACE - 27}`"
                fill="none"
                stroke="var(--completion-production)"
                stroke-width="2"
              />
            </g>

            <!-- Production Choke (on Production Wing) -->
            <g
              v-if="hasProdChoke"
              class="tool-node"
              :class="{
                selected: surfaceItems.some((s) => s.item.model_key === 'prod_choke' && s.key === selectedItemId),
              }"
              @click="selectTool(surfaceItems.find((s) => s.item.model_key === 'prod_choke')!.key)"
            >
              <polygon
                :points="`${CX + 46},${Y_SURFACE - 65} ${CX + 64},${Y_SURFACE - 57} ${CX + 46},${Y_SURFACE - 49}`"
                fill="var(--accent-gold)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
              <line
                :x1="CX + 55"
                :y1="Y_SURFACE - 61"
                :x2="CX + 55"
                :y2="Y_SURFACE - 73"
                stroke="var(--completion-machined)"
                stroke-width="2"
              />
              <rect
                :x="CX + 49"
                :y="Y_SURFACE - 76"
                width="12"
                height="4"
                fill="var(--accent-gold)"
              />
            </g>

            <!-- BPV Wellhead Plug -->
            <g
              v-if="hasBpv"
              class="tool-node"
              :class="{
                selected: surfaceItems.some((s) => s.item.model_key === 'bpv_wellhead_plug' && s.key === selectedItemId),
              }"
              @click="selectTool(surfaceItems.find((s) => s.item.model_key === 'bpv_wellhead_plug')!.key)"
            >
              <rect
                :x="CX - 6"
                :y="Y_SURFACE - 18"
                width="12"
                height="12"
                rx="2"
                fill="var(--status-info)"
                stroke="var(--completion-machined)"
                stroke-width="1.2"
              />
            </g>
          </g>

          <!-- 8. DOWNHOLE TOOLS ALONG CONTINUOUS TUBING -->
          <g
            v-for="{ item, key } in downholeItems"
            :key="key"
            class="tool-node"
            :class="{
              selected: selectedItemId === key,
              hovered: hoverItemId === key,
            }"
            @click="selectTool(key)"
            @mouseenter="hoverItemId = key"
            @mouseleave="hoverItemId = null"
          >
            <!-- Hitbox -->
            <rect
              :x="CX - 36"
              :y="toolY(key, item.depth_m) - 16"
              width="72"
              height="32"
              fill="transparent"
            />

            <!-- SCSSV / SSCSV -->
            <template v-if="item.model_key === 'scssv_valve' || item.model_key === 'storm_choke_sscsv'">
              <rect
                :x="CX - tubingHalfW - 4"
                :y="toolY(key, item.depth_m) - 12"
                :width="(tubingHalfW + 4) * 2"
                height="24"
                rx="2"
                fill="var(--completion-metal-dark)"
                stroke="var(--accent-gold)"
                stroke-width="1.5"
              />
              <!-- Flapper Gate (vertical = open, horizontal = closed) -->
              <line
                v-if="props.state?.scssv_open"
                :x1="CX - tubingHalfW + 2"
                :y1="toolY(key, item.depth_m) - 8"
                :x2="CX - tubingHalfW + 2"
                :y2="toolY(key, item.depth_m) + 8"
                stroke="var(--status-safe)"
                stroke-width="2.5"
              />
              <line
                v-else
                :x1="CX - tubingHalfW + 1"
                :y1="toolY(key, item.depth_m)"
                :x2="CX + tubingHalfW - 1"
                :y2="toolY(key, item.depth_m)"
                stroke="var(--status-danger)"
                stroke-width="2.8"
              />
            </template>

            <!-- SPM (Side-Pocket Gas Lift Mandrel) - Supports multiple -->
            <template v-else-if="item.model_key === 'spm_gas_lift'">
              <!-- Eccentric side pocket bulge on right side -->
              <path
                :d="`M ${CX + tubingHalfW} ${toolY(key, item.depth_m) - 15} L ${CX + tubingHalfW + 13} ${toolY(key, item.depth_m) - 9} L ${CX + tubingHalfW + 13} ${toolY(key, item.depth_m) + 9} L ${CX + tubingHalfW} ${toolY(key, item.depth_m) + 15} Z`"
                fill="var(--completion-copper)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Seated Gas-Lift Valve inside pocket -->
              <rect
                :x="CX + tubingHalfW + 3"
                :y="toolY(key, item.depth_m) - 6"
                width="6"
                height="12"
                rx="1"
                fill="var(--completion-injection)"
                stroke="var(--completion-bore)"
                stroke-width="0.8"
              />
              <!-- Injection arrow when gas lift active -->
              <path
                v-if="isProducing && (output?.gas_lift_rate_m3_d ?? 0) > 0"
                :d="`M ${CX + tubingHalfW + 24} ${toolY(key, item.depth_m)} L ${CX + tubingHalfW + 14} ${toolY(key, item.depth_m)}`"
                stroke="var(--completion-injection)"
                stroke-width="1.6"
              />
            </template>

            <!-- SSD (Sliding Sleeve) -->
            <template v-else-if="item.model_key === 'ssd_sleeve'">
              <rect
                :x="CX - tubingHalfW - 4"
                :y="toolY(key, item.depth_m) - 11"
                :width="(tubingHalfW + 4) * 2"
                height="22"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <!-- Circulation Ports -->
              <rect
                :x="CX - tubingHalfW - 4"
                :y="toolY(key, item.depth_m) - 3"
                width="5"
                height="6"
                fill="var(--completion-bore)"
              />
              <rect
                :x="CX + tubingHalfW - 1"
                :y="toolY(key, item.depth_m) - 3"
                width="5"
                height="6"
                fill="var(--completion-bore)"
              />
            </template>

            <!-- X / XN Landing Nipple - Supports multiple -->
            <template v-else-if="item.model_key === 'landing_nipple'">
              <rect
                :x="CX - tubingHalfW - 3"
                :y="toolY(key, item.depth_m) - 8"
                :width="(tubingHalfW + 3) * 2"
                height="16"
                fill="var(--completion-metal-dark)"
                stroke="var(--status-info)"
                stroke-width="1.4"
              />
              <!-- Internal Locking Profile / No-Go shoulder for XN -->
              <line
                :x1="CX - tubingHalfW + 1"
                :y1="toolY(key, item.depth_m) - 2"
                :x2="CX - tubingHalfW + 4"
                :y2="toolY(key, item.depth_m) - 2"
                stroke="var(--status-info)"
                stroke-width="2"
              />
              <line
                :x1="CX + tubingHalfW - 4"
                :y1="toolY(key, item.depth_m) - 2"
                :x2="CX + tubingHalfW - 1"
                :y2="toolY(key, item.depth_m) - 2"
                stroke="var(--status-info)"
                stroke-width="2"
              />
              <line
                v-if="item.variant === 'XN'"
                :x1="CX - tubingHalfW + 1"
                :y1="toolY(key, item.depth_m) + 5"
                :x2="CX + tubingHalfW - 1"
                :y2="toolY(key, item.depth_m) + 5"
                stroke="var(--accent-gold)"
                stroke-width="1.5"
                stroke-dasharray="2 2"
              />
            </template>

            <!-- Production Packer (Permanent / Retrievable / Swellable) -->
            <template v-else-if="item.slot === 'packer'">
              <!-- Opposing Slips contacting 7" casing wall -->
              <polygon
                :points="`${CX - 34},${toolY(key, item.depth_m) - 13} ${CX - tubingHalfW - 2},${toolY(key, item.depth_m) - 9} ${CX - 34},${toolY(key, item.depth_m) - 5}`"
                fill="var(--completion-machined)"
              />
              <polygon
                :points="`${CX + 34},${toolY(key, item.depth_m) - 13} ${CX + tubingHalfW + 2},${toolY(key, item.depth_m) - 9} ${CX + 34},${toolY(key, item.depth_m) - 5}`"
                fill="var(--completion-machined)"
              />
              <!-- Elastomer Seal Elements -->
              <rect
                :x="CX - 34"
                :y="toolY(key, item.depth_m) - 5"
                :width="34 - tubingHalfW"
                height="12"
                fill="var(--completion-elastomer)"
                :stroke="props.state?.packer_set ? 'var(--status-safe)' : 'var(--completion-machined)'"
                stroke-width="1.5"
              />
              <rect
                :x="CX + tubingHalfW"
                :y="toolY(key, item.depth_m) - 5"
                :width="34 - tubingHalfW"
                height="12"
                fill="var(--completion-elastomer)"
                :stroke="props.state?.packer_set ? 'var(--status-safe)' : 'var(--completion-machined)'"
                stroke-width="1.5"
              />
              <!-- Bottom Slips -->
              <polygon
                :points="`${CX - 34},${toolY(key, item.depth_m) + 14} ${CX - tubingHalfW - 2},${toolY(key, item.depth_m) + 10} ${CX - 34},${toolY(key, item.depth_m) + 7}`"
                fill="var(--completion-machined)"
              />
              <polygon
                :points="`${CX + 34},${toolY(key, item.depth_m) + 14} ${CX + tubingHalfW + 2},${toolY(key, item.depth_m) + 10} ${CX + 34},${toolY(key, item.depth_m) + 7}`"
                fill="var(--completion-machined)"
              />
            </template>

            <!-- Lower Completion: Slotted Liner / Wire-Wrapped Screen -->
            <template
              v-else-if="item.model_key === 'slotted_liner' || item.model_key === 'wire_wrapped_screen'"
            >
              <rect
                :x="CX - tubingHalfW - 4"
                :y="toolY(key, item.depth_m) - 18"
                :width="(tubingHalfW + 4) * 2"
                height="36"
                fill="var(--completion-metal-dark)"
                stroke="var(--completion-machined)"
                stroke-width="1.3"
              />
              <template v-if="item.model_key === 'slotted_liner'">
                <line
                  v-for="s in 4"
                  :key="`slot-${s}`"
                  :x1="CX - tubingHalfW + (s - 1) * 4.5"
                  :y1="toolY(key, item.depth_m) - 12"
                  :x2="CX - tubingHalfW + (s - 1) * 4.5"
                  :y2="toolY(key, item.depth_m) + 12"
                  stroke="var(--completion-production)"
                  stroke-width="1.4"
                  stroke-dasharray="4 3"
                />
              </template>
              <template v-else>
                <line
                  v-for="w in 7"
                  :key="`wire-${w}`"
                  :x1="CX - tubingHalfW - 4"
                  :y1="toolY(key, item.depth_m) - 14 + (w - 1) * 4.5"
                  :x2="CX + tubingHalfW + 4"
                  :y2="toolY(key, item.depth_m) - 14 + (w - 1) * 4.5"
                  stroke="var(--accent-gold)"
                  stroke-width="1.1"
                />
              </template>
            </template>

            <!-- Lower Completion: Perforating Gun -->
            <template v-else-if="item.model_key === 'perforating_gun'">
              <rect
                :x="CX - tubingHalfW - 3"
                :y="toolY(key, item.depth_m) - 16"
                :width="(tubingHalfW + 3) * 2"
                height="32"
                fill="var(--completion-metal-dark)"
                stroke="var(--accent-orange)"
                stroke-width="1.4"
              />
              <circle
                v-for="c in 4"
                :key="`charge-${c}`"
                :cx="CX + (c % 2 === 0 ? -4 : 4)"
                :cy="toolY(key, item.depth_m) - 10 + (c - 1) * 7"
                r="2.2"
                fill="var(--accent-orange)"
              />
            </template>

            <!-- Lower Completion: Mule Shoe (Beveled Guide) -->
            <template v-else-if="item.model_key === 'mule_shoe'">
              <polygon
                :points="`${CX - tubingHalfW - 2},${toolY(key, item.depth_m) - 8} ${CX + tubingHalfW + 2},${toolY(key, item.depth_m) - 8} ${CX + tubingHalfW + 2},${toolY(key, item.depth_m) + 12} ${CX - tubingHalfW - 2},${toolY(key, item.depth_m) + 2}`"
                fill="var(--completion-metal)"
                stroke="var(--completion-machined)"
                stroke-width="1.4"
              />
            </template>
          </g>

          <!-- 9. RIGHT-SIDE CALLOUT PILLS & LEADER LINES -->
          <g v-if="showInfo" class="callout-layer">
            <g
              v-for="c in callouts"
              :key="`callout-${c.key}`"
              class="callout-group"
              :class="{ selected: selectedItemId === c.key }"
              @click="selectTool(c.key)"
              @mouseenter="hoverItemId = c.key"
              @mouseleave="hoverItemId = null"
            >
              <!-- Leader Line -->
              <polyline
                :points="`${c.anchorX},${c.anchorY} 448,${c.anchorY} 458,${c.pillY} 468,${c.pillY}`"
                fill="none"
                :stroke="selectedItemId === c.key ? 'var(--accent-gold)' : 'var(--border-strong)'"
                :stroke-width="selectedItemId === c.key ? 1.5 : 1"
              />
              <circle
                :cx="c.anchorX"
                :cy="c.anchorY"
                r="2.2"
                :fill="selectedItemId === c.key ? 'var(--accent-gold)' : 'var(--text-secondary)'"
              />

              <!-- Callout Pill -->
              <rect
                x="468"
                :y="c.pillY - 11"
                width="164"
                height="22"
                rx="3"
                class="callout-pill"
              />
              <text x="474" :y="c.pillY + 3" class="svg-callout-name">
                {{ c.label }}
              </text>
              <text
                :x="isDesigning ? 592 : 626"
                :y="c.pillY + 3"
                text-anchor="end"
                class="svg-callout-depth"
              >
                {{ c.depthText }}
              </text>

              <!-- Quick Edit & Delete buttons inside pill when designing -->
              <g
                v-if="isDesigning"
                class="callout-quick-actions"
                @click.stop="focusDepthEditor(c.key)"
              >
                <rect x="596" :y="c.pillY - 8" width="14" height="16" rx="2" class="qa-btn" />
                <text x="603" :y="c.pillY + 3" text-anchor="middle" class="qa-icon">✎</text>
              </g>
              <g
                v-if="isDesigning"
                class="callout-quick-actions danger"
                @click.stop="removeTool(c.item, c.key)"
              >
                <rect x="613" :y="c.pillY - 8" width="15" height="16" rx="2" class="qa-btn-del" />
                <text x="620.5" :y="c.pillY + 3.5" text-anchor="middle" class="qa-icon-del">×</text>
              </g>
            </g>
          </g>
        </svg>
      </div>
      </div>
      <WellDepthNavigator
        class="depth-nav-overlay"
        :min-depth-m="0"
        :max-depth-m="targetDepth"
        :current-depth-m="navDepthM"
        :visible-span-m="navVisibleSpanM"
        :markers="navMarkers"
        @update:current-depth-m="navDepthM = $event"
        @jump-to-depth="onNavJumpToDepth"
      />
    </div>

    <!-- Selected Tool Inline Editor -->
    <div v-if="selectedItem" class="slot-editor">
      <div class="editor-head">
        <span class="editor-title">{{ fullLabelForItem(selectedItem) }}</span>
        <span class="editor-sub mono ltr-inline">
          {{ selectedItem.model_key }}
        </span>
        <div class="editor-head-actions">
          <button
            v-if="isDesigning"
            type="button"
            class="icon-btn danger"
            :title="t('completion.schematic.deleteTool')"
            :aria-label="t('completion.schematic.deleteTool')"
            @click="removeTool(selectedItem, selectedRecord!.key)"
          >
            <Trash2 :size="13" />
          </button>
          <button
            type="button"
            class="icon-btn"
            :title="t('common.close')"
            @click="selectedItemId = null"
          >
            <X :size="13" />
          </button>
        </div>
      </div>

      <div class="editor-grid">
        <label class="field">
          <span>
            <Pencil :size="10" class="inline-ico" />
            {{ t("completion.slotEditor.depth") }}
          </span>
          <input
            ref="depthInputRef"
            type="number"
            step="10"
            min="0"
            :max="targetDepth"
            :value="selectedItem.depth_m"
            :disabled="!isDesigning"
            @change="onDepthInput"
          />
        </label>
        <label class="field">
          <span>{{ t("completion.slotEditor.od") }}</span>
          <input
            type="number"
            step="0.1"
            min="1"
            max="600"
            :value="selectedItem.od_mm"
            :disabled="!isDesigning"
            @change="onOdInput"
          />
        </label>
        <label v-if="selectedVariants.length > 1" class="field field-wide">
          <span>{{ t("completion.slotEditor.variant") }}</span>
          <select
            :value="selectedItem.variant ?? '__base__'"
            :disabled="!isDesigning"
            @change="onVariantInput"
          >
            <option v-for="v in selectedVariants" :key="v.id" :value="v.variant ?? '__base__'">
              {{ t(v.labelKey) }}
            </option>
          </select>
        </label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.schematic-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  background: var(--svg-plot-bg);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

.schematic-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 10px;
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.schematic-heading {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
}

.honesty-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: 6px;
  padding: 2px 6px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  font-size: 0.64rem;
  font-weight: 500;
  color: var(--text-muted);
}

.header-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.well-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.zoom-controls {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  padding: 2px 4px;
}

.zoom-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  padding: 2px 5px;
  font-size: 0.66rem;
  font-weight: 600;
  cursor: pointer;
}

.zoom-btn:hover {
  background: var(--bg-hover);
  color: var(--text-primary);
}

.info-toggle-btn.active {
  color: var(--accent-gold);
  border-color: rgba(245, 158, 11, 0.45);
  background: rgba(245, 158, 11, 0.12);
}

.zoom-readout {
  font-size: 0.66rem;
  color: var(--text-muted);
  padding: 0 3px;
  font-variant-numeric: tabular-nums;
}

.schematic-body {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
}

.schematic-canvas {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 8px;
  padding-inline-end: 62px;
  background: var(--svg-plot-bg);
}

.depth-nav-overlay {
  position: absolute;
  inset-inline-end: 8px;
  top: 8px;
  bottom: 8px;
  z-index: 6;
}

.svg-stage {
  flex-shrink: 0;
  transition: width 0.08s ease, height 0.08s ease;
}

.wellsvg {
  width: 100%;
  height: 100%;
  display: block;
  direction: ltr;
}

.svg-mono {
  font-family: var(--font-mono);
  font-size: 9px;
  font-variant-numeric: tabular-nums;
}

.svg-casing-lbl {
  font-family: var(--font-mono);
  font-size: 8.5px;
  font-weight: 600;
  fill: var(--text-muted);
}

.svg-marker-lbl {
  font-family: var(--font-mono);
  font-size: 8px;
  font-weight: 600;
}

.svg-tag {
  font-size: 10px;
  font-weight: 700;
}

.dz-rect {
  fill: transparent;
  stroke: transparent;
  stroke-width: 1;
  transition: fill 0.12s ease, stroke 0.12s ease;
}

.dz-active .dz-rect {
  fill: var(--status-safe);
  fill-opacity: 0.08;
  stroke: var(--status-safe);
  stroke-dasharray: 4 3;
}

.dz-hover .dz-rect {
  fill: var(--accent-gold);
  fill-opacity: 0.16;
  stroke: var(--accent-gold);
  stroke-width: 1.6;
  stroke-dasharray: none;
}

.dz-hint {
  font-size: 9.5px;
  font-weight: 600;
  fill: var(--status-safe);
}

.tool-node {
  cursor: pointer;
}

.tool-node.selected rect,
.tool-node.selected polygon {
  filter: drop-shadow(0 0 3px var(--accent-gold));
}

.callout-group {
  cursor: pointer;
}

.callout-pill {
  fill: var(--bg-panel-elevated);
  stroke: var(--border-strong);
  stroke-width: 1;
  transition: stroke 0.12s ease, fill 0.12s ease;
}

.callout-group:hover .callout-pill,
.callout-group.selected .callout-pill {
  stroke: var(--accent-gold);
  fill: var(--bg-panel);
}

.svg-callout-name {
  font-size: 8.5px;
  font-weight: 700;
  fill: var(--text-primary);
}

.svg-callout-depth {
  font-family: var(--font-mono);
  font-size: 8.2px;
  fill: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.callout-quick-actions {
  cursor: pointer;
}

.qa-btn {
  fill: var(--bg-control);
  stroke: var(--border-subtle);
  stroke-width: 0.8;
}

.callout-quick-actions:hover .qa-btn {
  stroke: var(--accent-gold);
}

.qa-icon {
  font-size: 8px;
  fill: var(--text-secondary);
}

.qa-btn-del {
  fill: var(--bg-control);
  stroke: var(--border-subtle);
  stroke-width: 0.8;
}

.callout-quick-actions.danger:hover .qa-btn-del {
  fill: var(--btn-danger-bg);
  stroke: var(--status-danger);
}

.qa-icon-del {
  font-size: 10px;
  font-weight: 700;
  fill: var(--status-danger);
}

.slot-editor {
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-panel);
  padding: 7px 10px;
  flex-shrink: 0;
}

.editor-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.editor-title {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--accent-gold);
  text-align: start;
}

.editor-sub {
  font-size: 0.66rem;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.editor-head-actions {
  margin-inline-start: auto;
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-secondary);
  border-radius: var(--radius-xs);
  padding: 3px 5px;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.icon-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.icon-btn.danger:hover {
  color: var(--status-danger);
  border-color: var(--status-danger);
}

.editor-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.65rem;
  color: var(--text-secondary);
  text-align: start;
}

.inline-ico {
  vertical-align: middle;
  margin-inline-end: 3px;
}

.field-wide {
  grid-column: 1 / -1;
}

.field input,
.field select {
  background: var(--bg-control);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  color: var(--text-primary);
  padding: 4px 6px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  direction: ltr;
  user-select: text;
  -webkit-user-select: text;
}

.field select {
  font-family: var(--font-sans);
}

.field input:disabled,
.field select:disabled {
  opacity: 0.55;
}
</style>
