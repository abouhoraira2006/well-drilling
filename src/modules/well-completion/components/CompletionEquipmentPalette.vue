<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import {
  CircleDot,
  GripVertical,
  LockKeyhole,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Waves,
  X,
} from "lucide-vue-next";
import PetroleumIcon from "../../../components/icons/PetroleumIcon.vue";
import CompletionToolIcon from "./CompletionToolIcon.vue";
import type { CompletionStringItem } from "../../../types/completion";
import {
  COMPLETION_PALETTE,
  PALETTE_GROUPS,
  SLOT_LABEL_KEYS,
  TUBING_SIZE_OPTIONS,
  findPaletteEntry,
  type CompletionPaletteEntry,
  type PaletteGroup,
} from "../catalogMap";

const props = withDefaults(
  defineProps<{
    collapsed?: boolean;
    stringItems?: CompletionStringItem[];
    selectedTubingSize?: string;
    isDesigning?: boolean;
    maxDepth?: number;
  }>(),
  {
    collapsed: false,
    stringItems: () => [],
    selectedTubingSize: '3-1/2"',
    isDesigning: true,
    maxDepth: 3500,
  }
);

const emit = defineEmits<{
  (event: "toggle-collapse"): void;
  (event: "add", entry: CompletionPaletteEntry): void;
  (event: "drag-start", entry: CompletionPaletteEntry): void;
  (event: "drag-end"): void;
  (event: "set-tubing-size", size: string): void;
  (event: "remove-by-id", id: string): void;
  (event: "update-by-id", id: string, patch: { depth_m?: number }): void;
}>();

const { t, locale } = useI18n();
const isRtl = computed(() => locale.value === "ar");
const query = ref("");
const DRAG_MIME = "application/x-well-completion-item";

const groupIcons: Record<PaletteGroup, typeof CircleDot> = {
  wellhead: CircleDot,
  tubing: Waves,
  safety: ShieldCheck,
  accessory: SlidersHorizontal,
  packer: LockKeyhole,
  lower: GripVertical,
};

