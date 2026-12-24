<script lang="ts">
export type DepthMarkerKind = "surface" | "casing" | "tool" | "reservoir" | "bit";

export interface DepthMarker {
  depthM: number;
  label: string;
  color?: string;
  kind?: DepthMarkerKind;
}
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

const props = withDefaults(
  defineProps<{
    minDepthM?: number;
    maxDepthM: number;
    currentDepthM: number;
    visibleSpanM?: number;
    markers?: DepthMarker[];
    disabled?: boolean;
    pillSide?: "start" | "end";
  }>(),
  {
    minDepthM: 0,
    visibleSpanM: undefined,
    markers: () => [],
    disabled: false,
    pillSide: "start",
  }
);

const emit = defineEmits<{
  (event: "update:currentDepthM", depthM: number): void;
  (event: "jumpToDepth", depthM: number): void;
}>();

const { t } = useI18n();

const trackRef = ref<HTMLElement | null>(null);
const isDragging = ref(false);
const isHovering = ref(false);
const hoverDepthM = ref<number | null>(null);
const hoveredMarker = ref<DepthMarker | null>(null);

const safeMin = computed(() => (Number.isFinite(props.minDepthM) ? props.minDepthM : 0));
const safeMax = computed(() =>
  Math.max(safeMin.value + 10, Number.isFinite(props.maxDepthM) ? props.maxDepthM : 3500)
);
const depthSpan = computed(() => Math.max(1, safeMax.value - safeMin.value));

function clampDepth(depthM: number): number {
  return Math.min(safeMax.value, Math.max(safeMin.value, depthM));
}

function depthToPercent(depthM: number): number {
  return ((clampDepth(depthM) - safeMin.value) / depthSpan.value) * 100;
}

const clampedCurrentDepth = computed(() => clampDepth(props.currentDepthM));
const currentPct = computed(() => depthToPercent(clampedCurrentDepth.value));

// Viewport-window bracket showing what depth range is currently visible
const viewportWindow = computed(() => {
  if (!props.visibleSpanM || props.visibleSpanM <= 0) return null;
  const half = props.visibleSpanM / 2;
  const topDepth = clampDepth(clampedCurrentDepth.value - half);
  const botDepth = clampDepth(clampedCurrentDepth.value + half);
  const topPct = depthToPercent(topDepth);
  const botPct = depthToPercent(botDepth);
  const heightPct = Math.max(5, botPct - topPct);
  return {
    topPct,
    heightPct,
  };
});

// Major & minor engineering scale ticks
const scaleTicks = computed(() => {
  const min = safeMin.value;
  const max = safeMax.value;
  const span = depthSpan.value;
  const candidates = [50, 100, 200, 250, 500, 1000, 2000, 5000];
  let majorStep = candidates[candidates.length - 1];
  for (const c of candidates) {
    if (span / c <= 7) {
      majorStep = c;
      break;
    }
  }
  const minorStep = majorStep / 2;

  const ticks: { depthM: number; pct: number; major: boolean; label: string }[] = [];
  const start = Math.ceil(min / minorStep) * minorStep;
  for (let d = start; d <= max + 0.001; d += minorStep) {
    const rounded = Math.round(d);
    const isMajor = Math.abs(rounded % majorStep) < 0.5 || rounded === min;
    ticks.push({
      depthM: rounded,
      pct: depthToPercent(rounded),
      major: isMajor,
      label: formatCompactTick(rounded),
    });
  }
  return ticks;
});

