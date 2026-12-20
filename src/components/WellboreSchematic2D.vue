<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  AlertTriangle,
  Box,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
} from "lucide-vue-next";
import { useSim3dStore } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";
import {
  fmtDepth,
  fmtFlow,
  fmtMw,
  fmtPressure,
  fmtRop,
  fmtVolume,
  fmtWeight,
} from "../utils/units";
import {
  SCHEMATIC_VIEWBOX,
  buildDepthTicks,
  computeCasingVisuals,
  computeKickZoneVisual,
  depthMToSvgY,
  holeDiameterToHalfWidth,
} from "../utils/wellboreSchematic";

const { t, locale } = useI18n();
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
const { state: simState } = useSimulatorStore();

const VB = SCHEMATIC_VIEWBOX;
const depthTicks = computed(() => buildDepthTicks(VB.maxDepthM));

const formations = computed(() => simState.formations);
const casingVisuals = computed(() =>
  computeCasingVisuals(
    simState.casingProgram,
    st.value,
    s3d.cementShoeM,
    s3d.cementProgress
  )
);

const activeFormationId = computed(() => out.value?.formation.id ?? null);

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

const holeDepthM = computed(() => st.value?.tvd_m ?? 0);
const bitDepthM = computed(() => st.value?.bit_depth_m ?? 0);
const lastShoeM = computed(() => st.value?.last_casing_shoe_m ?? 0);

const tdY = computed(() => depthMToSvgY(holeDepthM.value));
const bitY = computed(() => depthMToSvgY(bitDepthM.value));
const shoeY = computed(() => depthMToSvgY(lastShoeM.value));
const openHoleHalfW = computed(() =>
  holeDiameterToHalfWidth(st.value?.hole_diameter_in ?? 17.5)
);

const showDrillString = computed(
  () => !isCasingOrCementing.value && bitDepthM.value > 2
);

const kickZone = computed(() => computeKickZoneVisual(st.value));

const isObmSection = computed(
  () => (st.value?.mud_weight_sg ?? 1.0) >= 1.45
);

const isPumping = computed(() => (st.value?.flow_in_lpm ?? 0) > 50);

const isCirculating = computed(
  () => isPumping.value && (!st.value?.bop_closed || Boolean(st.value?.choke_open))
);

const isGrinding = computed(
  () =>
    s3d.isRunning &&
    !isCasingOrCementing.value &&
    (st.value?.wob_tons ?? 0) > 0.2 &&
    (st.value?.rpm ?? 0) > 2
);

const mudFluidLabel = computed(() => {
  if (st.value?.pumping_kill_mud) return "KILL";
  return isObmSection.value ? "OBM" : "WBM";
});

const spmApprox = computed(() =>
  st.value ? Math.round(st.value.flow_in_lpm / 18.8) : 0
);

const mudPipeFlowYs = computed(() => {
  if (!showDrillString.value || !isPumping.value) return [];
  const topY = VB.plotTop + 14;
  const endY = Math.max(topY, bitY.value - 26);
  const ys: number[] = [];
  for (let y = topY; y < endY; y += 54) {
    ys.push(y);
  }
  return ys;
});

const annulusFlowYs = computed(() => {
  if (!isCirculating.value || holeDepthM.value < 15) return [];
  const topY = VB.plotTop + 20;
  const endY = Math.max(topY, (showDrillString.value ? bitY.value : tdY.value) - 22);
  const ys: number[] = [];
  for (let y = endY; y > topY; y -= 62) {
    ys.push(y);
  }
  return ys;
});

const toolJointYs = computed(() => {
  if (!showDrillString.value) return [];
  const topY = VB.plotTop;
  const endY = Math.max(topY, bitY.value - 24);
  const ys: number[] = [];
  for (let y = topY + 26; y < endY; y += 34) {
    ys.push(y);
  }
  return ys;
});

const formationLabel = (f: { name_ar: string; name_en: string }) =>
  locale.value === "ar" ? f.name_ar : f.name_en;

const activeFormationName = computed(() => {
  if (!out.value) return "—";
  return formationLabel(out.value.formation);
});

const statusText = computed(() => {
  if (s3d.isRunning) return t("rig3d.live");
  if (isCompleted.value) return t("rig3d.done");
  if (isNotStarted.value) return t("rig3d.standby");
  return t("rig3d.paused");
});

const activeHazards = computed(() => {
  const cur = st.value;
  if (!cur) return [];
  const list: { key: string; label: string; kind: "danger" | "warn" }[] = [];
  if (isBlowout.value) {
    list.push({ key: "blowout", label: t("schematic2d.blowoutTag"), kind: "danger" });
  } else if (cur.kick_active) {
    list.push({ key: "kick", label: t("schematic2d.kickZoneTag"), kind: "danger" });
  }
  if (cur.salt_creep_active) {
    list.push({ key: "salt", label: t("schematic2d.saltCreepTag"), kind: "warn" });
  }
  if (cur.lost_circulation_active) {
    list.push({ key: "loss", label: t("schematic2d.lossTag"), kind: "warn" });
  }
  if (cur.pack_off_active) {
    list.push({ key: "packoff", label: t("schematic2d.packOffTag"), kind: "warn" });
  }
  if (cur.pipe_washout_active) {
    list.push({ key: "washout", label: t("schematic2d.washoutTag"), kind: "warn" });
  }
  return list;
});

const saltBandBounds = computed(() => {
  const salt = formations.value.find((f) => f.id === "trias_salifere");
  const topM = salt?.top_m ?? 2400;
  const botM = salt?.bottom_m ?? 3150;
  return {
    yTop: depthMToSvgY(topM),
    yMid: depthMToSvgY((topM + botM) / 2),
    yBot: depthMToSvgY(botM),
  };
});

const activeCasingLabelPositions = computed(() => {
  // Left-side shoe labels positioned cleanly with minimal vertical separation
  const items = casingVisuals.value
    .filter((c) => c.installed || c.activelyCementing)
    .map((c) => ({
      stage: c.stage,
      label: c.stageData.casing_label,
      depthM: c.stageData.bottom_m,
      anchorY: c.yBottom,
      labelY: c.yBottom,
      isLiner: c.isLiner,
      activelyCementing: c.activelyCementing,
      casingHalfW: c.casingHalfW,
    }))
    .sort((a, b) => a.anchorY - b.anchorY);

  const minGap = 24;
  for (let i = 1; i < items.length; i++) {
    if (items[i].labelY - items[i - 1].labelY < minGap) {
      items[i].labelY = items[i - 1].labelY + minGap;
    }
  }
  return items;
});

const formatDepthShort = (meters: number) => fmtDepth(meters, s3d.unitSystem, 0);