function localizedLabel(entry: CompletionPaletteEntry): string {
  return t(entry.labelKey);
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return COMPLETION_PALETTE;
  return COMPLETION_PALETTE.filter((entry) => {
    const haystack = [
      localizedLabel(entry),
      entry.shortCode,
      t(entry.groupKey),
      t(SLOT_LABEL_KEYS[entry.primarySlot]),
      entry.variant ?? "",
      entry.catalogId,
      ...entry.aliases,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
});

const groups = computed(() =>
  PALETTE_GROUPS.map((group) => ({
    id: group,
    label: t(`completion.palette.group${group[0].toUpperCase()}${group.slice(1)}`),
    icon: groupIcons[group],
    items: filtered.value.filter((e) => e.group === group),
  })).filter((g) => g.items.length > 0)
);

const sortedActiveItems = computed(() =>
  [...props.stringItems].sort((a, b) => a.depth_m - b.depth_m)
);

function activeItemLabel(item: CompletionStringItem): string {
  const entry = findPaletteEntry(item.model_key, item.variant);
  return entry ? t(entry.labelKey) : item.model_key;
}

function activeItemShortCode(item: CompletionStringItem): string {
  const entry = findPaletteEntry(item.model_key, item.variant);
  if (entry) return entry.shortCode;
  return item.variant ?? "";
}

function onDragStart(event: DragEvent, entry: CompletionPaletteEntry) {
  if (!event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "copy";
  event.dataTransfer.setData(DRAG_MIME, entry.id);
  event.dataTransfer.setData("text/plain", entry.modelKey);
  emit("drag-start", entry);
}

function onDragEnd() {
  emit("drag-end");
}

function onTubingChange(event: Event) {
  emit("set-tubing-size", (event.target as HTMLSelectElement).value);
}

function onDepthChange(id: string | undefined, event: Event) {
  if (!id) return;
  const val = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(val)) {
    emit("update-by-id", id, { depth_m: val });
  }
}
</script>

<template>
  <aside v-if="collapsed" class="palette-collapsed">
    <button
      type="button"
      class="expand-btn"
      :title="t('completion.palette.expand')"
      :aria-label="t('completion.palette.expand')"
      @click="emit('toggle-collapse')"
    >
      <PanelLeftOpen v-if="!isRtl" :size="15" />
      <PanelRightOpen v-else :size="15" />
    </button>
    <span class="collapsed-label">{{ t("completion.palette.title") }}</span>
  </aside>

  <aside v-else class="palette-pane" :aria-label="t('completion.palette.title')">
    <div class="palette-header">
      <div class="palette-title-row">
        <PetroleumIcon name="casing-cement" :size="15" />
        <span class="palette-title">{{ t("completion.palette.title") }}</span>
        <span class="palette-count mono">{{ filtered.length }}</span>
        <button
          type="button"
          class="collapse-btn"
          :title="t('completion.palette.collapse')"
          :aria-label="t('completion.palette.collapse')"
          @click="emit('toggle-collapse')"
        >
          <PanelLeftClose v-if="!isRtl" :size="14" />
          <PanelRightClose v-else :size="14" />
        </button>
      </div>

      <!-- Single Auto-Tubing Size Selector -->
      <div class="tubing-bar">
        <label class="tubing-lbl" for="wc-palette-tubing">
          {{ t("completion.tubingSizeLabel") }}
        </label>
        <select
          id="wc-palette-tubing"
          class="tubing-select mono ltr-inline"
          :value="selectedTubingSize"
          :disabled="!isDesigning"
          @change="onTubingChange"
        >
          <option v-for="opt in TUBING_SIZE_OPTIONS" :key="opt.size" :value="opt.size">
            {{ t(opt.labelKey) }}
          </option>
        </select>
      </div>

      <div class="palette-search">
        <Search :size="13" class="search-ico" />
        <input
          v-model="query"
          type="text"
          class="search-input"
          :placeholder="t('completion.palette.searchPlaceholder')"
          :aria-label="t('completion.palette.searchPlaceholder')"
        />
        <button
          v-if="query"
          type="button"
          class="search-clear"
          :aria-label="t('completion.palette.clearSearch')"
          @click="query = ''"
        >
          <X :size="12" />
        </button>
      </div>
      <div class="palette-hint">{{ t("completion.palette.dragHint") }}</div>
    </div>

    <div class="palette-scroll">
      <div v-if="!groups.length" class="palette-empty">
        {{ t("completion.palette.noResults") }}
      </div>

      <section v-for="group in groups" :key="group.id" class="palette-group">
        <div class="group-header">
          <component :is="group.icon" :size="13" />
          <span>{{ group.label }}</span>
          <span class="group-count mono">{{ group.items.length }}</span>
        </div>

        <div
          v-for="entry in group.items"
          :key="entry.id"
          class="palette-item"
          :draggable="isDesigning"
          :title="`${localizedLabel(entry)} (${entry.shortCode})`"
          @dragstart="onDragStart($event, entry)"
          @dragend="onDragEnd"
        >
          <div class="tool-icon-box">
            <CompletionToolIcon :model-key="entry.modelKey" :size="17" />
          </div>
          <div class="item-text">
            <span class="item-name">{{ localizedLabel(entry) }}</span>
            <span class="item-meta mono ltr-inline">
              {{ entry.shortCode }} · {{ entry.defaultOdMm.toFixed(0) }} mm
            </span>
          </div>
          <button
            type="button"
            class="add-btn"
            :disabled="!isDesigning"
            :title="t('completion.palette.add')"
            :aria-label="`${t('completion.palette.add')} ${localizedLabel(entry)}`"
            @click.stop="emit('add', entry)"
          >
            <Plus :size="13" />
          </button>
        </div>
      </section>
    </div>

    <!-- Compact Active String List (Delete & Depth Editing) -->
    <section class="active-string-pane" :aria-label="t('completion.stringList.title')">
      <div class="active-string-head">
        <span>{{ t("completion.stringList.title") }}</span>
        <span class="active-count mono">{{ sortedActiveItems.length }}</span>
      </div>
      <div class="auto-tubing-note">
        {{ t("completion.stringList.autoTubingHint", { size: selectedTubingSize }) }}
      </div>
      <div v-if="!sortedActiveItems.length" class="active-empty">
        {{ t("completion.stringList.empty") }}
      </div>
      <div v-else class="active-list">
        <div
          v-for="item in sortedActiveItems"
          :key="item.id ?? `${item.model_key}-${item.depth_m}`"
          class="active-row"
        >
          <CompletionToolIcon :model-key="item.model_key" :size="14" class="active-ico" />
          <div class="active-info">
            <span class="active-name">{{ activeItemLabel(item) }}</span>
            <span v-if="activeItemShortCode(item)" class="active-code mono ltr-inline">
              {{ activeItemShortCode(item) }}
            </span>
          </div>
          <label class="depth-edit">
            <input
              type="number"
              class="depth-input mono"
              :value="Math.round(item.depth_m)"
              min="0"
              :max="maxDepth"
              step="10"
              :disabled="!isDesigning"
              :aria-label="`${activeItemLabel(item)} ${t('completion.slotEditor.depth')}`"
              @change="onDepthChange(item.id, $event)"
            />
            <span class="depth-unit mono">{{ t("completion.stringList.depthUnit") }}</span>
          </label>
          <button
            type="button"
            class="remove-x-btn"
            :disabled="!isDesigning || !item.id"
            :title="t('completion.stringList.removeItem')"
            :aria-label="`${t('completion.stringList.removeItem')} ${activeItemLabel(item)}`"
            @click="item.id && emit('remove-by-id', item.id)"
          >
            <X :size="12" />
          </button>
        </div>
      </div>
    </section>
  </aside>
</template>

<style scoped>
.palette-pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  user-select: none;
  -webkit-user-select: none;
  overflow: hidden;
}

.palette-header {
  padding: 8px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-panel-elevated);
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}

