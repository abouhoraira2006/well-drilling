<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useSim3dStore } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";
import { RigScene, type CameraPreset } from "../three/RigScene";
import { BitCamScene } from "../three/BitCamScene";
import type { WellboreLabel2D } from "../three/SubsurfaceWellbore";

const { s3d, st, out, isBlowout, isCompleted, isNotStarted } = useSim3dStore();
const { state: simState, openEquipmentDrawer } = useSimulatorStore();

const sceneContainer = ref<HTMLElement | null>(null);
const bitCamContainer = ref<HTMLElement | null>(null);
const labels2D = ref<WellboreLabel2D[]>([]);

let rigScene: RigScene | null = null;
let bitCam: BitCamScene | null = null;

const presets: { id: CameraPreset; label: string }[] = [
  { id: "overview", label: "نظرة عامة" },
  { id: "rig_floor", label: "RIG FLOOR" },
  { id: "bop", label: "BOP" },
  { id: "bit", label: "BIT" },
  { id: "returns", label: "RETURNS" },
];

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

onMounted(() => {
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
        formationName: out.value?.formation.name_ar ?? "الميو-بليوسين",
      }),
      (eqId) => openEquipmentDrawer(eqId),
      (lbls) => {
        labels2D.value = lbls;
      }
    );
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
  }
});

onBeforeUnmount(() => {
  rigScene?.dispose();
  bitCam?.dispose();
});
</script>

<template>
  <div class="rig3d-wrap">
    <!-- 3D WebGL Canvas Mount -->
    <div ref="sceneContainer" class="webgl-host"></div>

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
    <div v-if="s3d.connectionStatusText" class="conn-status-badge">
      🔧 {{ s3d.connectionStatusText }}
    </div>

    <!-- Auto-Build Timer & Active Speed Badge -->
    <div v-if="s3d.autoBuildActive" class="autobuild-hud-pill">
      <span>
        ⚡ بناء تلقائي ({{
          s3d.autoBuildSpeed === "fast"
            ? "فائق 75ث"
            : s3d.autoBuildSpeed === "medium"
              ? "سريع 3د"
              : "عادي 5د"
        }})
      </span>
      <span class="mono">
        {{ String(Math.floor(s3d.autoBuildElapsedSec / 60)).padStart(2, "0") }}:{{
          String(Math.floor(s3d.autoBuildElapsedSec % 60)).padStart(2, "0")
        }}
      </span>
    </div>

    <!-- Auto 1x Slowdown Badge -->
    <div v-if="s3d.autoSlowdownActive" class="slowdown-badge">
      ⏱️ تباطؤ تلقائي لمراقبة العملية — 1x
    </div>

    <!-- Top-Left Floating Mini Telemetry HUD -->
    <div v-if="st && out" class="mini-hud">
      <div class="hud-cell"><span>Block</span><strong class="mono">{{ (s3d.blockNormalizedY * 28).toFixed(1) }} m</strong></div>
      <div class="hud-cell"><span>Hookload</span><strong class="mono">{{ out.drilling.hookload_tons.toFixed(1) }} t</strong></div>
      <div class="hud-cell"><span>WOB</span><strong class="mono">{{ s3d.isRunning ? st.wob_tons.toFixed(1) : "0.0" }} t</strong></div>
      <div class="hud-cell"><span>Bit Depth</span><strong class="mono">{{ st.bit_depth_m.toFixed(1) }} m</strong></div>
      <div class="hud-cell"><span>Hole Depth</span><strong class="mono">{{ st.tvd_m.toFixed(1) }} m</strong></div>
      <div class="hud-cell"><span>ROP</span><strong class="mono">{{ s3d.isRunning ? out.drilling.rop_m_hr.toFixed(1) : "0.0" }} m/h</strong></div>
      <div class="hud-cell"><span>Flow Out</span><strong class="mono">{{ s3d.isRunning ? st.flow_out_pct.toFixed(0) : "0" }}%</strong></div>
      <div class="hud-cell"><span>ECD</span><strong class="mono">{{ s3d.isRunning ? out.hydraulics.ecd_sg.toFixed(2) : st.mud_weight_sg.toFixed(2) }}</strong></div>
    </div>

    <!-- Right-Side Camera Preset Buttons & Zoom/Rotate -->
    <div class="cam-dock">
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
      <button class="cam-btn mono" @click="zoomIn">+</button>
      <button class="cam-btn mono" @click="zoomOut">−</button>
      <button class="cam-btn" :class="{ active: s3d.autoRotate }" @click="toggleRotate">⟳ دوران</button>
      <button
        class="cam-btn"
        :class="{ active: s3d.autoCameraFollow }"
        title="تتبع تلقائي للكاميرا حسب العملية الجارية"
        @click="toggleAutoCameraFollow"
      >
        🎥 تتبع آلي
      </button>
    </div>

    <!-- Bottom-Left Picture-in-Picture BIT CAM -->
    <div class="bit-cam-pip">
      <div class="pip-hdr">
        <span class="mono">BIT CAM</span>
        <span class="pip-dot" :class="{ off: !s3d.isRunning }">
          {{
            s3d.isRunning
              ? "● LIVE"
              : isCompleted
                ? "✓ DONE"
                : isNotStarted
                  ? "○ STANDBY"
                  : "❚❚ PAUSED"
          }}
        </span>
      </div>
      <div ref="bitCamContainer" class="pip-host"></div>
      <div v-if="isCasingOrCementing || isTripping" class="bitcam-overlay">
        {{
          isCasingOrCementing
            ? "خارج البئر — جاري التغليف والتسميت"
            : "جاري سحب/إنزال الدقاق"
        }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.rig3d-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 360px;
  overflow: hidden;
  background: #0b1120;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
}

.webgl-host {
  width: 100%;
  height: 100%;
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
  background: rgba(11, 17, 32, 0.82);
  backdrop-filter: blur(4px);
  border: 1px solid var(--border-subtle);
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
  color: var(--text-muted);
}

.hud-cell strong {
  font-size: 0.76rem;
  color: var(--text-primary);
}

.cam-dock {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  background: rgba(11, 17, 32, 0.82);
  backdrop-filter: blur(4px);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 6px;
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
</style>
