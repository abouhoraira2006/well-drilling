<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { BookOpen, Camera, Layers, PanelLeftClose, Wrench } from "lucide-vue-next";
import { buildPlaybookSteps } from "../core/playbookEngine";
import { useSim3dStore } from "../stores/sim3dStore";
import { useSimulatorStore } from "../stores/simulatorStore";
import { EquipSideCamScene } from "../three/EquipSideCamScene";
import type { Model3DKey } from "../three/models/registry";

const { t, locale } = useI18n();
const { s3d, st, out, scorePct, checklist, toggleSidePanel, setSidePanelTab } = useSim3dStore();
const { state: simState } = useSimulatorStore();

const pipeStands = computed(() => Math.floor((st.value?.tvd_m ?? 0) / 28.5));
const hookloadT = computed(() => (20 + (st.value?.tvd_m ?? 50) * 0.036).toFixed(1));
const blockHeightM = computed(() => (28.5 - ((st.value?.tvd_m ?? 50) % 28.5)).toFixed(1));

const playbookSteps = computed(() => {
  if (!st.value) return [];
  return buildPlaybookSteps({
    st: st.value,
    out: out.value,
    killSheet: s3d.killSheet,
    mode: s3d.primaryModule,
    locale: locale.value,
    properShutInDone: s3d.properShutInDone,
    wellSecured: s3d.wellSecured,
  });
});

const hasPlaybookWarning = computed(() =>
  playbookSteps.value.some((s) => s.status === "warning")
);

const equipCamHost = ref<HTMLElement | null>(null);
const selectedCamKey = ref<Model3DKey>("top_drive");
let sideCam: EquipSideCamScene | null = null;

function mountSideCam() {
  if (sideCam) {
    sideCam.dispose();
    sideCam = null;
  }
  if (!equipCamHost.value) return;
  sideCam = new EquipSideCamScene(equipCamHost.value, selectedCamKey.value, () => ({
    isRunning: s3d.isRunning,
    rpm: st.value?.rpm ?? 0,
    spm: st.value ? Math.round(st.value.flow_in_lpm / 18.8) : 0,
    wobTons: st.value?.wob_tons ?? 0,
    bopClosed: st.value?.bop_closed ?? false,
    kickActive: st.value?.kick_active ?? false,
    formationColor: out.value?.formation.color_hex ?? "#b45309",
  }));
}

function selectSideCam(key: Model3DKey) {
  selectedCamKey.value = key;
  sideCam?.setModel(key);
}

watch(
  () => [s3d.sidePanelTab, s3d.sidePanelOpen],
  async ([tab, open]) => {
    const isCamActive = tab === "custom" && Boolean(open);
    if (isCamActive) {
      await nextTick();
      mountSideCam();
      sideCam?.setActive(true);
    } else if (sideCam) {
      sideCam.setActive(false);
      sideCam.dispose();
      sideCam = null;
    }
  },
  { immediate: true }
);

watch(
  () => [s3d.isRunning, st.value, out.value],
  () => {
    sideCam?.requestRender();
  }
);

onBeforeUnmount(() => {
  sideCam?.dispose();
  sideCam = null;
});

const chartData = computed(() => {
  const pts = s3d.pressureHistory;
  if (!pts.length) return null;

  const W = 320;
  const H = 140;
  const padL = 34;
  const padR = 8;
  const padT = 10;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxP = Math.max(
    120,
    ...pts.map((p) => Math.max(p.spp, p.sicp, p.target))
  );

  const toX = (i: number) =>
    padL + (pts.length > 1 ? (i / (pts.length - 1)) * plotW : plotW);
  const toY = (val: number) => padT + plotH - (val / maxP) * plotH;

  const sppLine = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.spp).toFixed(1)}`).join(" ");
  const sicpLine = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.sicp).toFixed(1)}`).join(" ");
  const targetLine = pts.map((p, i) => `${toX(i).toFixed(1)},${toY(p.target).toFixed(1)}`).join(" ");

  return { W, H, padL, padT, plotW, plotH, maxP, sppLine, sicpLine, targetLine };
});
</script>