function formatCompactTick(depthM: number): string {
  if (depthM === 0) return "0";
  if (depthM >= 1000) {
    const k = depthM / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(Math.round(depthM));
}

function formatDepthReadout(depthM: number): string {
  return `${Math.round(clampDepth(depthM)).toLocaleString("en-US")} m`;
}

function markerColor(marker: DepthMarker): string {
  if (marker.color) return marker.color;
  switch (marker.kind) {
    case "bit":
      return "var(--accent-gold)";
    case "reservoir":
      return "var(--accent-orange)";
    case "tool":
      return "var(--status-info)";
    case "casing":
      return "var(--text-muted)";
    case "surface":
    default:
      return "var(--text-secondary)";
  }
}

function depthFromClientY(clientY: number): number {
  const el = trackRef.value;
  if (!el) return clampedCurrentDepth.value;
  const rect = el.getBoundingClientRect();
  if (rect.height <= 0) return clampedCurrentDepth.value;
  const frac = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  return Math.round(safeMin.value + frac * depthSpan.value);
}

function emitDepth(depthM: number, isJump: boolean) {
  const clamped = Math.round(clampDepth(depthM));
  emit("update:currentDepthM", clamped);
  if (isJump) {
    emit("jumpToDepth", clamped);
  }
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0) return;
  const el = trackRef.value;
  if (!el) return;
  el.setPointerCapture(event.pointerId);
  isDragging.value = true;
  hoveredMarker.value = null;
  const d = depthFromClientY(event.clientY);
  hoverDepthM.value = d;
  emitDepth(d, true);
}

function onPointerMove(event: PointerEvent) {
  if (props.disabled) return;
  const d = depthFromClientY(event.clientY);
  hoverDepthM.value = d;
  if (isDragging.value) {
    emitDepth(d, true);
  }
}

function onPointerUp(event: PointerEvent) {
  if (!isDragging.value) return;
  const el = trackRef.value;
  if (el && el.hasPointerCapture(event.pointerId)) {
    el.releasePointerCapture(event.pointerId);
  }
  isDragging.value = false;
}

function onPointerEnter() {
  if (props.disabled) return;
  isHovering.value = true;
}

function onPointerLeave() {
  isHovering.value = false;
  if (!isDragging.value) {
    hoverDepthM.value = null;
    hoveredMarker.value = null;
  }
}

function onMarkerClick(marker: DepthMarker) {
  if (props.disabled) return;
  hoverDepthM.value = marker.depthM;
  emitDepth(marker.depthM, true);
}

function onWheel(event: WheelEvent) {
  if (props.disabled) return;
  const dir = Math.sign(event.deltaY);
  if (dir === 0) return;
  const step = Math.max(15, Math.round(depthSpan.value / 40));
  const next = clampDepth(clampedCurrentDepth.value + dir * step);
  hoverDepthM.value = next;
  emitDepth(next, true);
}

function onKeyDown(event: KeyboardEvent) {
  if (props.disabled) return;
  const step = Math.max(10, Math.round(depthSpan.value / 40));
  const largeStep = Math.max(50, Math.round(depthSpan.value / 10));
  let next: number | null = null;
  if (event.key === "ArrowDown") next = clampedCurrentDepth.value + step;
  else if (event.key === "ArrowUp") next = clampedCurrentDepth.value - step;
  else if (event.key === "PageDown") next = clampedCurrentDepth.value + largeStep;
  else if (event.key === "PageUp") next = clampedCurrentDepth.value - largeStep;
  else if (event.key === "Home") next = safeMin.value;
  else if (event.key === "End") next = safeMax.value;

  if (next !== null) {
    event.preventDefault();
    emitDepth(next, true);
  }
}

const activeFloatingDepth = computed(() => {
  if (hoveredMarker.value) return hoveredMarker.value.depthM;
  if (isDragging.value) return clampedCurrentDepth.value;
  if (isHovering.value && hoverDepthM.value !== null) return hoverDepthM.value;
  return null;
});

const activeFloatingPct = computed(() =>
  activeFloatingDepth.value !== null ? depthToPercent(activeFloatingDepth.value) : currentPct.value
);
</script>

