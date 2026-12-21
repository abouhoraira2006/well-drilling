<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Eye, EyeOff } from "lucide-vue-next";
import { buildCompletionSchematic } from "../../../three/models/completion/schematics";
import type {
  CompletionModelKey,
  CompletionSchematicLabel,
  SchematicShape,
  SchematicTone,
} from "../../../three/models/completion/types";

const props = withDefaults(
  defineProps<{
    modelKey: CompletionModelKey;
    variant?: string;
    showAnnotations?: boolean;
    hideHeaderToggle?: boolean;
  }>(),
  { showAnnotations: true, hideHeaderToggle: false }
);

const emit = defineEmits<{
  (event: "update:showAnnotations", value: boolean): void;
}>();

const { t } = useI18n();
const svgRef = ref<SVGSVGElement | null>(null);

function resolveCssVarsInString(
  raw: string,
  rootStyles: CSSStyleDeclaration
): string {
  return raw.replace(/var\(\s*(--[\w-]+)(?:\s*,\s*([^)]+))?\s*\)/g, (_, name, fallback) => {
    const val = rootStyles.getPropertyValue(name).trim();
    return val || (fallback ? fallback.trim() : "#888");
  });
}

function exportSvg(filename: string): boolean {
  const source = svgRef.value;
  if (!source) return false;
  const clone = source.cloneNode(true) as SVGSVGElement;
  const rootStyles = getComputedStyle(document.documentElement);
  const viewBox = source.getAttribute("viewBox") || "0 0 680 260";
  const parts = viewBox.trim().split(/\s+/).map(Number);
  const vbW = parts[2] || 680;
  const vbH = parts[3] || 260;

  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(vbW * 2));
  clone.setAttribute("height", String(vbH * 2));
  clone.style.fontFamily =
    getComputedStyle(source).fontFamily || "system-ui, sans-serif";

  const elements = [clone, ...Array.from(clone.querySelectorAll("*"))];
  for (const el of elements) {
    for (const attr of ["fill", "stroke", "stop-color"]) {
      const val = el.getAttribute(attr);
      if (val && val.includes("var(")) {
        el.setAttribute(attr, resolveCssVarsInString(val, rootStyles));
      }
    }
    if (el.classList.contains("schematic-label")) {
      el.setAttribute("font-size", "8.5");
      el.setAttribute("font-weight", "600");
      el.setAttribute("paint-order", "stroke");
      el.setAttribute(
        "stroke",
        resolveCssVarsInString("var(--svg-equip-bg)", rootStyles)
      );
      el.setAttribute("stroke-width", "2.2");
      el.setAttribute("stroke-linejoin", "round");
    }
  }

  const serializer = new XMLSerializer();
  const svgString =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    serializer.serializeToString(clone);
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".svg") ? filename : `${filename}.svg`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}

defineExpose({
  exportSvg,
  getSvgElement: () => svgRef.value,
});

const data = computed(() =>
  buildCompletionSchematic(props.modelKey, props.variant)
);

const visibleShapes = computed<SchematicShape[]>(() => {
  if (props.showAnnotations) return data.value.shapes;
  return data.value.shapes.filter(
    (shape) => !("annotation" in shape && shape.annotation)
  );
});

function toggleAnnotations() {
  emit("update:showAnnotations", !props.showAnnotations);
}

function toneColor(tone?: SchematicTone): string {
  switch (tone) {
    case "metal":
      return "var(--completion-metal)";
    case "metalDark":
      return "var(--completion-metal-dark)";
    case "machined":
      return "var(--completion-machined)";
    case "elastomer":
      return "var(--completion-elastomer)";
    case "bore":
      return "var(--completion-bore)";
    case "annulus":
      return "var(--completion-annulus)";
    case "production":
      return "var(--completion-production)";
    case "injection":
      return "var(--completion-injection)";
    case "accent":
      return "var(--accent-gold)";
    case "copper":
      return "var(--completion-copper)";
    case "muted":
      return "var(--text-muted)";
    case "bg":
      return "var(--svg-equip-bg)";
    default:
      return "var(--text-secondary)";
  }
}

