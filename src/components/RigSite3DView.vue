<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { AlertTriangle, Box, Layers, Maximize2, Minimize2, Pause, Play } from "lucide-vue-next";
import { useSim3dStore } from "../stores/sim3dStore";
import { fmtDepth, fmtMw, fmtRop, fmtWeight } from "../utils/units";
import { useSimulatorStore } from "../stores/simulatorStore";
import { RigScene, type CameraPreset } from "../three/RigScene";
import { BitCamScene } from "../three/BitCamScene";
import type { WellboreLabel2D } from "../three/SubsurfaceWellbore";
import WellDepthNavigator, { type DepthMarker } from "./WellDepthNavigator.vue";
import { useRender3DMode } from "../stores/renderModeStore";

const { t, locale } = useI18n();
const { render3DMode, setRender3DMode } = useRender3DMode();
const {
  s3d,
  st,
  out,
  isBlowout,
  isCompleted,
  isNotStarted,
  activeViewportMode,
  setViewportMode,
  togglePlayPause,
  toggleAutoBuild,
} = useSim3dStore();
const { state: simState, openEquipmentDrawer } = useSimulatorStore();

const sceneContainer = ref<HTMLElement | null>(null);
const bitCamContainer = ref<HTMLElement | null>(null);
const labels2D = ref<WellboreLabel2D[]>([]);
const navDepthM = ref(0);
const activeBitType = ref<"pdc" | "tricone">("pdc");

function toggleBitType() {
  const next = activeBitType.value === "pdc" ? "tricone" : "pdc";
  activeBitType.value = next;
  rigScene?.setBitType(next);
  bitCam?.setBitType(next);
}

let rigScene: RigScene | null = null;
let bitCam: BitCamScene | null = null;

const drillingMaxDepthM = computed(() =>
  Math.max(3500, Math.round(st.value?.tvd_m ?? 3500))
);

const drillingNavMarkers = computed<DepthMarker[]>(() => {
  const list: DepthMarker[] = [
    { depthM: 0, label: "Surface / BOP", kind: "surface" },
  ];
  const shoeM = st.value?.last_casing_shoe_m ?? 0;
  if (shoeM > 0) {
    list.push({ depthM: shoeM, label: "Casing Shoe", kind: "casing" });
  }
  const bitM = st.value?.bit_depth_m ?? 0;
  if (bitM > 0) {
    list.push({ depthM: bitM, label: "Bit", kind: "bit" });
  }
  const resFormation = simState.formations.find((f) => f.bottom_m >= 3300);
  list.push({
    depthM: resFormation ? resFormation.top_m : 3300,
    label: locale.value === "ar" ? "المكمن المستهدف" : "Target Reservoir",
    kind: "reservoir",
  });
  return list;
});

function onNavJumpToDepth(depthM: number) {
  navDepthM.value = depthM;
  rigScene?.focusDepth(depthM, true);
}

const presets = computed<{ id: CameraPreset; label: string }[]>(() => [
  { id: "overview", label: t("rig3d.overview") },
  { id: "rig_floor", label: "RIG FLOOR" },
  { id: "bop", label: "BOP" },
  { id: "bit", label: "BIT" },
  { id: "returns", label: "RETURNS" },
]);

const isCasingOrCementing = computed(
  () =>
    st.value?.op_state === "casing_and_cementing" ||
    s3d.autoPhase === "cementing"
);

const isTripping = computed(
  () =>
    st.value?.op_state === "tripping_out" ||
    st.value?.op_state === "tripping_in"
);