<template>
  <aside
    class="depth-nav"
    :class="{ disabled, dragging: isDragging }"
    :aria-label="t('depthNav.ariaLabel')"
  >
    <!-- Top Live Depth Readout Pill -->
    <div class="depth-readout" :aria-label="t('depthNav.currentDepth')">
      <span class="readout-val">{{ Math.round(clampedCurrentDepth).toLocaleString("en-US") }}</span>
      <span class="readout-unit">m</span>
    </div>

    <!-- Interactive Vertical Depth Rail -->
    <div
      ref="trackRef"
      class="depth-rail"
      role="slider"
      tabindex="0"
      :aria-label="t('depthNav.ariaLabel')"
      :aria-valuemin="safeMin"
      :aria-valuemax="safeMax"
      :aria-valuenow="Math.round(clampedCurrentDepth)"
      :aria-disabled="disabled"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @wheel.prevent.stop="onWheel"
      @keydown="onKeyDown"
    >
      <!-- Center Glass Track -->
      <div class="rail-axis">
        <div class="rail-progress" :style="{ height: `${currentPct}%` }"></div>
      </div>

      <!-- Visible Viewport Bracket -->
      <div
        v-if="viewportWindow"
        class="viewport-bracket"
        :style="{
          top: `${viewportWindow.topPct}%`,
          height: `${viewportWindow.heightPct}%`,
        }"
      ></div>

      <!-- Engineering Scale Ticks -->
      <div
        v-for="tick in scaleTicks"
        :key="`t-${tick.depthM}`"
        class="scale-tick"
        :class="{ major: tick.major }"
        :style="{ top: `${tick.pct}%` }"
      >
        <span class="tick-mark"></span>
        <span v-if="tick.major" class="tick-lbl">{{ tick.label }}</span>
      </div>

      <!-- Clickable Depth Markers (Equipment / Casing / Reservoir / Bit) -->
      <button
        v-for="(mk, idx) in markers"
        :key="`mk-${idx}-${mk.depthM}`"
        type="button"
        class="depth-marker"
        :class="`kind-${mk.kind ?? 'tool'}`"
        :style="{
          top: `${depthToPercent(mk.depthM)}%`,
          '--mk-color': markerColor(mk),
        }"
        :aria-label="`${mk.label} ${formatDepthReadout(mk.depthM)}`"
        @pointerdown.stop
        @click.stop="onMarkerClick(mk)"
        @mouseenter="hoveredMarker = mk"
        @mouseleave="hoveredMarker = null"
      >
        <span class="marker-dot"></span>
      </button>

      <!-- Tactile iOS Grabber Thumb -->
      <div class="current-thumb" :style="{ top: `${currentPct}%` }">
        <span class="thumb-pill">
          <span class="thumb-grip"></span>
        </span>
      </div>

      <!-- Floating iOS Liquid Glass Live-Depth Pill -->
      <div
        v-if="activeFloatingDepth !== null"
        class="floating-pill"
        :class="pillSide === 'end' ? 'pill-end' : 'pill-start'"
        :style="{ top: `${activeFloatingPct}%` }"
      >
        <span v-if="hoveredMarker" class="pill-tag">{{ hoveredMarker.label }}</span>
        <span class="pill-depth">{{ formatDepthReadout(activeFloatingDepth) }}</span>
      </div>
    </div>

    <!-- Bottom Max Depth (TD) Badge -->
    <div class="depth-td" :aria-label="t('depthNav.targetDepth')">
      <span>{{ Math.round(safeMax).toLocaleString("en-US") }} m</span>
    </div>
  </aside>
</template>

<style scoped>
.depth-nav {
  width: 54px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 7px 5px;
  /* iOS Liquid Glass Surface */
  background: color-mix(in srgb, var(--bg-panel) 68%, transparent);
  backdrop-filter: blur(18px) saturate(165%);
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  border: 1px solid color-mix(in srgb, var(--border-strong) 70%, rgba(255, 255, 255, 0.16));
  border-radius: 14px;
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
  user-select: none;
  -webkit-user-select: none;
  flex-shrink: 0;
  pointer-events: auto;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.depth-nav:hover,
.depth-nav.dragging {
  border-color: color-mix(in srgb, var(--accent-gold) 55%, var(--border-strong));
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.16);
}

.depth-nav.disabled {
  opacity: 0.45;
  pointer-events: none;
}

.depth-readout {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
  padding: 4px 3px;
  background: color-mix(in srgb, var(--bg-panel-elevated) 78%, transparent);
  border: 1px solid color-mix(in srgb, var(--border-strong) 60%, rgba(255, 255, 255, 0.1));
  border-radius: 8px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  direction: ltr;
  line-height: 1;
  overflow: hidden;
  white-space: nowrap;
}

.readout-val {
  font-size: 0.62rem;
  font-weight: 700;
  color: var(--accent-gold);
  letter-spacing: -0.02em;
}

.readout-unit {
  font-size: 0.52rem;
  color: var(--text-muted);
}