function fillColor(shape: SchematicShape): string {
  if ("fillTone" in shape) {
    if (shape.fillTone === "none") return "none";
    if (shape.fillTone) return toneColor(shape.fillTone);
  }
  return shape.tone ? toneColor(shape.tone) : "none";
}

function strokeColor(shape: SchematicShape): string {
  return toneColor(shape.tone ?? "metalDark");
}

function strokeWidthOf(shape: SchematicShape): number {
  return "strokeWidth" in shape ? shape.strokeWidth ?? 1 : 1;
}

function dashArray(dash?: boolean): string | undefined {
  return dash ? "4 3" : undefined;
}

function labelText(label: CompletionSchematicLabel): string {
  if (label.value !== undefined) {
    return t(label.textKey, { v: label.value });
  }
  return t(label.textKey);
}

function arrowHead(x1: number, y1: number, x2: number, y2: number): string {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = 7;
  const spread = 0.48;
  const p1 = `${x2},${y2}`;
  const p2 = `${x2 - Math.cos(ang - spread) * len},${
    y2 - Math.sin(ang - spread) * len
  }`;
  const p3 = `${x2 - Math.cos(ang + spread) * len},${
    y2 - Math.sin(ang + spread) * len
  }`;
  return `${p1} ${p2} ${p3}`;
}
</script>

