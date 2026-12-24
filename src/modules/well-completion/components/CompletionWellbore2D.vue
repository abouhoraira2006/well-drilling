<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import type {
  CompletionSlotType,
  CompletionState,
  CompletionStepOutput,
  CompletionStringItem,
} from "../../../types/completion";
import type { UnitSystem } from "../../../utils/units";
import { fmtDepth } from "../../../utils/units";
import {
  COMPLETION_PALETTE,
  TUBING_SIZE_OPTIONS,
  findPaletteEntry,
  isSlotCompatible,
  paletteVariantsForModel,
  type CompletionPaletteEntry,
} from "../catalogMap";
import WellDepthNavigator, { type DepthMarker } from "../../../components/WellDepthNavigator.vue";
import CompletionWellbore2DHeader from "./wellbore2d/CompletionWellbore2DHeader.vue";
import CompletionWellbore2DEditor from "./wellbore2d/CompletionWellbore2DEditor.vue";
import CompletionWellbore2DSvgBase from "./wellbore2d/CompletionWellbore2DSvgBase.vue";
import CompletionWellbore2DSurface from "./wellbore2d/CompletionWellbore2DSurface.vue";
import CompletionWellbore2DDownhole from "./wellbore2d/CompletionWellbore2DDownhole.vue";
import CompletionWellbore2DCallouts from "./wellbore2d/CompletionWellbore2DCallouts.vue";
import type { CompletionWellbore2DSvgCtx } from "./wellbore2d/svgContext";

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
const editorRef = ref<InstanceType<typeof CompletionWellbore2DEditor> | null>(null);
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
const selectedItemLabel = computed(() =>
  selectedItem.value ? fullLabelForItem(selectedItem.value) : ""
);

function selectTool(key: string) {
  selectedItemId.value = key;
}

function focusDepthEditor(key: string) {
  selectedItemId.value = key;
  setTimeout(() => {
    editorRef.value?.focusDepthInput();
  }, 20);
}

function setHoverItemId(key: string | null) {
  hoverItemId.value = key;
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

const svgCtx = computed<CompletionWellbore2DSvgCtx>(() => ({
  CX,
  Y_SURFACE,
  Y_TD,
  state: props.state,
  output: props.output,
  showInfo: showInfo.value,
  profile: profile.value,
  unitSystem: props.unitSystem,
  targetDepth: targetDepth.value,
  depthLabel,
  depthToY,
  toolY,
  reservoirTopY: reservoirTopY.value,
  surfaceShoeY: surfaceShoeY.value,
  interShoeY: interShoeY.value,
  prodShoeY: prodShoeY.value,
  isOpenHole: isOpenHole.value,
  isPerforated: isPerforated.value,
  isProducing: isProducing.value,
  openHolePaths: openHolePaths.value,
  perfLevelsY: perfLevelsY.value,
  rulerTicks: rulerTicks.value,
  keyMarkers: keyMarkers.value,
  tubingHalfW: tubingHalfW.value,
  tubingBottomY: tubingBottomY.value,
  scssvItem: scssvItem.value,
  packerItem: packerItem.value,
  DROP_ZONES,
  draggingEntry: props.draggingEntry,
  hoverDropSlot: hoverDropSlot.value,
  slotCompatible,
  onDragOver,
  onDragLeave,
  onDrop,
  hasWellheadSpool: hasWellheadSpool.value,
  hasXmasTree: hasXmasTree.value,
  hasProdChoke: hasProdChoke.value,
  hasBpv: hasBpv.value,
  surfaceItems: surfaceItems.value,
  downholeItems: downholeItems.value,
  selectedItemId: selectedItemId.value,
  hoverItemId: hoverItemId.value,
  setHoverItemId,
  selectTool,
  isDesigning: isDesigning.value,
  callouts: callouts.value,
  focusDepthEditor,
  removeTool,
}));
</script>

<template>
  <div class="schematic-panel">
    <CompletionWellbore2DHeader
      :show-info="showInfo"
      :profile="profile"
      :zoom="zoom"
      :unit-system="unitSystem"
      @toggle-info="showInfo = !showInfo"
      @adjust-zoom="adjustZoom"
      @reset-view="resetView"
    />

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
            <CompletionWellbore2DSvgBase :ctx="svgCtx" />
            <CompletionWellbore2DSurface :ctx="svgCtx" />
            <CompletionWellbore2DDownhole :ctx="svgCtx" />
            <CompletionWellbore2DCallouts :ctx="svgCtx" />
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
    <CompletionWellbore2DEditor
      v-if="selectedItem && selectedRecord"
      ref="editorRef"
      :label="selectedItemLabel"
      :item="selectedItem"
      :record="selectedRecord"
      :variants="selectedVariants"
      :is-designing="isDesigning"
      :target-depth="targetDepth"
      @remove="removeTool"
      @close="selectedItemId = null"
      @update="updateTool"
    />
  </div>
</template>

<style scoped src="./wellbore2d/completionWellbore2D.css"></style>