.palette-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--accent-gold);
}

.palette-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
}

.palette-count,
.group-count,
.active-count {
  margin-inline-start: auto;
  font-size: 0.68rem;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.palette-collapsed {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 4px;
  gap: 8px;
  width: 34px;
  min-height: 0;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

.collapsed-label {
  writing-mode: vertical-rl;
  font-size: 0.68rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.expand-btn,
.collapse-btn {
  background: transparent;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-secondary);
  padding: 3px;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.expand-btn:hover,
.collapse-btn:hover {
  color: var(--accent-gold);
  border-color: var(--accent-gold);
}

.tubing-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 6px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
}

.tubing-lbl {
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.tubing-select {
  min-width: 0;
  flex: 1;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--accent-gold);
  padding: 2px 4px;
  font-size: 0.68rem;
  font-weight: 600;
}

.palette-search {
  position: relative;
  display: flex;
  align-items: center;
}

.search-ico {
  position: absolute;
  inset-inline-start: 7px;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-primary);
  padding: 5px 24px 5px 24px;
  font-family: var(--font-sans);
  font-size: 0.74rem;
  user-select: text;
  -webkit-user-select: text;
}

.search-clear {
  position: absolute;
  inset-inline-end: 5px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  display: grid;
  place-items: center;
  padding: 2px;
}

.palette-hint {
  font-size: 0.64rem;
  color: var(--text-muted);
  line-height: 1.3;
}

.palette-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px;
}

.palette-empty {
  padding: 18px 10px;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.74rem;
}

.palette-group {
  margin-bottom: 6px;
}

.group-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--accent-gold);
  border-bottom: 1px solid var(--border-subtle);
}

.palette-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 5px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  cursor: grab;
  transition: background 0.12s ease, border-color 0.12s ease;
}

.palette-item:hover {
  background: var(--bg-hover);
  border-color: var(--border-strong);
}

.palette-item:active {
  cursor: grabbing;
}

.tool-icon-box {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--accent-gold);
}

.item-text {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.item-name {
  font-size: 0.73rem;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-meta {
  font-size: 0.61rem;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.add-btn {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  background: var(--bg-control);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  color: var(--accent-gold);
  cursor: pointer;
}

.add-btn:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.18);
  border-color: var(--accent-gold);
}

.add-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.active-string-pane {
  border-top: 1px solid var(--border-strong);
  background: var(--bg-panel-elevated);
  display: flex;
  flex-direction: column;
  max-height: 36%;
  min-height: 96px;
  flex-shrink: 0;
}

.active-string-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px 2px;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--text-primary);
}

.auto-tubing-note {
  padding: 0 8px 4px;
  font-size: 0.6rem;
  color: var(--status-info);
  border-bottom: 1px solid var(--border-subtle);
}

.active-empty {
  padding: 10px 8px;
  font-size: 0.66rem;
  color: var(--text-muted);
  text-align: center;
}

.active-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 3px 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.active-row {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 4px;
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
}

.active-ico {
  color: var(--accent-gold);
  flex-shrink: 0;
}

.active-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.active-name {
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.active-code {
  font-size: 0.56rem;
  color: var(--text-muted);
}

.depth-edit {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.depth-input {
  width: 50px;
  padding: 1px 3px;
  font-size: 0.66rem;
  font-variant-numeric: tabular-nums;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  color: var(--text-primary);
  text-align: end;
  user-select: text;
  -webkit-user-select: text;
}

.depth-unit {
  font-size: 0.58rem;
  color: var(--text-muted);
}

.remove-x-btn {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  color: var(--text-muted);
  cursor: pointer;
}

.remove-x-btn:hover:not(:disabled) {
  color: var(--status-danger);
  border-color: rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.1);
}

.remove-x-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
</style>