const activeHazard = computed(() => {
  const cur = st.value;
  if (!cur) return null;
  if (isBlowout.value) {
    return {
      kind: "blowout",
      title: t("report.kinds.blowout"),
      detail: locale.value === "ar" ? cur.guided_hint_ar : cur.guided_hint_en,
    };
  }
  if (cur.kick_active) {
    return {
      kind: "kick",
      title:
        locale.value === "ar"
          ? "تحذير: رفسة غاز (Kick)"
          : locale.value === "fr"
            ? "Alerte : Venue de gaz (Kick)"
            : "Warning: Gas Kick",
      detail: locale.value === "ar" ? cur.guided_hint_ar : cur.guided_hint_en,
    };
  }
  if (cur.salt_creep_active) {
    return {
      kind: "salt",
      title:
        locale.value === "ar"
          ? "تحذير: زحف ملحي (Salt Creep)"
          : locale.value === "fr"
            ? "Alerte : Fluage du sel"
            : "Warning: Salt Creep",
      detail: locale.value === "ar" ? cur.guided_hint_ar : cur.guided_hint_en,
    };
  }
  if (cur.lost_circulation_active) {
    return {
      kind: "loss",
      title:
        locale.value === "ar"
          ? "تحذير: فقدان دورة الطين"
          : locale.value === "fr"
            ? "Alerte : Perte de circulation"
            : "Warning: Lost Circulation",
      detail: locale.value === "ar" ? cur.guided_hint_ar : cur.guided_hint_en,
    };
  }
  if (cur.pack_off_active) {
    return {
      kind: "packoff",
      title:
        locale.value === "ar"
          ? "تحذير: انسداد حلقي (Pack-Off)"
          : locale.value === "fr"
            ? "Alerte : Bourrage annulaire"
            : "Warning: Annular Pack-Off",
      detail: locale.value === "ar" ? cur.guided_hint_ar : cur.guided_hint_en,
    };
  }
  return null;
});

function selectPreset(p: CameraPreset) {
  s3d.autoCameraFollow = false; // Manual preset overrides auto-follow
  s3d.cameraPreset = p;
  rigScene?.setCameraPreset(p);
}

function toggleAutoCameraFollow() {
  s3d.autoCameraFollow = !s3d.autoCameraFollow;
}

// Auto-Camera Follow: smoothly moves camera to follow active operation
watch(
  () => [
    s3d.autoCameraFollow,
    s3d.isRunning,
    st.value?.op_state,
    s3d.autoPhase,
    Math.round((st.value?.bit_depth_m ?? 0) / 50),
  ],
  () => {
    if (!s3d.autoCameraFollow || !s3d.isRunning || !rigScene || !st.value) return;
    const op = st.value.op_state;
    let target: CameraPreset = "overview";
    if (op === "connection" || op === "tripping_out" || op === "tripping_in") {
      target = "rig_floor";
    } else if (op === "casing_and_cementing" || s3d.autoPhase === "cementing") {
      target = "overview";
    } else if (op === "leak_off_test" || op === "kick_shut_in") {
      target = "bop";
    } else if (op === "drilling") {
      target = "bit";
    }
    s3d.cameraPreset = target;
    rigScene.setCameraPreset(target);
  }
);

function zoomIn() {
  rigScene?.zoom(0.82);
}

function zoomOut() {
  rigScene?.zoom(1.22);
}

function toggleRotate() {
  if (rigScene) {
    s3d.autoRotate = rigScene.toggleAutoRotate();
  }
}

