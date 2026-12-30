<script setup lang="ts">
import { ChevronUp, SlidersHorizontal } from "lucide-vue-next";

defineProps<{
  label: string;
  restoreHint: string;
  summary?: string;
}>();

const emit = defineEmits<{
  (e: "restore"): void;
}>();
</script>

<template>
  <button
    type="button"
    class="tool-edge"
    :title="restoreHint"
    @click="emit('restore')"
  >
    <span class="edge-start">
      <SlidersHorizontal :size="12" />
      <span class="edge-label">{{ label }}</span>
    </span>
    <span v-if="summary" class="edge-summary mono">{{ summary }}</span>
    <span class="edge-action">
      <ChevronUp :size="13" />
    </span>
  </button>
</template>

<style scoped>
.tool-edge {
  width: 100%;
  height: 24px;
  min-height: 24px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--bg-panel);
  border: none;
  border-top: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
  flex-shrink: 0;
  user-select: none;
  transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}

.tool-edge:hover {
  background: var(--bg-hover);
  color: var(--accent-primary);
  border-top-color: var(--accent-primary);
}

.edge-start {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.edge-summary {
  font-size: 0.66rem;
  font-weight: 600;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.edge-action {
  display: inline-flex;
  align-items: center;
  color: var(--text-muted);
}

.tool-edge:hover .edge-action {
  color: var(--accent-primary);
}
</style>
