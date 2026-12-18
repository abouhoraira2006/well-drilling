<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { Check, ChevronDown } from "lucide-vue-next";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const props = defineProps<{
  modelValue: string;
  options: SelectOption[];
  minWidth?: string;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
}>();

const isOpen = ref(false);
const rootRef = ref<HTMLElement | null>(null);

const selectedLabel = computed(
  () =>
    props.options.find((o) => o.value === props.modelValue)?.label ??
    props.modelValue
);

function selectOption(opt: SelectOption) {
  if (opt.disabled) return;
  emit("update:modelValue", opt.value);
  isOpen.value = false;
}

function onDocClick(e: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    isOpen.value = false;
  }
}

onMounted(() => document.addEventListener("mousedown", onDocClick));
onBeforeUnmount(() => document.removeEventListener("mousedown", onDocClick));
</script>

<template>
  <div
    ref="rootRef"
    class="cs-wrap"
    :style="minWidth ? { minWidth } : undefined"
  >
    <button
      type="button"
      class="cs-trigger"
      :class="{ open: isOpen }"
      @click="isOpen = !isOpen"
    >
      <span class="cs-label">{{ selectedLabel }}</span>
      <ChevronDown :size="15" class="cs-chevron" :class="{ rotated: isOpen }" />
    </button>

    <Transition name="cs-pop">
      <ul v-if="isOpen" class="cs-menu">
        <li
          v-for="opt in options"
          :key="opt.value"
          class="cs-item"
          :class="{
            active: opt.value === modelValue,
            disabled: opt.disabled,
          }"
          @click="selectOption(opt)"
        >
          <span class="cs-item-lbl">{{ opt.label }}</span>
          <Check v-if="opt.value === modelValue" :size="14" class="cs-check" />
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.cs-wrap {
  position: relative;
  display: inline-block;
  min-width: 240px;
}

.cs-trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--bg-primary);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 6px 12px;
  font-family: var(--font-sans);
  font-size: 0.77rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  text-align: start;
}

.cs-trigger:hover,
.cs-trigger.open {
  border-color: var(--oil-gold);
  background: var(--bg-elevated);
}

.cs-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cs-chevron {
  color: #94a3b8;
  flex-shrink: 0;
  transition: transform 0.16s ease;
}

.cs-chevron.rotated {
  transform: rotate(180deg);
  color: #f59e0b;
}

.cs-menu {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline-start: 0;
  min-width: 100%;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35);
  z-index: 80;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.cs-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 0.76rem;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s ease, color 0.12s ease;
}

.cs-item:hover:not(.disabled) {
  background: rgba(245, 158, 11, 0.12);
  color: var(--text-primary);
}

.cs-item.active {
  background: rgba(245, 158, 11, 0.18);
  color: var(--oil-gold);
  font-weight: 700;
}

.cs-item.disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.cs-check {
  color: #f59e0b;
  flex-shrink: 0;
}

.cs-pop-enter-active,
.cs-pop-leave-active {
  transition: opacity 0.12s ease, transform 0.12s ease;
}

.cs-pop-enter-from,
.cs-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