function toggleSimFullscreen() {
  s3d.simFullscreen = !s3d.simFullscreen;
}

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

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === "Escape" && s3d.simFullscreen) {
    s3d.simFullscreen = false;
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown);
  if (sceneContainer.value) {
    rigScene = new RigScene(
      sceneContainer.value,
      simState.formations,
      () => ({
        isRunning: s3d.isRunning,
        rpm: st.value?.rpm ?? 0,
        spm: st.value ? Math.round(st.value.flow_in_lpm / 18.8) : 0,
        flowOutLpm: st.value?.flow_out_lpm ?? 0,
        vaMinusVs: out.value
          ? out.value.hydraulics.annular_velocity_m_s - out.value.hydraulics.cuttings_slip_velocity_m_s
          : 0.4,
        blockNormalizedY: s3d.blockNormalizedY,
        slipsSet: s3d.slipsSet,
        roughneckExtended: s3d.roughneckExtended,
        standInTransitProgress: s3d.standInTransitProgress,
        bopClosed: st.value?.bop_closed ?? false,
        pitGainM3: st.value?.pit_gain_m3 ?? 0,
        lostCirculationActive: st.value?.lost_circulation_active ?? false,
        isBlowout: isBlowout.value,
        bitDepthM: st.value?.bit_depth_m ?? 50,
        holeDepthM: st.value?.tvd_m ?? 50,
        lastCasingShoeM: st.value?.last_casing_shoe_m ?? 100,
        cementProgress: s3d.cementProgress,
        cementShoeM: s3d.cementShoeM,
        isCasingOrCementing: isCasingOrCementing.value,
        flowRateLpm: st.value?.flow_in_lpm ?? 0,
        kickActive: st.value?.kick_active ?? false,
        influxVolumeM3: st.value?.influx_volume_m3 ?? 0,
        saltCreepActive: st.value?.salt_creep_active ?? false,
        formationName:
          locale.value === "ar"
            ? out.value?.formation.name_ar ?? "الميو-بليوسين"
            : out.value?.formation.name_en ?? "Mio-Pliocene",
      }),
      (eqId) => openEquipmentDrawer(eqId),
      (lbls) => {
        const zoomed = s3d.cameraPreset !== "overview" || (rigScene?.isZoomedIn() ?? false);
        labels2D.value = zoomed ? [] : lbls;
      }
    );
    rigScene.setOnDepthChange((d) => {
      navDepthM.value = d;
    });
    rigScene.setRenderMode(render3DMode.value);
    navDepthM.value = rigScene.getCurrentFocusDepth();
  }

  if (bitCamContainer.value) {
    bitCam = new BitCamScene(bitCamContainer.value, () => ({
      isRunning: s3d.isRunning,
      isCasingOrCementing: isCasingOrCementing.value || isTripping.value,
      rpm: st.value?.rpm ?? 0,
      spm: st.value ? Math.round(st.value.flow_in_lpm / 18.8) : 0,
      wobTons: st.value?.wob_tons ?? 0,
      formationColor: out.value?.formation.color_hex ?? "#b45309",
    }));
    bitCam.setRenderMode(render3DMode.value);
  }
});

watch(render3DMode, (mode) => {
  rigScene?.setRenderMode(mode);
  bitCam?.setRenderMode(mode);
});

watch(
  () => [
    s3d.isRunning,
    st.value,
    out.value,
    s3d.cameraPreset,
    s3d.cementProgress,
    s3d.blockNormalizedY,
  ],
  () => {
    rigScene?.requestRender();
    bitCam?.requestRender();
  }
);

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeyDown);
  rigScene?.dispose();
  bitCam?.dispose();
});
</script>

