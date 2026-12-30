<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { Check, LayoutPanelTop, RotateCcw } from "lucide-vue-next";

export interface LayoutToggleItem {
  id: string;
  label: string;
  visible: boolean;
}

defineProps<{
  items: LayoutToggleItem[];
  title?: string;
}>();

const emit = defineEmits<{
  (e: "toggle", id: string): void;
  (e: "reset"): void;
}>();

const { t } = useI18n();
const open = ref(false);
const rootRef = ref<HTMLElement | null>(null);

function closeIfOutside(e: PointerEvent) {
  if (!open.value || !rootRef.value) return;
  if (!rootRef.value.contains(e.target as Node)) {
    open.value = false;
  }
}

function closeOnEscape(e: KeyboardEvent) {
  if (e.key === "Escape" && open.value) {
    open.value = false;
  }
}

function onReset() {
  emit("reset");
  open.value = false;
}

onMounted(() => {
  window.addEventListener("pointerdown", closeIfOutside);
  window.addEventListener("keydown", closeOnEscape);
});

onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", closeIfOutside);
  window.removeEventListener("keydown", closeOnEscape);
});
</script>

<template>
  <div ref="rootRef" class="layout-menu-wrap">
    <button
      type="button"
      class="layout-trigger"
      :class="{ active: open }"
      :title="title || t('layout.customize')"
      :aria-expanded="open"
      @click="open = !open"
    >
      <LayoutPanelTop :size="13" />
      <span class="trigger-lbl">{{ t("layout.customizeShort") }}</span>
    </button>

    <div v-if="open" class="layout-popover" role="menu">
      <div class="pop-header">
        <span>{{ t("layout.customize") }}</span>
      </div>

      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="pop-item"
        role="menuitemcheckbox"
        :aria-checked="item.visible"
        @click="emit('toggle', item.id)"
      >
        <span class="pop-check" :class="{ checked: item.visible }">
          <Check v-if="item.visible" :size="11" />
        </span>
        <span class="pop-lbl">{{ item.label }}</span>
      </button>

      <div class="pop-sep" />

      <button type="button" class="pop-reset" @click="onReset">
        <RotateCcw :size="12" />
        <span>{{ t("layout.resetLayout") }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.layout-menu-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.layout-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-panel);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
}

.layout-trigger:hover,
.layout-trigger.active {
  border-color: var(--accent-primary);
  color: var(--accent-primary);
  background: var(--bg-panel-elevated);
}

@media (max-width: 1180px) {
  .trigger-lbl {
    display: none;
  }
}

.layout-popover {
  position: absolute;
  top: calc(100% + 5px);
  inset-inline-end: 0;
  min-width: 210px;
  background: var(--bg-panel-elevated);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 80;
  user-select: none;
}

.pop-header {
  padding: 5px 8px 4px;
  font-size: 0.66rem;
  font-weight: 700;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 2px;
}

.pop-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 0.74rem;
  font-weight: 600;
  text-align: start;
  cursor: pointer;
}

.pop-item:hover {
  background: var(--bg-hover);
}

.pop-check {
  width: 15px;
  height: 15px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-strong);
  background: var(--bg-panel);
  display: grid;
  place-items: center;
  color: #111113;
  flex-shrink: 0;
}

.pop-check.checked {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
}

.pop-lbl {
  white-space: nowrap;
}

.pop-sep {
  height: 1px;
  background: var(--border-subtle);
  margin: 3px 4px;
}

.pop-reset {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--accent-primary);
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.pop-reset:hover {
  background: var(--bg-hover);
}
</style>