<template>
  <aside
    class="left-panel"
    :style="s3d.sidePanelWidthPx ? { '--side-w': s3d.sidePanelWidthPx + 'px' } : undefined"
  >
    <!-- Modular Side Dock Header (Tabs + Collapse) -->
    <div class="lp-dock-hdr">
      <div class="lp-tabs">
        <button
          class="lp-tab-btn"
          :class="{ active: s3d.sidePanelTab === 'geology' }"
          @click="setSidePanelTab('geology')"
        >
          <Layers :size="13" />
          <span>{{ s3d.primaryModule === 'well_control' ? t("leftPanel.tabControl") : t("leftPanel.tabGeology") }}</span>
        </button>
        <button
          class="lp-tab-btn"
          :class="{ active: s3d.sidePanelTab === 'telemetry' }"
          @click="setSidePanelTab('telemetry')"
        >
          <Wrench :size="13" />
          <span>{{ t("leftPanel.tabTelemetry") }}</span>
        </button>
        <button
          class="lp-tab-btn"
          :class="{ active: s3d.sidePanelTab === 'custom' }"
          @click="setSidePanelTab('custom')"
        >
          <Camera :size="13" />
          <span>{{ t("leftPanel.tabCustom") }}</span>
        </button>
        <button
          v-if="s3d.showPlaybook"
          class="lp-tab-btn"
          :class="{ active: s3d.sidePanelTab === 'playbook', warn: hasPlaybookWarning }"
          @click="setSidePanelTab('playbook')"
        >
          <BookOpen :size="13" />
          <span>{{ t("leftPanel.tabPlaybook") }}</span>
        </button>
      </div>
      <button
        class="lp-collapse-btn"
        :title="t('leftPanel.togglePanel')"
        @click="toggleSidePanel"
      >
        <PanelLeftClose :size="14" />
      </button>
    </div>

    <!-- TAB 1: GEOLOGY & LIMITS -->
    <template v-if="s3d.sidePanelTab === 'geology'">
    <!-- MODULE B ONLY: Live Pressure & Kill Schedule Chart -->
    <section v-if="s3d.primaryModule === 'well_control'" class="lp-card">
      <div class="lp-hdr">
        <h3>{{ t("leftPanel.livePressureTitle") }}</h3>
        <div class="legend mono">
          <span style="color:#06b6d4">● SPP</span>
          <span style="color:#ef4444">● SICP</span>
          <span style="color:#f59e0b">-- Target</span>
        </div>
      </div>

      <svg v-if="chartData" :viewBox="`0 0 ${chartData.W} ${chartData.H}`" class="sched-svg" direction="ltr">
        <rect width="320" height="140" fill="#070c17" rx="6" />
        <line :x1="chartData.padL" :y1="chartData.padT" :x2="chartData.padL" :y2="chartData.padT + chartData.plotH" stroke="#334155" />
        <line :x1="chartData.padL" :y1="chartData.padT + chartData.plotH" :x2="chartData.padL + chartData.plotW" :y2="chartData.padT + chartData.plotH" stroke="#334155" />
        <text :x="chartData.padL - 4" :y="chartData.padT + 8" fill="#94a3b8" font-size="8" text-anchor="end">
          {{ chartData.maxP.toFixed(0) }}
        </text>
        <text :x="chartData.padL - 4" :y="chartData.padT + chartData.plotH" fill="#94a3b8" font-size="8" text-anchor="end">0</text>
        <polyline :points="chartData.targetLine" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3" />
        <polyline :points="chartData.sppLine" fill="none" stroke="#06b6d4" stroke-width="2" />
        <polyline :points="chartData.sicpLine" fill="none" stroke="#ef4444" stroke-width="2" />
      </svg>
    </section>

    <!-- MODULE A ONLY: Hassi Messaoud Strata & Casing Progress -->
    <section v-else class="lp-card">
      <h3 class="lp-title">{{ t("leftPanel.strataTitle") }}</h3>
      <div class="strata-list">
        <div
          v-for="f in simState.formations"
          :key="f.id"
          class="strata-row"
          :class="{ current: st && st.tvd_m >= f.top_m && st.tvd_m <= f.bottom_m }"
        >
          <span class="swatch" :style="{ backgroundColor: f.color_hex }"></span>
          <span class="f-name">{{ locale === 'ar' ? f.name_ar : f.name_en }}</span>
          <span class="mono f-depth">{{ f.top_m }}–{{ f.bottom_m }}m</span>
        </div>
      </div>
    </section>

    <!-- SHARED: Wellbore Limits & Asset Health -->
    <section v-if="st && out" class="lp-card">
      <h3 class="lp-title">{{ t("leftPanel.limitsTitle") }}</h3>
      <div class="limits-grid">
        <div class="lim-item">
          <span>{{ t("leftPanel.formation") }}</span>
          <strong>{{ locale === 'ar' ? out.formation.name_ar : out.formation.name_en }}</strong>
        </div>
        <div class="lim-item">
          <span>Pp / Pf</span>
          <strong class="mono">{{ out.well_control.pore_pressure_bar.toFixed(0) }} / {{ out.well_control.fracture_pressure_bar.toFixed(0) }} bar</strong>
        </div>
        <div class="lim-item">
          <span>LOT EMW / MAASP</span>
          <strong class="mono">{{ st.lot_emw_sg.toFixed(2) }} / {{ st.maasp_bar.toFixed(0) }} bar</strong>
        </div>
        <div class="lim-item" :class="{ warn: st.bit_health_pct < 30 }">
          <span>{{ t("leftPanel.bitHealth") }}</span>
          <strong class="mono">{{ st.bit_health_pct.toFixed(1) }}%</strong>
        </div>
        <div class="lim-item" :class="{ warn: st.pipe_fatigue_pct > 75 }">
          <span>{{ t("leftPanel.pipeFatigue") }}</span>
          <strong class="mono">{{ st.pipe_fatigue_pct.toFixed(1) }}%</strong>
        </div>
        <div class="lim-item">
          <span>{{ t("leftPanel.casingShoe") }}</span>
          <strong class="mono">{{ st.last_casing_shoe_m.toFixed(0) }} m</strong>
        </div>
      </div>
    </section>

    <!-- MODULE B ONLY: Live Performance Scorecard & Auto Checklist -->
    <section v-if="s3d.primaryModule === 'well_control'" class="lp-card">
      <div class="lp-hdr">
        <h3>{{ t("leftPanel.scorecardTitle") }}</h3>
        <span
          class="score-pill mono"
          :class="scorePct >= 80 ? 'good' : scorePct >= 50 ? 'mid' : 'bad'"
        >
          {{ scorePct }}%
        </span>
      </div>

      <ul class="chk-list">
        <li
          v-for="item in checklist"
          :key="item.id"
          class="chk-item"
          :class="{ done: item.done, failed: item.failed }"
        >
          <span class="chk-icon">{{ item.failed ? "✕" : item.done ? "✓" : "○" }}</span>
          <span>{{ item.labelAr }}</span>
        </li>
      </ul>
    </section>
    </template>

    <!-- TAB 2: PIPE & FLUID TELEMETRY (PURE NUMERICAL READOUTS) -->
    <template v-else-if="s3d.sidePanelTab === 'telemetry' && st && out">
      <section class="lp-card">
        <h3 class="lp-title">{{ t("leftPanel.tabTelemetry") }}</h3>
        <div class="limits-grid">
          <div class="lim-item">
            <span>{{ t("leftPanel.hookload") }}</span>
            <strong class="mono">{{ hookloadT }} t</strong>
          </div>
          <div class="lim-item">
            <span>{{ t("leftPanel.blockHeight") }}</span>
            <strong class="mono">{{ blockHeightM }} m</strong>
          </div>
          <div class="lim-item">
            <span>{{ t("leftPanel.pipeStands") }}</span>
            <strong class="mono">{{ pipeStands }}</strong>
          </div>
          <div class="lim-item">
            <span>{{ t("leftPanel.bitHours") }}</span>
            <strong class="mono">{{ st.bit_hours.toFixed(2) }} h</strong>
          </div>
          <div class="lim-item" :class="{ warn: st.pipe_fatigue_pct > 75 }">
            <span>{{ t("leftPanel.pipeFatigue") }}</span>
            <strong class="mono">{{ st.pipe_fatigue_pct.toFixed(1) }} %</strong>
          </div>
          <div class="lim-item">
            <span>ECD</span>
            <strong class="mono">{{ out.hydraulics.ecd_sg.toFixed(2) }} g/cm³</strong>
          </div>
          <div class="lim-item">
            <span>{{ t("leftPanel.annularVel") }}</span>
            <strong class="mono">{{ out.hydraulics.annular_velocity_ft_min.toFixed(0) }} ft/min</strong>
          </div>
          <div class="lim-item">
            <span>SPP</span>
            <strong class="mono">{{ out.hydraulics.standpipe_pressure_bar.toFixed(1) }} bar</strong>
          </div>
          <div class="lim-item">
            <span>Torque</span>
            <strong class="mono">{{ out.drilling.surface_torque_kn_m.toFixed(1) }} kN·m</strong>
          </div>
          <div class="lim-item">
            <span>{{ t("leftPanel.mseLabel") }}</span>
            <strong class="mono">{{ out.drilling.mse_mpa.toFixed(1) }} MPa</strong>
          </div>
          <div class="lim-item lim-span-2">
            <span>{{ t("leftPanel.flowInOut") }}</span>
            <strong class="mono">{{ st.flow_in_lpm.toFixed(0) }} / {{ st.flow_out_pct.toFixed(0) }}%</strong>
          </div>
        </div>
      </section>
    </template>

    <!-- TAB 4: INTERACTIVE PROCEDURE PLAYBOOK -->
    <template v-else-if="s3d.sidePanelTab === 'playbook' && s3d.showPlaybook">
      <section class="lp-card">
        <div class="lp-hdr">
          <h3>{{ t("leftPanel.playbookTitle") }}</h3>
          <span class="mono cam-live-tag">{{ s3d.primaryModule === 'well_control' ? 'IWCF' : 'DRILL' }}</span>
        </div>
        <div class="pb-list">
          <div
            v-for="step in playbookSteps"
            :key="step.id"
            class="pb-card"
            :class="step.status"
          >
            <div class="pb-top">
              <span class="pb-badge mono">{{ step.status === 'done' ? '✓' : step.status === 'warning' ? '!' : step.stage }}</span>
              <strong class="pb-title">{{ step.title }}</strong>
            </div>
            <p class="pb-desc">{{ step.instruction }}</p>
            <div v-if="step.targetValue" class="pb-target mono">{{ step.targetValue }}</div>
          </div>
        </div>
      </section>
    </template>

    <!-- TAB 3: LIVE 3D EQUIPMENT CAMERA + NUMERICAL READOUTS -->
    <template v-else>
      <section class="lp-card">
        <div class="lp-hdr">
          <h3>{{ t("leftPanel.customSlotTitle") }}</h3>
          <span class="mono cam-live-tag">{{ s3d.isRunning ? "● LIVE" : "○ IDLE" }}</span>
        </div>

        <div class="cam-target-grid">
          <button
            class="cam-target-btn"
            :class="{ active: selectedCamKey === 'top_drive' }"
            @click="selectSideCam('top_drive')"
          >
            {{ t("leftPanel.camTopDrive") }}
          </button>
          <button
            class="cam-target-btn"
            :class="{ active: selectedCamKey === 'pdc_bit' }"
            @click="selectSideCam('pdc_bit')"
          >
            {{ t("leftPanel.camBit") }}
          </button>
          <button
            class="cam-target-btn"
            :class="{ active: selectedCamKey === 'bop_stack' }"
            @click="selectSideCam('bop_stack')"
          >
            {{ t("leftPanel.camBop") }}
          </button>
          <button
            class="cam-target-btn"
            :class="{ active: selectedCamKey === 'mud_pump' }"
            @click="selectSideCam('mud_pump')"
          >
            {{ t("leftPanel.camPumps") }}
          </button>
        </div>

        <div ref="equipCamHost" class="equip-cam-host"></div>

        <div v-if="st && out" class="limits-grid">
          <div class="lim-item">
            <span>RPM</span>
            <strong class="mono">{{ st.rpm.toFixed(0) }}</strong>
          </div>
          <div class="lim-item">
            <span>SPM</span>
            <strong class="mono">{{ Math.round(st.flow_in_lpm / 18.8) }}</strong>
          </div>
          <div class="lim-item">
            <span>WOB</span>
            <strong class="mono">{{ st.wob_tons.toFixed(1) }} t</strong>
          </div>
          <div class="lim-item">
            <span>BOP</span>
            <strong class="mono">{{ st.bop_closed ? "CLOSED" : "OPEN" }}</strong>
          </div>
        </div>
      </section>
    </template>
  </aside>