<template>
  <div class="rig3d-wrap">
    <!-- 3D WebGL Canvas Mount -->
    <div ref="sceneContainer" class="webgl-host"></div>

    <!-- Interactive Depth-Ruler Navigator -->
    <WellDepthNavigator
      class="rig-depth-nav"
      :min-depth-m="0"
      :max-depth-m="drillingMaxDepthM"
      :current-depth-m="navDepthM"
      :markers="drillingNavMarkers"
      pill-side="end"
      @update:current-depth-m="navDepthM = $event"
      @jump-to-depth="onNavJumpToDepth"
    />

    <!-- Floating 2D/HTML Labels synced to 3D Wellbore -->
    <div class="labels-layer">
      <div
        v-for="l in labels2D"
        :key="l.id"
        v-show="l.visible"
        class="label-3d mono"
        :style="{ left: `${l.x}px`, top: `${l.y}px`, borderColor: l.color, color: l.color }"
      >
        {{ l.text }}
      </div>
    </div>

    <!-- Connection / Tripping Status Badge -->
    <div v-if="!s3d.simFullscreen && s3d.connectionStatusText" class="conn-status-badge">
      {{ s3d.connectionStatusText }}
    </div>

    <!-- Auto-Build Timer & Active Speed Badge -->
    <div v-if="!s3d.simFullscreen && s3d.autoBuildActive" class="autobuild-hud-pill">
      <span>
        {{ t("rig3d.autoBuild") }} ({{
          s3d.autoBuildSpeed === "fast"
            ? t("rig3d.fast")
            : s3d.autoBuildSpeed === "medium"
              ? t("rig3d.medium")
              : t("rig3d.slow")
        }})
      </span>
      <span class="mono">
        {{ String(Math.floor(s3d.autoBuildElapsedSec / 60)).padStart(2, "0") }}:{{
          String(Math.floor(s3d.autoBuildElapsedSec % 60)).padStart(2, "0")
        }}
      </span>
    </div>

    <!-- Auto 1x Slowdown Badge -->
    <div v-if="!s3d.simFullscreen && s3d.autoSlowdownActive" class="slowdown-badge">
      {{ t("rig3d.slowdown") }}
    </div>

    <!-- Top-Left Floating Mini Telemetry HUD -->
    <div v-if="!s3d.simFullscreen && st && out" class="mini-hud">
      <div class="hud-cell"><span>Block</span><strong class="mono">{{ fmtDepth(s3d.blockNormalizedY * 28, s3d.unitSystem) }}</strong></div>
      <div class="hud-cell"><span>Hookload</span><strong class="mono">{{ fmtWeight(out.drilling.hookload_tons, s3d.unitSystem) }}</strong></div>
      <div class="hud-cell"><span>WOB</span><strong class="mono">{{ fmtWeight(s3d.isRunning ? st.wob_tons : 0, s3d.unitSystem) }}</strong></div>
      <div class="hud-cell"><span>Bit Depth</span><strong class="mono">{{ fmtDepth(st.bit_depth_m, s3d.unitSystem) }}</strong></div>
      <div class="hud-cell"><span>Hole Depth</span><strong class="mono">{{ fmtDepth(st.tvd_m, s3d.unitSystem) }}</strong></div>
      <div class="hud-cell"><span>ROP</span><strong class="mono">{{ fmtRop(s3d.isRunning ? out.drilling.rop_m_hr : 0, s3d.unitSystem) }}</strong></div>
      <div class="hud-cell"><span>Flow Out</span><strong class="mono">{{ s3d.isRunning ? st.flow_out_pct.toFixed(0) : "0" }}%</strong></div>
      <div class="hud-cell"><span>ECD</span><strong class="mono">{{ fmtMw(s3d.isRunning ? out.hydraulics.ecd_sg : st.mud_weight_sg, s3d.unitSystem) }}</strong></div>
    </div>

    <!-- Right-Side Camera Preset Buttons & Zoom/Rotate -->
    <div class="cam-dock">
      <button
        class="cam-btn cam-fullscreen-btn"
        :class="{ active: s3d.simFullscreen }"
        :title="s3d.simFullscreen ? t('rig3d.exitFullscreen') : t('rig3d.fullscreen')"
        @click="toggleSimFullscreen"
      >
        <Minimize2 v-if="s3d.simFullscreen" :size="14" />
        <Maximize2 v-else :size="14" />
        <span>{{ s3d.simFullscreen ? t("rig3d.exitFullscreen") : t("rig3d.fullscreen") }}</span>
      </button>
      <button
        v-if="s3d.simFullscreen"
        class="cam-btn cam-play-btn"
        :class="{ active: s3d.primaryModule === 'drilling' ? s3d.autoBuildActive : s3d.isRunning }"
        @click="handleFullscreenPlayPause"
      >
        <Pause v-if="s3d.primaryModule === 'drilling' ? s3d.autoBuildActive : s3d.isRunning" :size="14" />
        <Play v-else :size="14" />
        <span>{{ (s3d.primaryModule === 'drilling' ? s3d.autoBuildActive : s3d.isRunning) ? t("rig3d.pause") : t("rig3d.play") }}</span>
      </button>
      <div
        v-if="s3d.simFullscreen"
        class="cam-zoom-row"
        role="group"
        :aria-label="t('subTabs.viewToggleLabel')"
      >
        <button
          class="cam-btn cam-mode-btn"
          :class="{ active: activeViewportMode === '2d' }"
          @click="setViewportMode('2d')"
        >
          <Layers :size="12" />
          <span>{{ t("subTabs.view2d") }}</span>
        </button>
        <button
          class="cam-btn cam-mode-btn"
          :class="{ active: activeViewportMode === '3d' }"
          @click="setViewportMode('3d')"
        >
          <Box :size="12" />
          <span>{{ t("subTabs.view3d") }}</span>
        </button>
      </div>
      <div class="cam-divider"></div>
      <button
        v-for="p in presets"
        :key="p.id"
        class="cam-btn"
        :class="{ active: s3d.cameraPreset === p.id }"
        @click="selectPreset(p.id)"
      >
        {{ p.label }}
      </button>
      <div class="cam-divider"></div>
      <div class="cam-zoom-row">
        <button class="cam-btn mono" @click="zoomIn">+</button>
        <button class="cam-btn mono" @click="zoomOut">−</button>
      </div>
      <button class="cam-btn" :class="{ active: s3d.autoRotate }" @click="toggleRotate">⟳ {{ t("rig3d.rotate") }}</button>
      <button
        class="cam-btn"
        :class="{ active: s3d.autoCameraFollow }"
        :title="t('rig3d.autoFollowTitle')"
        @click="toggleAutoCameraFollow"
      >
        {{ t("rig3d.autoFollow") }}
      </button>
      <div class="cam-divider"></div>
      <div class="cam-zoom-row" role="group" :title="t('equipmentLib.compareSourceTitle')">
        <button
          class="cam-btn cam-mode-btn"
          :class="{ active: render3DMode === 'glb' }"
          @click="setRender3DMode('glb')"
        >
          GLB
        </button>
        <button
          class="cam-btn cam-mode-btn"
          :class="{ active: render3DMode === 'procedural' }"
          @click="setRender3DMode('procedural')"
        >
          3D
        </button>
      </div>
    </div>

    <!-- Bottom-Left Picture-in-Picture BIT CAM (visible in normal & fullscreen) -->
    <div class="bit-cam-pip" :class="{ 'fs-pip': s3d.simFullscreen }">
      <div class="pip-hdr">
        <span class="mono">BIT CAM</span>
        <button
          type="button"
          class="bit-swap-btn mono"
          :title="locale === 'ar' ? 'تبديل الـ BIT' : 'Switch Bit Type'"
          @click="toggleBitType"
        >
          {{ activeBitType === "pdc" ? "PDC" : "TRI" }}
        </button>
        <span class="pip-dot" :class="{ off: !s3d.isRunning }">
          {{
            s3d.isRunning
              ? `● ${t("rig3d.live")}`
              : isCompleted
                ? `✓ ${t("rig3d.done")}`
                : isNotStarted
                  ? `○ ${t("rig3d.standby")}`
                  : `❚❚ ${t("rig3d.paused")}`
          }}
        </span>
      </div>
      <div ref="bitCamContainer" class="pip-host"></div>
      <div v-if="isCasingOrCementing || isTripping" class="bitcam-overlay">
        {{
          isCasingOrCementing
            ? t("rig3d.casingOverlay")
            : t("rig3d.trippingOverlay")
        }}
      </div>
    </div>

    <!-- Non-blocking Floating Hazard Alert -->
    <div v-if="!s3d.simFullscreen && activeHazard" class="hazard-float-card" :class="activeHazard.kind">
      <div class="hazard-float-hdr">
        <AlertTriangle :size="15" />
        <span>{{ activeHazard.title }}</span>
        <span
          v-if="s3d.autoMitigateHazards && s3d.autoBuildActive && activeHazard.kind !== 'blowout'"
          class="hazard-auto-pill"
        >
          AUTO
        </span>
      </div>
      <p v-if="activeHazard.detail" class="hazard-float-desc">{{ activeHazard.detail }}</p>
    </div>
  </div>