const bitHealthColor = computed(() => {
  const h = st.value?.bit_health_pct ?? 100;
  if (h >= 60) return "var(--status-safe)";
  if (h >= 30) return "var(--accent-primary)";
  return "var(--status-danger)";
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
  <section class="sch2d-shell" :class="{ fullscreen: s3d.simFullscreen }">
    <!-- Compact Native Header Bar -->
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

    <!-- Main Responsive Body: Vector SVG Canvas + Side Readout/Legend -->
    <div class="sch2d-body">
      <div class="sch2d-canvas-wrap">
        <span class="sch2d-scale-badge">{{ t("schematic2d.notToScale") }}</span>
        <svg
          :viewBox="`0 0 ${VB.width} ${VB.height}`"
          class="sch2d-svg"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          :aria-label="t('schematic2d.title')"
        >
          <defs>
            <!-- Cement diagonal hatch -->
            <pattern id="wd-cement-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" class="pat-cement-bg" />
              <line x1="0" y1="0" x2="0" y2="6" class="pat-cement-line" stroke-width="1.6" />
            </pattern>
            <!-- Active cementing slurry -->
            <pattern id="wd-slurry-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <rect width="6" height="6" fill="var(--status-info)" fill-opacity="0.28" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--status-info)" stroke-width="1.5" stroke-opacity="0.85" />
            </pattern>
            <!-- Salt hatch -->
            <pattern id="wd-salt-hatch" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M0 12 L12 0 M-3 3 L3 -3 M9 15 L15 9" stroke="currentColor" stroke-opacity="0.14" stroke-width="1" />
            </pattern>
            <!-- Pack-off blockage pattern -->
            <pattern id="wd-packoff-hatch" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M0 5 L5 0" stroke="var(--accent-orange)" stroke-width="1.4" />
            </pattern>
          </defs>

          <!-- Plot Background -->
          <rect
            :x="VB.axisX"
            :y="VB.plotTop"
            :width="VB.plotRight - VB.axisX"
            :height="VB.plotBottom - VB.plotTop"
            class="svg-plot-bg"
          />

          <!-- 1. Hassi Messaoud Stratigraphic Formation Layers -->
          <g v-for="f in formations" :key="f.id">
            <rect
              :x="VB.axisX"
              :y="depthMToSvgY(f.top_m)"
              :width="VB.plotRight - VB.axisX"
              :height="Math.max(1, depthMToSvgY(f.bottom_m) - depthMToSvgY(f.top_m))"
              :fill="f.color_hex"
              :fill-opacity="activeFormationId === f.id ? 0.24 : 0.13"
              class="svg-strata-band"
            />
            <!-- Salt cross-hatch texture on Trias Salifère -->
            <rect
              v-if="f.id === 'trias_salifere'"
              :x="VB.axisX"
              :y="depthMToSvgY(f.top_m)"
              :width="VB.plotRight - VB.axisX"
              :height="Math.max(1, depthMToSvgY(f.bottom_m) - depthMToSvgY(f.top_m))"
              fill="url(#wd-salt-hatch)"
              class="svg-salt-texture"
            />
            <!-- Formation boundary line -->
            <line
              :x1="VB.axisX"
              :y1="depthMToSvgY(f.top_m)"
              :x2="VB.plotRight"
              :y2="depthMToSvgY(f.top_m)"
              stroke="var(--border-strong)"
              stroke-width="0.9"
              stroke-dasharray="4 3"
            />
            <!-- Active formation indicator bar on right edge -->
            <rect
              v-if="activeFormationId === f.id"
              :x="VB.plotRight - 4"
              :y="depthMToSvgY(f.top_m)"
              width="4"
              :height="Math.max(2, depthMToSvgY(f.bottom_m) - depthMToSvgY(f.top_m))"
              fill="var(--accent-primary)"
            />
            <!-- Formation Label (Right Column) -->
            <g class="svg-strata-label">
              <title>{{ formationLabel(f) }} ({{ formatDepthShort(f.top_m) }} – {{ formatDepthShort(f.bottom_m) }})</title>
              <text
                :x="484"
                :y="(depthMToSvgY(f.top_m) + depthMToSvgY(f.bottom_m)) / 2 + (depthMToSvgY(f.bottom_m) - depthMToSvgY(f.top_m) > 40 ? -4 : 3)"
                :class="['svg-form-name', { active: activeFormationId === f.id }]"
              >
                {{ formationLabel(f) }}
              </text>
              <text
                v-if="depthMToSvgY(f.bottom_m) - depthMToSvgY(f.top_m) > 40"
                :x="484"
                :y="(depthMToSvgY(f.top_m) + depthMToSvgY(f.bottom_m)) / 2 + 10"
                class="svg-form-range"
              >
                {{ formatDepthShort(f.top_m) }} – {{ formatDepthShort(f.bottom_m) }}
              </text>
            </g>
          </g>

          <!-- 2. Depth Ruler Axis (Left Side) -->
          <line
            :x1="VB.axisX"
            :y1="VB.plotTop"
            :x2="VB.axisX"
            :y2="VB.plotBottom"
            stroke="var(--border-strong)"
            stroke-width="1.4"
          />
          <g v-for="tk in depthTicks" :key="tk.depthM">
            <line
              :x1="tk.major ? VB.axisX - 7 : VB.axisX - 3.5"
              :y1="tk.y"
              :x2="VB.axisX"
              :y2="tk.y"
              stroke="var(--text-muted)"
              :stroke-width="tk.major ? 1.3 : 0.8"
            />
            <line
              v-if="tk.major && tk.depthM > 0 && tk.depthM < VB.maxDepthM"
              :x1="VB.axisX"
              :y1="tk.y"
              :x2="VB.plotRight"
              :y2="tk.y"
              stroke="var(--border-subtle)"
              stroke-width="0.6"
              stroke-opacity="0.55"
            />
            <text
              v-if="tk.major"
              :x="VB.axisX - 10"
              :y="tk.y + 3.5"
              text-anchor="end"
              class="svg-axis-lbl"
            >
              {{ formatDepthShort(tk.depthM) }}
            </text>
          </g>

          <!-- 3. Ground Datum Line & Surface Rig / Mud Circuit / BOP Stack -->
          <line
            :x1="VB.axisX"
            :y1="VB.plotTop"
            :x2="VB.plotRight"
            :y2="VB.plotTop"
            stroke="var(--text-secondary)"
            stroke-width="2"
          />
          <text :x="VB.axisX + 6" :y="VB.plotTop - 7" class="svg-datum-lbl">
            {{ t("schematic2d.surfaceDatum") }} · {{ formatDepthShort(0) }}
          </text>

          <!-- Surface Mud Pump & Standpipe Circuit (Left of Wellhead) -->
          <g class="svg-surface-mud" :transform="`translate(${VB.wellCx}, ${VB.plotTop})`">
            <!-- Mud Pit / Active Tank -->
            <rect x="-152" y="-34" width="44" height="22" rx="2" class="svg-equip-box" />
            <rect
              x="-150"
              y="-24"
              width="40"
              height="10"
              rx="1"
              class="svg-mud-fill"
              :class="{ obm: isObmSection, kill: st?.pumping_kill_mud }"
            />
            <text x="-130" y="-26" text-anchor="middle" class="svg-micro-lbl">
              {{ mudFluidLabel }} · {{ fmtMw(st?.mud_weight_sg ?? 1.03, s3d.unitSystem) }}
            </text>
            <!-- Triplex Mud Pump -->
            <rect x="-98" y="-34" width="38" height="22" rx="2" class="svg-equip-box" />
            <line x1="-108" y1="-22" x2="-98" y2="-22" stroke="var(--text-secondary)" stroke-width="2" />
            <circle cx="-86" cy="-23" r="4.5" :fill="isPumping ? 'var(--status-info)' : 'var(--text-muted)'" fill-opacity="0.85" />
            <circle cx="-73" cy="-23" r="4.5" :fill="isPumping ? 'var(--status-info)' : 'var(--text-muted)'" fill-opacity="0.85" />
            <text x="-79" y="-38" text-anchor="middle" class="svg-micro-lbl">
              {{ spmApprox }} SPM
            </text>
            <!-- Standpipe & Rotary Kelly Hose to Top Drive -->
            <polyline
              points="-60,-23 -48,-23 -48,-74 -12,-74"
              fill="none"
              :stroke="isPumping ? 'var(--status-info)' : 'var(--text-muted)'"
              stroke-width="2"
              :stroke-dasharray="isPumping ? '5 3' : 'none'"
              :class="{ 'svg-flow-anim': isPumping && s3d.isRunning }"
            />
            <!-- Return Flowline from Bell Nipple to Mud Pit -->
            <polyline
              points="-18,-44 -130,-44 -130,-34"
              fill="none"
              :stroke="isCirculating ? 'var(--accent-primary)' : 'var(--border-strong)'"
              stroke-width="1.6"
              :stroke-dasharray="isCirculating ? '4 3' : 'none'"
              :class="{ 'svg-flow-rev': isCirculating && s3d.isRunning }"
            />
          </g>

          <!-- High-Precision Lattice Derrick, Top Drive & API Flanged BOP Stack -->
          <g class="svg-derrick" :transform="`translate(${VB.wellCx}, ${VB.plotTop})`">
            <!-- Lattice Mast & Cross-Bracing -->
            <polygon
              points="-24,-50 -10,-90 10,-90 24,-50"
              fill="none"
              stroke="var(--text-secondary)"
              stroke-width="1.4"
            />
            <!-- Crown Block -->
            <rect x="-12" y="-94" width="24" height="5" rx="1" class="svg-equip-box" />
            <!-- Mast X-Bracing -->
            <line x1="-21" y1="-58" x2="21" y2="-58" stroke="var(--text-muted)" stroke-width="0.9" />
            <line x1="-17" y1="-70" x2="17" y2="-70" stroke="var(--text-muted)" stroke-width="0.9" />
            <line x1="-13" y1="-81" x2="13" y2="-81" stroke="var(--text-muted)" stroke-width="0.9" />
            <line x1="-21" y1="-58" x2="17" y2="-70" stroke="var(--text-muted)" stroke-width="0.7" stroke-opacity="0.7" />
            <line x1="21" y1="-58" x2="-17" y2="-70" stroke="var(--text-muted)" stroke-width="0.7" stroke-opacity="0.7" />
            <line x1="-17" y1="-70" x2="13" y2="-81" stroke="var(--text-muted)" stroke-width="0.7" stroke-opacity="0.7" />
            <line x1="17" y1="-70" x2="-13" y2="-81" stroke="var(--text-muted)" stroke-width="0.7" stroke-opacity="0.7" />

            <!-- Traveling Block & Top Drive (TDS) -->
            <line x1="-3" y1="-89" x2="-3" y2="-79" stroke="var(--text-muted)" stroke-width="1" />
            <line x1="3" y1="-89" x2="3" y2="-79" stroke="var(--text-muted)" stroke-width="1" />
            <rect x="-8" y="-79" width="16" height="9" rx="1.5" class="svg-tds-body" />
            <rect x="-5" y="-70" width="10" height="7" rx="1" fill="var(--accent-primary)" />

            <!-- Annular Preventer Dome -->
            <polygon
              points="-13,-50 -16,-41 16,-41 13,-50"
              class="svg-bop-body"
              :class="{ closed: st?.bop_closed, alarm: st?.kick_active || isBlowout }"
            />
            <!-- Flanged BOP Stack Body (Pipe Rams + Blind/Shear Rams) -->
            <rect
              x="-17"
              y="-41"
              width="34"
              height="34"
              rx="1.5"
              class="svg-bop-body"
              :class="{ closed: st?.bop_closed, alarm: st?.kick_active || isBlowout }"
            />
            <!-- Bolted Flange Plates -->
            <line x1="-20" y1="-41" x2="20" y2="-41" stroke="var(--text-primary)" stroke-width="1.6" />
            <line x1="-20" y1="-24" x2="20" y2="-24" stroke="var(--text-primary)" stroke-width="1.4" />
            <line x1="-21" y1="-7" x2="21" y2="-7" stroke="var(--text-primary)" stroke-width="1.8" />
            <!-- Wellhead Spool at Ground Datum -->
            <rect x="-14" y="-7" width="28" height="7" class="svg-equip-box" />

            <!-- Hydraulic Ram Actuators (Left & Right) -->
            <rect x="-27" y="-36" width="10" height="7" rx="1" class="svg-equip-box" />
            <rect x="17" y="-36" width="10" height="7" rx="1" class="svg-equip-box" />
            <rect x="-27" y="-20" width="10" height="7" rx="1" class="svg-equip-box" />
            <rect x="17" y="-20" width="10" height="7" rx="1" class="svg-equip-box" />

            <!-- Animated Pipe & Blind Ram Blocks (Slide inward when BOP Closed) -->
            <rect
              :x="st?.bop_closed ? -14 : -16.5"
              y="-35.5"
              :width="st?.bop_closed ? 13 : 5"
              height="6"
              :fill="st?.bop_closed ? 'var(--status-danger)' : 'var(--text-muted)'"
            />
            <rect
              :x="st?.bop_closed ? 1 : 11.5"
              y="-35.5"
              :width="st?.bop_closed ? 13 : 5"
              height="6"
              :fill="st?.bop_closed ? 'var(--status-danger)' : 'var(--text-muted)'"
            />
            <rect
              :x="st?.bop_closed ? -14 : -16.5"
              y="-19.5"
              :width="st?.bop_closed ? 13 : 5"
              height="6"
              :fill="st?.bop_closed ? 'var(--status-danger)' : 'var(--text-muted)'"
            />
            <rect
              :x="st?.bop_closed ? 1 : 11.5"
              y="-19.5"
              :width="st?.bop_closed ? 13 : 5"
              height="6"
              :fill="st?.bop_closed ? 'var(--status-danger)' : 'var(--text-muted)'"
            />

            <!-- Choke & Kill Manifold Outlets (Right of BOP) -->
            <line x1="17" y1="-11" x2="48" y2="-11" :stroke="st?.choke_open ? 'var(--accent-primary)' : 'var(--border-strong)'" stroke-width="2" />
            <rect x="44" y="-15" width="8" height="8" rx="1" class="svg-equip-box" />
            <circle cx="48" cy="-11" r="2.3" :fill="st?.choke_open ? 'var(--accent-primary)' : 'var(--text-muted)'" />
            <text v-if="st?.choke_open" x="56" y="-8" class="svg-chip-lbl warn">{{ t("schematic2d.chokeOpen") }}</text>

            <!-- Kill Mud Line -->
            <g v-if="st?.pumping_kill_mud">
              <line x1="-54" y1="-11" x2="-17" y2="-11" stroke="var(--status-info)" stroke-width="2.2" />
              <polygon points="-25,-15 -17,-11 -25,-7" fill="var(--status-info)" />
              <text x="-58" y="-8" text-anchor="end" class="svg-chip-lbl info">{{ t("schematic2d.killMudFlow") }}</text>
            </g>
          </g>

          <!-- BOP Status Tag -->
          <text
            :x="VB.wellCx + 32"
            :y="VB.plotTop - 44"
            class="svg-bop-badge"
            :class="{ closed: st?.bop_closed, alarm: st?.kick_active || isBlowout }"
          >
            {{ st?.bop_closed ? t("schematic2d.bopClosed") : t("schematic2d.bopOpen") }}
          </text>

          <!-- 4. Active Open-Hole Column, Mud Fill & Annular Circulation -->
          <g v-if="holeDepthM > 0">
            <rect
              :x="VB.wellCx - openHoleHalfW"
              :y="VB.plotTop"
              :width="openHoleHalfW * 2"
              :height="Math.max(4, tdY - VB.plotTop)"
              class="svg-mud-fill"
              :class="{
                obm: isObmSection,
                kill: st?.pumping_kill_mud,
              }"
            />
            <!-- Upward Annular Return Flow Arrows & Drilled Cuttings -->
            <g v-if="isCirculating">
              <g v-for="(ay, idx) in annulusFlowYs" :key="'ann-' + ay">
                <polyline
                  :points="`${VB.wellCx - openHoleHalfW * 0.62 - 2.5},${ay + 3} ${VB.wellCx - openHoleHalfW * 0.62},${ay - 2} ${VB.wellCx - openHoleHalfW * 0.62 + 2.5},${ay + 3}`"
                  fill="none"
                  class="svg-ann-arrow"
                />
                <polyline
                  :points="`${VB.wellCx + openHoleHalfW * 0.62 - 2.5},${ay + 3} ${VB.wellCx + openHoleHalfW * 0.62},${ay - 2} ${VB.wellCx + openHoleHalfW * 0.62 + 2.5},${ay + 3}`"
                  fill="none"
                  class="svg-ann-arrow"
                />
                <circle
                  v-if="isGrinding || (st?.wob_tons ?? 0) > 0.5"
                  :cx="VB.wellCx + (idx % 2 === 0 ? -1 : 1) * openHoleHalfW * 0.45"
                  :cy="ay + 12"
                  r="1.6"
                  class="svg-cutting-dot"
                />
              </g>
            </g>
            <!-- Open hole walls below last casing shoe -->
            <line
              v-if="holeDepthM > lastShoeM"
              :x1="VB.wellCx - openHoleHalfW"
              :y1="shoeY"
              :x2="VB.wellCx - openHoleHalfW"
              :y2="tdY"
              stroke="var(--text-secondary)"
              stroke-width="1.4"
              stroke-dasharray="3 2"
            />
            <line
              v-if="holeDepthM > lastShoeM"
              :x1="VB.wellCx + openHoleHalfW"
              :y1="shoeY"
              :x2="VB.wellCx + openHoleHalfW"
              :y2="tdY"
              stroke="var(--text-secondary)"
              stroke-width="1.4"
              stroke-dasharray="3 2"
            />
            <!-- Hole bottom cap -->
            <line
              :x1="VB.wellCx - openHoleHalfW"
              :y1="tdY"
              :x2="VB.wellCx + openHoleHalfW"
              :y2="tdY"
              stroke="var(--text-primary)"
              stroke-width="1.8"
            />
          </g>

          <!-- 5. Casing Strings, Cement Sheaths & API Casing Shoes -->
          <g v-for="cs in casingVisuals" :key="cs.stage">
            <template v-if="cs.installed || cs.activelyCementing">
              <!-- Cured Cement Sheath (Left & Right Annulus) -->
              <rect
                v-if="cs.installed"
                :x="VB.wellCx - cs.casingHalfW - cs.cementThickness"
                :y="cs.yTop"
                :width="cs.cementThickness"
                :height="Math.max(2, cs.yBottom - cs.yTop)"
                fill="url(#wd-cement-hatch)"
                class="svg-cement-border"
              />
              <rect
                v-if="cs.installed"
                :x="VB.wellCx + cs.casingHalfW"
                :y="cs.yTop"
                :width="cs.cementThickness"
                :height="Math.max(2, cs.yBottom - cs.yTop)"
                fill="url(#wd-cement-hatch)"
                class="svg-cement-border"
              />

              <!-- Live Active Cementing Slurry Animation -->
              <template v-if="cs.activelyCementing">
                <rect
                  v-if="cs.cementInsideHeight > 1"
                  :x="VB.wellCx - cs.casingHalfW + 2"
                  :y="cs.cementInsideY"
                  :width="Math.max(2, (cs.casingHalfW - 2) * 2)"
                  :height="cs.cementInsideHeight"
                  fill="url(#wd-slurry-hatch)"
                />
                <template v-else>
                  <rect
                    :x="VB.wellCx - cs.casingHalfW - cs.cementThickness"
                    :y="cs.cementTopY"
                    :width="cs.cementThickness"
                    :height="Math.max(1, cs.cementBottomY - cs.cementTopY)"
                    fill="url(#wd-slurry-hatch)"
                  />
                  <rect
                    :x="VB.wellCx + cs.casingHalfW"
                    :y="cs.cementTopY"
                    :width="cs.cementThickness"
                    :height="Math.max(1, cs.cementBottomY - cs.cementTopY)"
                    fill="url(#wd-slurry-hatch)"
                  />
                </template>
              </template>

              <!-- Casing Pipe Wall (Left & Right) -->
              <line
                :x1="VB.wellCx - cs.casingHalfW"
                :y1="cs.yTop"
                :x2="VB.wellCx - cs.casingHalfW"
                :y2="cs.yBottom"
                :class="['svg-casing-wall', { liner: cs.isLiner }]"
              />
              <line
                :x1="VB.wellCx + cs.casingHalfW"
                :y1="cs.yTop"
                :x2="VB.wellCx + cs.casingHalfW"
                :y2="cs.yBottom"
                :class="['svg-casing-wall', { liner: cs.isLiner }]"
              />

              <!-- Liner Hanger symbol for 7" Liner -->
              <g v-if="cs.isLiner">
                <rect
                  :x="VB.wellCx - cs.casingHalfW - 5"
                  :y="cs.yTop - 2"
                  width="5"
                  height="9"
                  fill="var(--accent-primary)"
                />
                <rect
                  :x="VB.wellCx + cs.casingHalfW"
                  :y="cs.yTop - 2"
                  width="5"
                  height="9"
                  fill="var(--accent-primary)"
                />
              </g>

              <!-- API Casing Shoe Triangles -->
              <polygon
                :points="`${VB.wellCx - cs.casingHalfW},${cs.yBottom - 6} ${VB.wellCx - cs.casingHalfW - 7},${cs.yBottom} ${VB.wellCx - cs.casingHalfW},${cs.yBottom}`"
                class="svg-shoe-tri"
              />
              <polygon
                :points="`${VB.wellCx + cs.casingHalfW},${cs.yBottom - 6} ${VB.wellCx + cs.casingHalfW + 7},${cs.yBottom} ${VB.wellCx + cs.casingHalfW},${cs.yBottom}`"
                class="svg-shoe-tri"
              />
            </template>
          </g>

          <!-- 6. Active Hazard Overlays (Gas Kick, Salt Creep, Loss, Pack-Off) -->
          <!-- Salt Creep Compression Arrows -->
          <g v-if="st?.salt_creep_active" class="svg-hazard-salt">
            <template v-for="y in [saltBandBounds.yTop + 18, saltBandBounds.yMid, saltBandBounds.yBot - 18]" :key="y">
              <line :x1="VB.wellCx - 64" :y1="y" :x2="VB.wellCx - 30" :y2="y" stroke="var(--accent-orange)" stroke-width="2" />
              <polygon :points="`${VB.wellCx - 36},${y - 4} ${VB.wellCx - 26},${y} ${VB.wellCx - 36},${y + 4}`" fill="var(--accent-orange)" />
              <line :x1="VB.wellCx + 64" :y1="y" :x2="VB.wellCx + 30" :y2="y" stroke="var(--accent-orange)" stroke-width="2" />
              <polygon :points="`${VB.wellCx + 36},${y - 4} ${VB.wellCx + 26},${y} ${VB.wellCx + 36},${y + 4}`" fill="var(--accent-orange)" />
            </template>
            <text :x="VB.wellCx - 70" :y="saltBandBounds.yMid + 3" text-anchor="end" class="svg-chip-lbl warn">
              {{ t("schematic2d.saltCreepTag") }}
            </text>
          </g>

          <!-- Lost Circulation Fracture Arrows -->
          <g v-if="st?.lost_circulation_active">
            <line :x1="VB.wellCx - openHoleHalfW" :y1="tdY - 12" :x2="VB.wellCx - openHoleHalfW - 26" :y2="tdY - 12" stroke="var(--accent-primary)" stroke-width="2" />
            <polygon :points="`${VB.wellCx - openHoleHalfW - 20},${tdY - 16} ${VB.wellCx - openHoleHalfW - 30},${tdY - 12} ${VB.wellCx - openHoleHalfW - 20},${tdY - 8}`" fill="var(--accent-primary)" />
            <line :x1="VB.wellCx + openHoleHalfW" :y1="tdY - 12" :x2="VB.wellCx + openHoleHalfW + 26" :y2="tdY - 12" stroke="var(--accent-primary)" stroke-width="2" />
            <polygon :points="`${VB.wellCx + openHoleHalfW + 20},${tdY - 16} ${VB.wellCx + openHoleHalfW + 30},${tdY - 12} ${VB.wellCx + openHoleHalfW + 20},${tdY - 8}`" fill="var(--accent-primary)" />
            <text :x="VB.wellCx - openHoleHalfW - 34" :y="tdY - 9" text-anchor="end" class="svg-chip-lbl warn">
              {{ t("schematic2d.lossTag") }}
            </text>
          </g>

          <!-- Gas Kick / Blowout Zone & Annular Bubbles -->
          <g v-if="kickZone.active">
            <rect
              :x="VB.wellCx - openHoleHalfW"
              :y="kickZone.yTop"
              :width="openHoleHalfW * 2"
              :height="Math.max(10, kickZone.yBottom - kickZone.yTop)"
              fill="var(--status-danger)"
              fill-opacity="0.26"
              stroke="var(--status-danger)"
              stroke-width="1"
              stroke-dasharray="4 3"
            />
            <circle
              v-for="(b, idx) in kickZone.bubbles"
              :key="idx"
              :cx="b.cx"
              :cy="b.cy"
              :r="b.r"
              fill="var(--status-danger)"
              fill-opacity="0.88"
            />
          </g>

          <!-- Annular Pack-Off Blockage -->
          <g v-if="st?.pack_off_active && holeDepthM > 20">
            <rect
              :x="VB.wellCx - openHoleHalfW"
              :y="Math.max(VB.plotTop, bitY - 26)"
              :width="Math.max(4, openHoleHalfW - 6)"
              height="18"
              fill="url(#wd-packoff-hatch)"
            />
            <rect
              :x="VB.wellCx + 6"
              :y="Math.max(VB.plotTop, bitY - 26)"
              :width="Math.max(4, openHoleHalfW - 6)"
              height="18"
              fill="url(#wd-packoff-hatch)"
            />
          </g>

          <!-- 7. Double-Walled Drillstring, Internal Mud Bore, BHA & Tricone/PDC Bit -->
          <g v-if="showDrillString">
            <!-- Outer Drillpipe Steel Walls -->
            <rect
              :x="VB.wellCx - 3.2"
              :y="VB.plotTop - 63"
              width="6.4"
              :height="Math.max(4, bitY - 18 - (VB.plotTop - 63))"
              class="svg-drillstring-body"
            />
            <!-- Internal Mud Bore Channel -->
            <rect
              :x="VB.wellCx - 1.3"
              :y="VB.plotTop - 63"
              width="2.6"
              :height="Math.max(4, bitY - 18 - (VB.plotTop - 63))"
              :class="['svg-pipe-mud', { pumping: isPumping, obm: isObmSection, kill: st?.pumping_kill_mud }]"
            />
            <!-- Downward Mud Flow Chevrons inside Pipe -->
            <g v-if="isPumping">
              <polyline
                v-for="py in mudPipeFlowYs"
                :key="'pf-' + py"
                :points="`${VB.wellCx - 2},${py - 2} ${VB.wellCx},${py + 2.5} ${VB.wellCx + 2},${py - 2}`"
                fill="none"
                stroke="#ffffff"
                stroke-opacity="0.85"
                stroke-width="1.1"
              />
            </g>
            <!-- Tool joints (Box/Pin shoulders) -->
            <rect
              v-for="y in toolJointYs"
              :key="y"
              :x="VB.wellCx - 4.4"
              :y="y - 2"
              width="8.8"
              height="4"
              rx="0.8"
              class="svg-tooljoint"
            />
            <!-- Heavy BHA / Drill Collars & Stabilizer near bottom -->
            <rect
              :x="VB.wellCx - 4.6"
              :y="Math.max(VB.plotTop, bitY - 22)"
              width="9.2"
              :height="Math.min(17, Math.max(4, bitY - VB.plotTop))"
              rx="1"
              class="svg-bha"
            />
            <rect
              v-if="bitY - VB.plotTop > 18"
              :x="VB.wellCx - 6.5"
              :y="bitY - 15"
              width="13"
              height="4"
              rx="0.8"
              class="svg-stabilizer"
            />
            <!-- Pipe Washout marker -->
            <g v-if="st?.pipe_washout_active">
              <circle
                :cx="VB.wellCx"
                :cy="Math.max(VB.plotTop + 30, bitY * 0.55 + VB.plotTop * 0.45)"
                r="6"
                fill="none"
                stroke="var(--status-danger)"
                stroke-width="1.8"
                stroke-dasharray="2 2"
              />
            </g>
            <!-- Bit Hydraulic Mud Jets -->
            <g v-if="isPumping">
              <polygon
                :points="`${VB.wellCx - 4},${bitY + 2} ${VB.wellCx - 11},${bitY + 12} ${VB.wellCx - 2},${bitY + 12}`"
                fill="var(--status-info)"
                fill-opacity="0.45"
              />
              <polygon
                :points="`${VB.wellCx + 4},${bitY + 2} ${VB.wellCx + 11},${bitY + 12} ${VB.wellCx + 2},${bitY + 12}`"
                fill="var(--status-info)"
                fill-opacity="0.45"
              />
            </g>
            <!-- Detailed 3-Cone / PDC Drill BIT Profile -->
            <g :transform="`translate(${VB.wellCx}, ${bitY})`">
              <rect x="-5.5" y="-6" width="11" height="4" rx="0.8" fill="var(--text-secondary)" />
              <polygon
                points="-8,-2 8,-2 6,4 0,2.5 -6,4"
                :fill="bitHealthColor"
                stroke="var(--text-primary)"
                stroke-width="0.9"
              />
              <circle cx="-4" cy="1.8" r="1.4" fill="var(--bg-panel)" />
              <circle cx="0" cy="1.2" r="1.5" fill="var(--bg-panel)" />
              <circle cx="4" cy="1.8" r="1.4" fill="var(--bg-panel)" />
            </g>
          </g>

          <!-- 8. Left-Side Casing Shoe Callouts (Non-clipping inside [axisX+8, wellCx-50]) -->
          <g v-for="cl in activeCasingLabelPositions" :key="cl.stage">
            <polyline
              :points="`${VB.wellCx - cl.casingHalfW - 8},${cl.anchorY} ${VB.wellCx - 62},${cl.labelY} 248,${cl.labelY}`"
              fill="none"
              stroke="var(--accent-primary)"
              stroke-width="1"
              stroke-opacity="0.85"
            />
            <text x="244" :y="cl.labelY + 3" text-anchor="end" class="svg-casing-callout">
              {{ cl.label }} {{ cl.isLiner ? t("schematic2d.linerLabel") : "" }} @ {{ formatDepthShort(cl.depthM) }}
            </text>
            <text v-if="cl.activelyCementing" x="244" :y="cl.labelY + 13" text-anchor="end" class="svg-chip-lbl info">
              {{ t("schematic2d.cementingNow") }} {{ Math.round(s3d.cementProgress * 100) }}%
            </text>
          </g>

          <!-- 9. Right-Side Live BIT & TD Depth Callouts -->
          <g>
            <!-- BIT marker -->
            <line
              v-if="showDrillString"
              :x1="VB.wellCx + 10"
              :y1="bitY"
              :x2="372"
              :y2="bitY"
              stroke="var(--status-info)"
              stroke-width="1.3"
            />
            <g v-if="showDrillString" :transform="`translate(374, ${bitY - 9})`">
              <rect x="0" y="0" width="96" height="18" rx="3" class="svg-bit-tag" />
              <text x="6" y="12.5" class="svg-bit-tag-txt">
                {{ t("schematic2d.bitTag") }} · {{ formatDepthShort(bitDepthM) }}
              </text>
            </g>

            <!-- TD marker when BIT is tripped above hole bottom -->
            <g v-if="holeDepthM - bitDepthM > 20 || !showDrillString">
              <line
                :x1="VB.wellCx + openHoleHalfW + 2"
                :y1="tdY"
                :x2="372"
                :y2="tdY"
                stroke="var(--text-secondary)"
                stroke-width="1"
                stroke-dasharray="3 2"
              />
              <g :transform="`translate(374, ${tdY - 8})`">
                <rect x="0" y="0" width="96" height="16" rx="3" class="svg-td-tag" />
                <text x="6" y="11.5" class="svg-td-tag-txt">
                  {{ t("schematic2d.tdTag") }} · {{ formatDepthShort(holeDepthM) }}
                </text>
              </g>
            </g>
          </g>

          <!-- Out-of-hole / Tripping subtle banner inside SVG -->
          <g v-if="isCasingOrCementing || isTripping">
            <rect
              :x="VB.axisX + 12"
              :y="VB.plotBottom - 30"
              width="250"
              height="22"
              rx="3"
              class="svg-op-banner"
            />
            <text :x="VB.axisX + 20" :y="VB.plotBottom - 15.5" class="svg-op-banner-txt">
              {{ isCasingOrCementing ? t("schematic2d.outOfHole") : t("schematic2d.trippingMode") }}
            </text>
          </g>
        </svg>
      </div>

      <!-- Compact Responsive Telemetry & Legend Rail -->
      <aside class="sch2d-rail">
        <!-- Active Hazards -->
        <div v-if="activeHazards.length" class="sch2d-hazards">
          <div
            v-for="h in activeHazards"
            :key="h.key"
            class="hazard-chip"
            :class="h.kind"
          >
            <AlertTriangle :size="13" />
            <span>{{ h.label }}</span>
          </div>
        </div>

        <!-- Live Readouts -->
        <div v-if="st && out" class="rail-card">
          <div class="rail-hdr">{{ t("schematic2d.telemetryTitle") }}</div>
          <div class="metric-grid">
            <div class="m-row">
              <span>{{ t("schematic2d.bitDepth") }}</span>
              <strong class="mono accent">{{ fmtDepth(st.bit_depth_m, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.holeDepth") }}</span>
              <strong class="mono">{{ fmtDepth(st.tvd_m, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row full">
              <span>{{ t("schematic2d.formation") }}</span>
              <strong>{{ activeFormationName }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.mwEcd") }}</span>
              <strong class="mono">{{ fmtMw(st.mud_weight_sg, s3d.unitSystem) }} / {{ fmtMw(s3d.isRunning ? out.hydraulics.ecd_sg : st.mud_weight_sg, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.bhpPp") }}</span>
              <strong class="mono" :class="{ danger: st.bhp_bar < out.well_control.pore_pressure_bar }">
                {{ fmtPressure(st.bhp_bar, s3d.unitSystem) }} / {{ fmtPressure(out.well_control.pore_pressure_bar, s3d.unitSystem) }}
              </strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.spp") }}</span>
              <strong class="mono">{{ fmtPressure(s3d.isRunning ? out.hydraulics.standpipe_pressure_bar : 0, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.rop") }}</span>
              <strong class="mono">{{ fmtRop(s3d.isRunning ? out.drilling.rop_m_hr : 0, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.flowInOut") }}</span>
              <strong class="mono">{{ fmtFlow(st.flow_in_lpm, s3d.unitSystem) }} / {{ fmtFlow(st.flow_out_lpm, s3d.unitSystem) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.wobRpm") }}</span>
              <strong class="mono">{{ fmtWeight(st.wob_tons, s3d.unitSystem) }} · {{ st.rpm.toFixed(0) }}</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.bitHealth") }}</span>
              <strong class="mono" :style="{ color: bitHealthColor }">{{ st.bit_health_pct.toFixed(0) }}%</strong>
            </div>
            <div class="m-row">
              <span>{{ t("schematic2d.casingShoe") }}</span>
              <strong class="mono">{{ formatDepthShort(st.last_casing_shoe_m) }}</strong>
            </div>
            <div class="m-row full">
              <span>{{ t("schematic2d.lotMaasp") }}</span>
              <strong class="mono">{{ fmtMw(st.lot_emw_sg, s3d.unitSystem) }} · {{ fmtPressure(st.maasp_bar, s3d.unitSystem) }}</strong>
            </div>
            <template v-if="st.kick_active || s3d.primaryModule === 'well_control' || isBlowout">
              <div class="m-row">
                <span>{{ t("schematic2d.sidppSicp") }}</span>
                <strong class="mono danger">{{ fmtPressure(st.sidpp_bar, s3d.unitSystem) }} / {{ fmtPressure(st.sicp_bar, s3d.unitSystem) }}</strong>
              </div>
              <div class="m-row">
                <span>{{ t("schematic2d.pitGain") }}</span>
                <strong class="mono" :class="{ danger: st.pit_gain_m3 > 0.05 }">{{ fmtVolume(st.pit_gain_m3, s3d.unitSystem) }}</strong>
              </div>
              <div class="m-row">
                <span>{{ t("schematic2d.influxVol") }}</span>
                <strong class="mono" :class="{ danger: st.influx_volume_m3 > 0.01 }">{{ fmtVolume(st.influx_volume_m3, s3d.unitSystem) }}</strong>
              </div>
              <div class="m-row">
                <span>{{ t("schematic2d.gasTop") }}</span>
                <strong class="mono">{{ formatDepthShort(st.gas_top_depth_m) }}</strong>
              </div>
            </template>
          </div>
        </div>

        <!-- Legend -->
        <div class="rail-card">
          <div class="rail-hdr">{{ t("schematic2d.legendTitle") }}</div>
          <ul class="legend-list">
            <li><span class="sw sw-form"></span><span>{{ t("schematic2d.legendFormation") }}</span></li>
            <li><span class="sw sw-casing"></span><span>{{ t("schematic2d.legendCasing") }}</span></li>
            <li><span class="sw sw-cement"></span><span>{{ t("schematic2d.legendCement") }}</span></li>
            <li><span class="sw sw-mud"></span><span>{{ t("schematic2d.legendMud") }}</span></li>
            <li><span class="sw sw-kick"></span><span>{{ t("schematic2d.legendKick") }}</span></li>
            <li><span class="sw sw-salt"></span><span>{{ t("schematic2d.legendSalt") }}</span></li>
            <li><span class="sw sw-loss"></span><span>{{ t("schematic2d.legendLoss") }}</span></li>
          </ul>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.sch2d-shell {
  width: 100%;
  height: 100%;
  min-height: 240px;
  display: flex;
  flex-direction: column;
  background: var(--bg-panel);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.sch2d-hdr {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-panel-elevated);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.sch2d-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.sch2d-icon {
  color: var(--accent-primary);
  flex-shrink: 0;
}

.sch2d-title-text {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.sch2d-title {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
}

.sch2d-sub {
  font-size: 0.66rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.sch2d-status {
  padding: 1px 6px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-strong);
  font-size: 0.62rem;
  font-weight: 700;
  color: var(--text-muted);
  flex-shrink: 0;
}

.sch2d-status.live {
  border-color: var(--status-safe);
  color: var(--status-safe);
}

.sch2d-status.done {
  border-color: var(--status-info);
  color: var(--status-info);
}

.sch2d-hdr-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.fs-view-toggle {
  display: inline-flex;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.fs-view-toggle .fs-btn {
  border: none;
  border-radius: 0;
}

.fs-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: var(--bg-panel);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.68rem;
  font-weight: 700;
}

.fs-btn:hover,
.fs-btn.active {
  color: var(--accent-primary);
  border-color: var(--accent-primary);
  background: rgba(245, 158, 11, 0.12);
}

.fs-btn.play-btn.active {
  color: var(--status-safe);
  border-color: var(--status-safe);
  background: rgba(34, 197, 94, 0.14);
}

.sch2d-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(210px, 24%, 290px);
  gap: 0;
  overflow: hidden;
}

.sch2d-canvas-wrap {
  position: relative;
  min-width: 0;
  min-height: 0;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-canvas);
  overflow: hidden;
}

.sch2d-scale-badge {
  position: absolute;
  top: 8px;
  inset-inline-end: 10px;
  z-index: 2;
  pointer-events: none;
  padding: 2px 7px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  color: var(--text-muted);
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.sch2d-svg {
  width: 100%;
  height: 100%;
  max-height: 100%;
  display: block;
  direction: ltr;
  font-family: var(--font-sans);
}

/* SVG Semantic Theme Styles */
.svg-plot-bg {
  fill: var(--svg-plot-bg);
  stroke: var(--border-subtle);
  stroke-width: 1;
}

.pat-cement-bg {
  fill: var(--text-muted);
  fill-opacity: 0.2;
}

.pat-cement-line {
  stroke: var(--text-secondary);
  stroke-opacity: 0.5;
}

.svg-salt-texture {
  color: var(--text-primary);
  pointer-events: none;
}

.svg-axis-lbl {
  font-family: var(--font-mono);
  font-size: 9.5px;
  fill: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.svg-datum-lbl {
  font-family: var(--font-mono);
  font-size: 9.5px;
  font-weight: 700;
  fill: var(--text-secondary);
}

.svg-form-name {
  font-size: 10px;
  font-weight: 600;
  fill: var(--text-secondary);
}

.svg-form-name.active {
  fill: var(--accent-primary);
  font-weight: 800;
}

.svg-form-range {
  font-family: var(--font-mono);
  font-size: 8.5px;
  fill: var(--text-muted);
}

.svg-bop-body {
  fill: var(--svg-bop-bg);
  stroke: var(--svg-bop-stroke);
  stroke-width: 1.5;
}

.svg-bop-body.closed {
  stroke: var(--status-danger);
}

.svg-bop-body.alarm {
  fill: var(--status-danger);
  fill-opacity: 0.16;
  stroke: var(--status-danger);
}

.svg-bop-badge {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 800;
  fill: var(--status-safe);
}

.svg-bop-badge.closed,
.svg-bop-badge.alarm {
  fill: var(--status-danger);
}

.svg-mud-fill {
  fill: var(--status-info);
  fill-opacity: var(--svg-mud-opacity);
}

.svg-mud-fill.obm {
  fill: var(--accent-primary);
  fill-opacity: var(--svg-mud-obm-opacity);
}

.svg-mud-fill.kill {
  fill: #0d9488;
  fill-opacity: 0.34;
}

.svg-equip-box {
  fill: var(--svg-equip-bg);
  stroke: var(--svg-equip-stroke);
  stroke-width: 1.1;
}

.svg-tds-body {
  fill: var(--accent-primary);
  stroke: var(--text-primary);
  stroke-width: 0.9;
}

.svg-micro-lbl {
  font-family: var(--font-mono);
  font-size: 7.5px;
  font-weight: 700;
  fill: var(--text-secondary);
}

.svg-flow-anim {
  animation: svgFlowDash 0.8s linear infinite;
}

.svg-flow-rev {
  animation: svgFlowDashRev 0.9s linear infinite;
}

@keyframes svgFlowDash {
  to {
    stroke-dashoffset: -16;
  }
}

@keyframes svgFlowDashRev {
  to {
    stroke-dashoffset: 14;
  }
}

.svg-ann-arrow {
  stroke: var(--status-info);
  stroke-width: 1.3;
  stroke-opacity: 0.85;
}

.svg-cutting-dot {
  fill: var(--accent-orange);
  fill-opacity: 0.85;
}

.svg-drillstring-body {
  fill: var(--text-secondary);
  stroke: var(--text-primary);
  stroke-width: 0.6;
}

.svg-pipe-mud {
  fill: var(--text-muted);
  fill-opacity: 0.35;
}

.svg-pipe-mud.pumping {
  fill: var(--status-info);
  fill-opacity: 0.92;
}

.svg-pipe-mud.pumping.obm {
  fill: var(--accent-primary);
}

.svg-pipe-mud.pumping.kill {
  fill: #14b8a6;
}

.svg-tooljoint {
  fill: var(--accent-primary);
  stroke: var(--text-primary);
  stroke-width: 0.5;
}

.svg-stabilizer {
  fill: var(--text-secondary);
  stroke: var(--text-primary);
  stroke-width: 0.7;
}

.svg-cement-border {
  stroke: var(--text-muted);
  stroke-width: 0.4;
  stroke-opacity: 0.5;
}

.svg-casing-wall {
  stroke: var(--text-primary);
  stroke-width: 2.2;
}

.svg-casing-wall.liner {
  stroke: var(--status-info);
  stroke-width: 2;
}

.svg-shoe-tri {
  fill: var(--accent-primary);
}

.svg-casing-callout {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 700;
  fill: var(--svg-callout-fill);
}

.svg-drillstring {
  stroke: var(--text-secondary);
  stroke-width: 2.6;
}

.svg-bha {
  fill: var(--text-primary);
  stroke: var(--border-strong);
  stroke-width: 0.6;
}

.svg-bit-tag {
  fill: var(--bg-panel-elevated);
  stroke: var(--status-info);
  stroke-width: 1.2;
}

.svg-bit-tag-txt {
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 800;
  fill: var(--status-info);
}

.svg-td-tag {
  fill: var(--bg-panel-elevated);
  stroke: var(--border-strong);
  stroke-width: 1;
}

.svg-td-tag-txt {
  font-family: var(--font-mono);
  font-size: 8.5px;
  font-weight: 700;
  fill: var(--text-secondary);
}

.svg-chip-lbl {
  font-family: var(--font-mono);
  font-size: 8.5px;
  font-weight: 700;
}

.svg-chip-lbl.warn {
  fill: var(--accent-orange);
}

.svg-chip-lbl.info {
  fill: var(--status-info);
}

.svg-op-banner {
  fill: var(--bg-panel-elevated);
  stroke: var(--accent-primary);
  stroke-width: 1;
}

.svg-op-banner-txt {
  font-size: 9.5px;
  font-weight: 700;
  fill: var(--accent-primary);
}

/* Telemetry & Legend Rail */
.sch2d-rail {
  border-inline-start: 1px solid var(--border-subtle);
  background: var(--bg-panel);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  min-height: 0;
}

.sch2d-hazards {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hazard-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: var(--radius-xs);
  font-size: 0.7rem;
  font-weight: 700;
  border: 1px solid;
}

.hazard-chip.danger {
  border-color: var(--status-danger);
  color: var(--status-danger);
  background: rgba(239, 68, 68, 0.12);
}

.hazard-chip.warn {
  border-color: var(--accent-orange);
  color: var(--accent-orange);
  background: rgba(234, 88, 12, 0.12);
}

.rail-card {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--bg-panel-elevated);
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.rail-hdr {
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-subtle);
  padding-bottom: 4px;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px 6px;
}

.m-row {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.m-row.full {
  grid-column: 1 / -1;
}

.m-row span {
  font-size: 0.6rem;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m-row strong {
  font-size: 0.71rem;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m-row strong.accent {
  color: var(--accent-primary);
}

.m-row strong.danger {
  color: var(--status-danger);
}

.legend-list {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 6px;
  font-size: 0.64rem;
  color: var(--text-secondary);
}

.legend-list li {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.legend-list li span:last-child {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sw {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  flex-shrink: 0;
  border: 1px solid var(--border-strong);
}

.sw-form {
  background: linear-gradient(135deg, #d97706 0%, #0284c7 50%, #64748b 100%);
}

.sw-casing {
  background: var(--text-primary);
  border-bottom: 2px solid var(--accent-primary);
}

.sw-cement {
  background: repeating-linear-gradient(
    45deg,
    var(--text-muted),
    var(--text-muted) 2px,
    transparent 2px,
    transparent 4px
  );
}

.sw-mud {
  background: var(--status-info);
  opacity: 0.6;
}

.sw-kick {
  background: var(--status-danger);
}

.sw-salt {
  background: var(--accent-orange);
}

.sw-loss {
  background: var(--accent-primary);
}

@media (max-width: 1366px) {
  .sch2d-sub {
    display: none;
  }

  .sch2d-body {
    grid-template-columns: minmax(0, 1fr) 215px;
  }
}

@media (max-width: 820px) {
  .sch2d-body {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(260px, 1fr) auto;
    overflow-y: auto;
  }

  .sch2d-rail {
    border-inline-start: none;
    border-top: 1px solid var(--border-subtle);
  }

  .metric-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .hide-compact {
    display: none;
  }
}

@media print {
  .sch2d-shell {
    border: none;
    background: #ffffff;
    color: #000000;
  }

  .sch2d-hdr-actions {
    display: none !important;
  }

  .sch2d-canvas-wrap {
    background: #ffffff;
  }

  .sch2d-rail {
    background: #ffffff;
    border-inline-start-color: #cbd5e1;
  }
}
</style>