</template>

<style scoped>
.left-panel {
  width: var(--side-w, clamp(240px, 23vw, 340px));
  min-width: 240px;
  max-width: 44vw;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  flex-shrink: 0;
}

@media (max-width: 1150px) {
  .left-panel {
    width: 100% !important;
    max-width: none;
  }
}

.lp-dock-hdr {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  padding: 4px;
}

.lp-tabs {
  flex: 1;
  display: flex;
  flex-wrap: nowrap;
  gap: 3px;
  min-width: 0;
}

.lp-tab-btn {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 5px 3px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.64rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.lp-tab-btn.warn:not(.active) {
  color: #f87171;
  border-color: rgba(239, 68, 68, 0.35);
}

.pb-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.pb-card {
  padding: 8px 9px;
  border-radius: 8px;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pb-card.active {
  border-color: rgba(245, 158, 11, 0.6);
  background: rgba(245, 158, 11, 0.08);
}

.pb-card.warning {
  border-color: rgba(239, 68, 68, 0.7);
  background: rgba(239, 68, 68, 0.12);
}

.pb-card.done {
  border-color: rgba(16, 185, 129, 0.45);
  opacity: 0.85;
}

.pb-top {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pb-badge {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  display: grid;
  place-items: center;
  font-size: 0.65rem;
  font-weight: 800;
  flex-shrink: 0;
}

.pb-card.active .pb-badge {
  color: var(--oil-gold);
  border-color: var(--oil-gold);
}

.pb-card.warning .pb-badge {
  color: #f87171;
  border-color: #ef4444;
}

.pb-card.done .pb-badge {
  color: var(--safe-emerald);
  border-color: var(--safe-emerald);
}

.pb-title {
  font-size: 0.78rem;
  color: var(--text-primary);
}

.pb-desc {
  margin: 0;
  font-size: 0.74rem;
  line-height: 1.5;
  color: var(--text-secondary);
}

.pb-target {
  font-size: 0.71rem;
  font-weight: 700;
  color: var(--info-cyan);
  background: rgba(6, 182, 212, 0.1);
  border: 1px solid rgba(6, 182, 212, 0.25);
  border-radius: 5px;
  padding: 2px 7px;
  width: fit-content;
}

.lp-tab-btn.active {
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(245, 158, 11, 0.45);
  color: var(--oil-gold);
}

.lp-collapse-btn {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-secondary);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
}

.lp-collapse-btn:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.lim-span-2 {
  grid-column: 1 / -1;
}

.cam-live-tag {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--info-cyan);
}

.cam-target-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  margin-bottom: 8px;
}

