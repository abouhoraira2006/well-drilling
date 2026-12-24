<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  Box,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
} from "lucide-vue-next";
import { useSim3dStore } from "../../stores/sim3dStore";

const { t } = useI18n();
const {
  s3d,
  isCompleted,
  isNotStarted,
  activeViewportMode,
  setViewportMode,
  togglePlayPause,
  toggleAutoBuild,
} = useSim3dStore();

const statusText = computed(() => {
  if (s3d.isRunning) return t("rig3d.live");
  if (isCompleted.value) return t("rig3d.done");
  if (isNotStarted.value) return t("rig3d.standby");
  return t("rig3d.paused");
});

function handleFullscreenPlayPause() {
  if (s3d.primaryModule === "drilling") {
    toggleAutoBuild();
    if (!s3d.autoBuildActive) {
      s3d.isRunning = false;
    }
  } else {
    togglePlayPause();
  }
}

function toggleFullscreen() {
  s3d.simFullscreen = !s3d.simFullscreen;
}
</script>

<template>
    <header class="sch2d-hdr">
      <div class="sch2d-title-group">
        <Layers :size="15" class="sch2d-icon" />
        <div class="sch2d-title-text">
          <strong class="sch2d-title">{{ t("schematic2d.title") }}</strong>
          <span class="sch2d-sub">{{ t("schematic2d.subtitle") }}</span>
        </div>
        <span class="sch2d-status mono" :class="{ live: s3d.isRunning, done: isCompleted }">
          {{ statusText }}
        </span>
      </div>

      <div class="sch2d-hdr-actions">
        <div
          v-if="s3d.simFullscreen"
          class="fs-view-toggle"
          role="group"
          :aria-label="t('subTabs.viewToggleLabel')"
        >
          <button
            class="fs-btn"
            :class="{ active: activeViewportMode === '2d' }"
            @click="setViewportMode('2d')"
          >
            <Layers :size="13" />
            <span>{{ t("subTabs.view2d") }}</span>
          </button>
          <button
            class="fs-btn"
            :class="{ active: activeViewportMode === '3d' }"
            @click="setViewportMode('3d')"
          >
            <Box :size="13" />
            <span>{{ t("subTabs.view3d") }}</span>
          </button>
        </div>

        <button
          v-if="s3d.simFullscreen"
          class="fs-btn play-btn"
          :class="{ active: s3d.primaryModule === 'drilling' ? s3d.autoBuildActive : s3d.isRunning }"
          @click="handleFullscreenPlayPause"
        >
          <Pause v-if="s3d.primaryModule === 'drilling' ? s3d.autoBuildActive : s3d.isRunning" :size="13" />
          <Play v-else :size="13" />
          <span>{{ (s3d.primaryModule === 'drilling' ? s3d.autoBuildActive : s3d.isRunning) ? t("rig3d.pause") : t("rig3d.play") }}</span>
        </button>

        <button
          class="fs-btn"
          :title="s3d.simFullscreen ? t('rig3d.exitFullscreen') : t('rig3d.fullscreen')"
          @click="toggleFullscreen"
        >
          <Minimize2 v-if="s3d.simFullscreen" :size="13" />
          <Maximize2 v-else :size="13" />
          <span class="hide-compact">{{ s3d.simFullscreen ? t("rig3d.exitFullscreen") : t("rig3d.fullscreen") }}</span>
        </button>
      </div>
    </header>
</template>

<style scoped src="./wellboreSchematicHeader.css"></style>
