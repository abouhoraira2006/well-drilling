<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Box, Eye, EyeOff, Focus, Layers3, RotateCcw } from "lucide-vue-next";
import type { CompletionState } from "../../../types/completion";
import { CompletionScene, type CompletionCameraPreset } from "../../../three/CompletionScene";

const props = defineProps<{
  state: CompletionState | null;
  theme: "dark" | "light";
}>();

const { t } = useI18n();

const containerRef = ref<HTMLElement | null>(null);
const formationsVisible = ref(true);
const casingsVisible = ref(true);
const scene = shallowRef<CompletionScene | null>(null);
let rebuildTimer: number | null = null;

// Geometry/topology fingerprint: trigger full 3D rebuild ONLY when scenario,
// profile depth/open-hole, tubing size, or string items change.
const geometrySignature = computed(() => {
  const s = props.state;
  if (!s) return "null";
  const itemsKey = s.string_items
    .map(
      (i) =>
        `${i.id ?? ""}:${i.slot}:${i.model_key}:${i.variant ?? ""}:${i.depth_m}:${i.od_mm}`
    )
    .join("|");
  return [
    s.scenario,
    s.selected_tubing_size ?? "",
    s.well_profile.target_depth_m,
    s.well_profile.open_hole ? 1 : 0,
    itemsKey,
  ].join(";");
});

// Operational fingerprint: update valve/packer/perforation cues and flow in place
// without disposing and recreating formations, casings, and tools.
const operationalSignature = computed(() => {
  const s = props.state;
  if (!s) return "null";
  return [
    s.phase,
    s.packer_set ? 1 : 0,
    s.perforated ? 1 : 0,
    s.scssv_open ? 1 : 0,
    s.tree_wing_open ? 1 : 0,
    s.gas_lift_rate_setpoint_m3_d > 0 ? 1 : 0,
  ].join(";");
});

function scheduleRebuild() {
  if (rebuildTimer !== null) {
    window.clearTimeout(rebuildTimer);
  }
  // Coalesce rapid reactive mutations (depth/variant/choke) into one rebuild.
  rebuildTimer = window.setTimeout(() => {
    rebuildTimer = null;
    scene.value?.rebuild(props.state ? toRaw(props.state) : null);
  }, 0);
}

function mountScene() {
  if (!containerRef.value || scene.value) return;
  const instance = markRaw(new CompletionScene(containerRef.value));
  instance.setTheme(props.theme);
  instance.setFormationsVisible(formationsVisible.value);
  instance.setCasingsVisible(casingsVisible.value);
  instance.rebuild(props.state ? toRaw(props.state) : null);
  scene.value = instance;
}

function disposeScene() {
  if (rebuildTimer !== null) {
    window.clearTimeout(rebuildTimer);
    rebuildTimer = null;
  }
  scene.value?.dispose();
  scene.value = null;
}

function setPreset(preset: CompletionCameraPreset) {
  scene.value?.frameToPreset(preset, true);
}

function toggleFormations() {
  formationsVisible.value = !formationsVisible.value;
  scene.value?.setFormationsVisible(formationsVisible.value);
}

function toggleCasings() {
  casingsVisible.value = !casingsVisible.value;
  scene.value?.setCasingsVisible(casingsVisible.value);
}

onMounted(() => {
  mountScene();
});

onBeforeUnmount(() => {
  disposeScene();
});

watch(
  () => props.theme,
  (theme) => {
    scene.value?.setTheme(theme);
  }
);

watch(geometrySignature, () => {
  scheduleRebuild();
});

watch(operationalSignature, () => {
  // Pending structural rebuild will apply the latest operational state.
  if (rebuildTimer !== null) return;
  scene.value?.updateOperationalState(props.state ? toRaw(props.state) : null);
});
</script>

<template>
  <div class="completion-3d">
    <div class="viewport-toolbar">
      <div class="toolbar-left">
        <span class="toolbar-title"><Box :size="13" />{{ t("completion.view3d.title") }}</span>
        <span class="toolbar-sub">{{ t("completion.view3d.liveLabel") }}</span>
      </div>
      <div class="toolbar-actions">
        <button type="button" class="vp-btn" @click="setPreset('full_string')">
          <Layers3 :size="12" />
          <span>{{ t("completion.view3d.presets.fullString") }}</span>
        </button>
        <button type="button" class="vp-btn" @click="setPreset('surface_tree')">
          <Focus :size="12" />
          <span>{{ t("completion.view3d.presets.surfaceTree") }}</span>
        </button>
        <button type="button" class="vp-btn" @click="setPreset('packer_zone')">
          <Focus :size="12" />
          <span>{{ t("completion.view3d.presets.packerZone") }}</span>
        </button>
        <button type="button" class="vp-btn" @click="setPreset('reset')">
          <RotateCcw :size="12" />
          <span>{{ t("completion.view3d.presets.reset") }}</span>
        </button>
        <button type="button" class="vp-btn" :class="{ active: formationsVisible }" @click="toggleFormations">
          <Eye v-if="formationsVisible" :size="12" />
          <EyeOff v-else :size="12" />
          <span>{{ formationsVisible ? t("completion.view3d.hideFormations") : t("completion.view3d.showFormations") }}</span>
        </button>
        <button type="button" class="vp-btn" :class="{ active: casingsVisible }" @click="toggleCasings">
          <Eye v-if="casingsVisible" :size="12" />
          <EyeOff v-else :size="12" />
          <span>{{ casingsVisible ? t("completion.view3d.hideCasing") : t("completion.view3d.showCasing") }}</span>
        </button>
      </div>
    </div>
    <div
      ref="containerRef"
      class="viewport-canvas"
      data-viewport-zoom="true"
      aria-label="3D completion assembly viewport"
    ></div>
  </div>
</template>

<style scoped>
.completion-3d {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-panel);
  overflow: hidden;
}

.viewport-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-panel-elevated);
  flex-wrap: wrap;
}

.toolbar-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.toolbar-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--text-primary);
}

.toolbar-sub {
  font-size: 0.64rem;
  color: var(--text-muted);
}

.toolbar-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.vp-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 7px;
  font-size: 0.64rem;
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--bg-control);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  cursor: pointer;
  white-space: nowrap;
}

.vp-btn:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.vp-btn.active {
  color: var(--accent-gold);
  border-color: rgba(245, 158, 11, 0.45);
  background: rgba(245, 158, 11, 0.1);
}

.viewport-canvas {
  flex: 1;
  min-height: 420px;
  position: relative;
  touch-action: none;
}

.viewport-canvas :deep(canvas) {
  outline: none;
}
</style>