</template>

<style scoped>
.rig3d-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 240px;
  overflow: hidden;
  background: #0b1120;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
}

.webgl-host {
  width: 100%;
  height: 100%;
}

.rig-depth-nav {
  position: absolute;
  left: 10px;
  top: 106px;
  bottom: 172px;
  z-index: 8;
}

.labels-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.label-3d {
  position: absolute;
  transform: translate(-50%, -50%);
  background: rgba(11, 17, 32, 0.85);
  border: 1px solid;
  border-radius: 4px;
  padding: 1px 6px;
  font-size: 0.65rem;
  font-weight: 700;
  white-space: nowrap;
}

.conn-status-badge {
  position: absolute;
  top: 58px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(245, 158, 11, 0.94);
  color: #0b1120;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}

.autobuild-hud-pill {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(11, 17, 32, 0.9);
  border: 1px solid var(--oil-gold);
  color: var(--oil-gold);
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.slowdown-badge {
  position: absolute;
  top: 38px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(6, 182, 212, 0.92);
  color: #0b1120;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}

.mini-hud {
  position: absolute;
  top: 10px;
  left: 10px;
  display: grid;
  grid-template-columns: repeat(4, auto);
  gap: 6px;
  background: rgba(11, 17, 32, 0.88);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 8px;
  padding: 6px 10px;
  pointer-events: none;
}

.hud-cell {
  display: flex;
  flex-direction: column;
  padding: 0 6px;
}

.hud-cell span {
  font-size: 0.6rem;
  color: #94a3b8;
}

.hud-cell strong {
  font-size: 0.76rem;
  color: #f8fafc;
}

.cam-dock {
  position: absolute;
  top: 8px;
  right: 8px;
  max-height: calc(100% - 16px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: rgba(11, 17, 32, 0.86);
  backdrop-filter: blur(4px);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 5px;
}

.cam-zoom-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.cam-mode-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
}

.cam-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 5px 9px;
  border-radius: 5px;
  font-family: var(--font-sans);
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
}

.cam-btn.active,
.cam-btn:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.cam-play-btn,
.cam-fullscreen-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-color: rgba(245, 158, 11, 0.45);
}

.cam-play-btn {
  border-color: rgba(16, 185, 129, 0.55);
  color: var(--safe-emerald);
}

.cam-play-btn.active {
  background: rgba(16, 185, 129, 0.16);
  border-color: var(--safe-emerald);
  color: #34d399;
}

.cam-divider {
  height: 1px;
  background: var(--border-subtle);
  margin: 2px 0;
}

.bit-cam-pip {
  position: absolute;
  bottom: 10px;
  left: 10px;
  width: 184px;
  background: #070c17;
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
}

.bit-cam-pip.fs-pip {
  width: 204px;
}

.bit-cam-pip.fs-pip .pip-host {
  width: 204px;
  height: 148px;
}

.pip-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 8px;
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.65rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.pip-dot {
  color: var(--safe-emerald);
}

.pip-dot.off {
  color: var(--text-muted);
}

.pip-host {
  width: 184px;
  height: 132px;
}

.bitcam-overlay {
  position: absolute;
  inset: 22px 0 0 0;
  background: rgba(11, 17, 32, 0.78);
  display: grid;
  place-items: center;
  text-align: center;
  padding: 8px;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.hazard-float-card {
  position: absolute;
  bottom: 12px;
  right: 12px;
  z-index: 15;
  pointer-events: none;
  max-width: 310px;
  padding: 9px 12px;
  border-radius: 10px;
  background: rgba(24, 15, 18, 0.88);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(245, 158, 11, 0.55);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hazard-float-card.blowout,
.hazard-float-card.kick {
  border-color: rgba(239, 68, 68, 0.75);
  background: rgba(34, 12, 16, 0.92);
}

.hazard-float-hdr {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
  font-weight: 800;
  color: #fbbf24;
}

.hazard-float-card.blowout .hazard-float-hdr,
.hazard-float-card.kick .hazard-float-hdr {
  color: #f87171;
}

.hazard-auto-pill {
  margin-inline-start: auto;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 0.62rem;
  font-weight: 800;
  background: rgba(34, 197, 94, 0.2);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.45);
}

.hazard-float-desc {
  margin: 0;
  font-size: 0.7rem;
  line-height: 1.38;
  color: #e2e8f0;
}

@media (max-width: 1366px), (max-height: 760px) {
  .mini-hud {
    gap: 4px;
    padding: 4px 7px;
  }

  .hud-cell {
    padding: 0 4px;
  }

  .hud-cell strong {
    font-size: 0.7rem;
  }

  .bit-cam-pip {
    width: 148px;
  }

  .rig-depth-nav {
    top: 90px;
    bottom: 146px;
  }

  .pip-host {
    width: 148px;
    height: 106px;
  }

  .cam-btn {
    padding: 4px 7px;
    font-size: 0.65rem;
  }
}

@media (max-width: 780px) {
  .mini-hud {
    grid-template-columns: repeat(2, auto);
  }

  .bit-cam-pip {
    display: none;
  }
}
.bit-swap-btn {
  border: 1px solid rgba(56, 189, 248, 0.45);
  background: rgba(14, 116, 144, 0.25);
  color: #7dd3fc;
  font-size: 0.6rem;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  cursor: pointer;
}

.bit-swap-btn:hover {
  background: rgba(56, 189, 248, 0.35);
  color: #e0f2fe;
}
</style>
