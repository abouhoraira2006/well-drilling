<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";

const props = withDefaults(
  defineProps<{
    orientation: "horizontal" | "vertical";
    label?: string;
    title?: string;
    /** Keyboard step in pixels when pressing arrow keys. */
    step?: number;
  }>(),
  {
    label: "Resize panel",
    title: "Drag to resize · Double-click to reset",
    step: 16,
  }
);

const emit = defineEmits<{
  (e: "drag-start", event: PointerEvent): void;
  (e: "drag-delta", deltaPx: number): void;
  (e: "drag-end"): void;
  (e: "reset"): void;
  (e: "key-nudge", deltaPx: number): void;
}>();

const isDragging = ref(false);
let startCoord = 0;

function onPointerMove(e: PointerEvent) {
  if (!isDragging.value) return;
  const current = props.orientation === "horizontal" ? e.clientY : e.clientX;
  emit("drag-delta", current - startCoord);
}

function cleanupListeners() {
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
}

function onPointerUp() {
  if (!isDragging.value) return;
  isDragging.value = false;
  cleanupListeners();
  emit("drag-end");
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0) return;
  e.preventDefault();
  isDragging.value = true;
  startCoord = props.orientation === "horizontal" ? e.clientY : e.clientX;
  document.body.style.cursor =
    props.orientation === "horizontal" ? "row-resize" : "col-resize";
  document.body.style.userSelect = "none";
  emit("drag-start", e);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
}

function onKeydown(e: KeyboardEvent) {
  const mult = e.shiftKey ? 3 : 1;
  const step = props.step * mult;
  if (e.key === "Enter") {
    e.preventDefault();
    emit("reset");
    return;
  }
  if (props.orientation === "horizontal") {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      emit("key-nudge", -step);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      emit("key-nudge", step);
    }
  } else {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      emit("key-nudge", -step);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      emit("key-nudge", step);
    }
  }
}

onBeforeUnmount(() => {
  cleanupListeners();
});
</script>

<template>
  <div
    class="dock-splitter"
    :class="[orientation, { dragging: isDragging }]"
    role="separator"
    :aria-orientation="orientation"
    :aria-label="label"
    :title="title"
    tabindex="0"
    @pointerdown="onPointerDown"
    @dblclick="emit('reset')"
    @keydown="onKeydown"
  >
    <span class="splitter-grip" aria-hidden="true" />
  </div>
</template>

<style scoped>
.dock-splitter {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  z-index: 12;
  outline: none;
  touch-action: none;
}

.dock-splitter.horizontal {
  height: 7px;
  width: 100%;
  margin: -3px 0;
  cursor: row-resize;
}

.dock-splitter.vertical {
  width: 7px;
  height: 100%;
  margin: 0 -3px;
  cursor: col-resize;
}

.dock-splitter::before {
  content: "";
  position: absolute;
  background: transparent;
  transition: background 0.14s ease;
}

.dock-splitter.horizontal::before {
  left: 0;
  right: 0;
  top: 50%;
  height: 2px;
  transform: translateY(-50%);
}

.dock-splitter.vertical::before {
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  transform: translateX(-50%);
}

.dock-splitter:hover::before,
.dock-splitter:focus-visible::before,
.dock-splitter.dragging::before {
  background: var(--accent-primary);
}

.splitter-grip {
  border-radius: 999px;
  background: var(--border-strong);
  opacity: 0.55;
  transition: opacity 0.14s ease, background 0.14s ease, transform 0.14s ease;
}

.dock-splitter.horizontal .splitter-grip {
  width: 34px;
  height: 3px;
}

.dock-splitter.vertical .splitter-grip {
  width: 3px;
  height: 34px;
}

.dock-splitter:hover .splitter-grip,
.dock-splitter:focus-visible .splitter-grip,
.dock-splitter.dragging .splitter-grip {
  opacity: 1;
  background: var(--accent-primary);
}
</style>