<template>
  <div class="completion-schematic">
    <div class="schematic-top">
      <span class="schematic-title">
        {{ t("completionModels.schematic.title") }}
      </span>
      <div class="schematic-top-actions">
        <span class="schematic-badge">
          {{ t("completionModels.schematic.notToScale") }}
        </span>
        <button
          v-if="!hideHeaderToggle"
          type="button"
          class="schematic-toggle"
          :class="{ active: showAnnotations }"
          :aria-pressed="showAnnotations"
          :title="
            t(
              showAnnotations
                ? 'completionModels.schematic.hideAnnotations'
                : 'completionModels.schematic.showAnnotations'
            )
          "
          @click="toggleAnnotations"
        >
          <Eye v-if="showAnnotations" :size="13" />
          <EyeOff v-else :size="13" />
          <span>{{ t("completionModels.schematic.annotations") }}</span>
        </button>
      </div>
    </div>

    <svg
      ref="svgRef"
      class="schematic-svg"
      :viewBox="data.viewBox"
      role="img"
      :aria-label="t('completionModels.schematic.title')"
    >
      <rect
        x="0"
        y="0"
        width="680"
        height="260"
        fill="var(--svg-equip-bg)"
      />

      <g>
        <template v-for="(shape, index) in visibleShapes" :key="index">
          <rect
            v-if="shape.kind === 'rect'"
            :x="shape.x"
            :y="shape.y"
            :width="shape.w"
            :height="shape.h"
            :rx="shape.rx ?? 0"
            :fill="fillColor(shape)"
            :stroke="strokeColor(shape)"
            :stroke-width="strokeWidthOf(shape)"
            :stroke-dasharray="dashArray(shape.dash)"
            :opacity="shape.opacity ?? 1"
          />
          <path
            v-else-if="shape.kind === 'path'"
            :d="shape.d"
            :fill="fillColor(shape)"
            :stroke="strokeColor(shape)"
            :stroke-width="strokeWidthOf(shape)"
            :stroke-dasharray="dashArray(shape.dash)"
            :opacity="shape.opacity ?? 1"
          />
          <line
            v-else-if="shape.kind === 'line'"
            :x1="shape.x1"
            :y1="shape.y1"
            :x2="shape.x2"
            :y2="shape.y2"
            :stroke="strokeColor(shape)"
            :stroke-width="strokeWidthOf(shape)"
            :stroke-dasharray="dashArray(shape.dash)"
            :opacity="shape.opacity ?? 1"
          />
          <circle
            v-else-if="shape.kind === 'circle'"
            :cx="shape.cx"
            :cy="shape.cy"
            :r="shape.r"
            :fill="fillColor(shape)"
            :stroke="strokeColor(shape)"
            :stroke-width="strokeWidthOf(shape)"
            :stroke-dasharray="dashArray(shape.dash)"
            :opacity="shape.opacity ?? 1"
          />
          <polygon
            v-else-if="shape.kind === 'polygon'"
            :points="shape.points"
            :fill="fillColor(shape)"
            :stroke="strokeColor(shape)"
            :stroke-width="strokeWidthOf(shape)"
            :opacity="shape.opacity ?? 1"
          />
          <g v-else-if="shape.kind === 'arrow'">
            <line
              :x1="shape.x1"
              :y1="shape.y1"
              :x2="shape.x2"
              :y2="shape.y2"
              :stroke="strokeColor(shape)"
              :stroke-width="1.8"
              :stroke-dasharray="dashArray(shape.dash)"
            />
            <polygon
              :points="arrowHead(shape.x1, shape.y1, shape.x2, shape.y2)"
              :fill="toneColor(shape.tone ?? 'accent')"
            />
          </g>
        </template>

        <template
          v-if="showAnnotations"
          v-for="(label, index) in data.labels"
          :key="`lbl-${index}`"
        >
          <line
            v-if="label.leader"
            :x1="label.leader.x1"
            :y1="label.leader.y1"
            :x2="label.leader.x2"
            :y2="label.leader.y2"
            stroke="var(--svg-equip-stroke)"
            stroke-width="0.7"
            stroke-dasharray="2 2"
            opacity="0.7"
          />
          <circle
            v-if="label.leader"
            :cx="label.leader.x2"
            :cy="label.leader.y2"
            r="1.6"
            fill="var(--accent-gold)"
          />
          <text
            :x="label.x"
            :y="label.y"
            :text-anchor="label.anchor ?? 'start'"
            :fill="label.tone ? toneColor(label.tone) : 'var(--text-primary)'"
            class="schematic-label"
          >
            {{ labelText(label) }}
          </text>
        </template>
      </g>
    </svg>

    <div v-if="showAnnotations" class="schematic-footer">
      <div class="legend">
        <span
          v-for="key in data.flowLegendKeys"
          :key="key"
          class="legend-item"
        >
          <span class="legend-swatch" />
          {{ t(key) }}
        </span>
      </div>
      <span class="representative-note">
        {{ t("completionModels.schematic.representativeNote") }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.completion-schematic {
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.schematic-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 9px 12px;
  background: var(--bg-panel-elevated);
  border-bottom: 1px solid var(--border-subtle);
}

.schematic-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
}

.schematic-top-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.schematic-badge {
  font-size: 0.64rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  color: var(--accent-gold);
  border: 1px solid var(--accent-gold);
  background: rgba(245, 158, 11, 0.1);
  white-space: nowrap;
}

.schematic-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-control);
  color: var(--text-secondary);
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.schematic-toggle:hover,
.schematic-toggle:focus-visible {
  border-color: var(--accent-gold);
  color: var(--accent-gold);
  outline: none;
}

.schematic-toggle.active {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
  background: rgba(245, 158, 11, 0.14);
}

.schematic-svg {
  display: block;
  width: 100%;
  height: auto;
  max-height: 300px;
}

.schematic-label {
  font-size: 8.5px;
  font-weight: 600;
  font-family: inherit;
  paint-order: stroke;
  stroke: var(--svg-equip-bg);
  stroke-width: 2.2px;
  stroke-linejoin: round;
}

.schematic-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-panel-elevated);
}

.legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.68rem;
  color: var(--text-secondary);
}

.legend-swatch {
  width: 14px;
  height: 0;
  border-top: 2px dashed var(--status-info);
}

.representative-note {
  font-size: 0.64rem;
  color: var(--text-muted);
}
</style>