.cam-target-btn {
  padding: 5px 6px;
  border-radius: 6px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: 0.69rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cam-target-btn.active {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  background: rgba(245, 158, 11, 0.14);
}

.equip-cam-host {
  width: 100%;
  height: 178px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  background: #070c17;
  margin-bottom: 8px;
}

@media (max-width: 1440px), (max-height: 820px) {
  .left-panel {
    width: clamp(235px, 23vw, 285px);
    gap: 6px;
  }

  .lp-card {
    padding: 7px 9px;
    gap: 5px;
  }

  .strata-row {
    padding: 3px 7px;
    font-size: 0.67rem;
  }

  .lim-item {
    padding: 4px 6px;
  }

  .sched-svg {
    height: 108px;
  }
}

@media (max-width: 1150px) {
  .left-panel {
    width: 100%;
    overflow-y: visible;
    flex-shrink: 0;
  }
}

.lp-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lp-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lp-hdr h3,
.lp-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.legend {
  display: flex;
  gap: 7px;
  font-size: 0.66rem;
}

.sched-svg {
  width: 100%;
  height: 132px;
  border-radius: 6px;
}

.strata-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.strata-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  background: var(--bg-primary);
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.strata-row.current {
  border-color: var(--oil-gold);
  color: var(--text-primary);
  font-weight: 700;
}

.swatch {
  width: 8px;
  height: 14px;
  border-radius: 3px;
  flex-shrink: 0;
}

.f-name {
  flex: 1;
}

.f-depth {
  font-size: 0.66rem;
  color: var(--text-muted);
}

.limits-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.lim-item {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  padding: 5px 7px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.lim-item.warn {
  border-color: var(--safety-orange);
}

.lim-item span {
  font-size: 0.62rem;
  color: var(--text-muted);
}

.lim-item strong {
  font-size: 0.72rem;
  color: var(--text-primary);
}

.score-pill {
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
}

.score-pill.good {
  background: rgba(16, 185, 129, 0.16);
  color: var(--safe-emerald);
}
.score-pill.mid {
  background: rgba(245, 158, 11, 0.18);
  color: var(--oil-gold);
}
.score-pill.bad {
  background: rgba(239, 68, 68, 0.2);
  color: var(--gas-red);
}

.chk-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.chk-item {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.chk-item.done {
  color: var(--safe-emerald);
}

.chk-item.failed {
  color: var(--gas-red);
}

.chk-icon {
  width: 15px;
  text-align: center;
  font-weight: 700;
}
</style>