.depth-rail {
  position: relative;
  flex: 1;
  min-height: 130px;
  margin-block: 4px;
  cursor: ns-resize;
  touch-action: none;
  outline: none;
  border-radius: 8px;
}

.depth-rail:focus-visible {
  box-shadow: 0 0 0 1.5px var(--accent-gold);
}

.rail-axis {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 10px;
  width: 3px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--border-strong) 75%, transparent);
  overflow: hidden;
  pointer-events: none;
}

.rail-progress {
  width: 100%;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--accent-gold) 45%, transparent),
    var(--accent-gold)
  );
  border-radius: 999px;
  transition: height 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}

.depth-nav.dragging .rail-progress {
  transition: none;
}

.viewport-bracket {
  position: absolute;
  inset-inline-start: 4px;
  width: 15px;
  background: color-mix(in srgb, var(--accent-gold) 14%, transparent);
  border-block: 1.5px solid color-mix(in srgb, var(--accent-gold) 75%, transparent);
  border-inline-start: 2px solid var(--accent-gold);
  border-radius: 4px;
  pointer-events: none;
  transition: top 0.1s ease, height 0.1s ease;
}

.scale-tick {
  position: absolute;
  inset-inline-start: 14px;
  inset-inline-end: 0;
  display: flex;
  align-items: center;
  gap: 3px;
  transform: translateY(-50%);
  pointer-events: none;
}

.tick-mark {
  display: block;
  width: 4px;
  height: 1px;
  background: color-mix(in srgb, var(--border-strong) 80%, transparent);
}

.scale-tick.major .tick-mark {
  width: 6px;
  background: var(--text-muted);
}

.tick-lbl {
  font-family: var(--font-mono);
  font-size: 0.55rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  direction: ltr;
  line-height: 1;
}

.depth-marker {
  position: absolute;
  inset-inline-start: 1px;
  width: 21px;
  height: 18px;
  padding: 0;
  border: none;
  background: transparent;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 3;
}

.marker-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--mk-color, var(--status-info));
  border: 1.5px solid var(--bg-panel);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--mk-color, var(--status-info)) 55%, transparent);
  transition: transform 0.15s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.15s ease;
}

.depth-marker:hover .marker-dot,
.depth-marker:focus-visible .marker-dot {
  transform: scale(1.4);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mk-color, var(--status-info)) 32%, transparent);
}

.current-thumb {
  position: absolute;
  inset-inline-start: 1px;
  inset-inline-end: 1px;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  pointer-events: none;
  z-index: 4;
  transition: top 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}

.depth-nav.dragging .current-thumb {
  transition: none;
}

.thumb-pill {
  width: 22px;
  height: 14px;
  border-radius: 999px;
  background: var(--accent-gold);
  border: 1.5px solid rgba(255, 255, 255, 0.72);
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.4),
    0 0 0 2px color-mix(in srgb, var(--accent-gold) 25%, transparent);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}

.depth-rail:hover .thumb-pill,
.depth-nav.dragging .thumb-pill {
  transform: scale(1.1);
}

.thumb-grip {
  width: 8px;
  height: 2px;
  border-radius: 999px;
  background: rgba(17, 17, 19, 0.75);
}

.floating-pill {
  position: absolute;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  background: color-mix(in srgb, var(--bg-panel-elevated) 78%, transparent);
  backdrop-filter: blur(18px) saturate(170%);
  -webkit-backdrop-filter: blur(18px) saturate(170%);
  border: 1px solid color-mix(in srgb, var(--accent-gold) 65%, rgba(255, 255, 255, 0.2));
  border-radius: 999px;
  box-shadow:
    0 8px 22px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  white-space: nowrap;
  pointer-events: none;
  z-index: 12;
}

.floating-pill.pill-start {
  inset-inline-end: calc(100% + 10px);
}

.floating-pill.pill-end {
  inset-inline-start: calc(100% + 10px);
}

.pill-tag {
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--text-primary);
}

.pill-depth {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--accent-gold);
  direction: ltr;
}

.depth-td {
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.55rem;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  direction: ltr;
  border-top: 1px solid color-mix(in srgb, var(--border-subtle) 70%, transparent);
  padding-top: 4px;
  white-space: nowrap;
}
</style>
