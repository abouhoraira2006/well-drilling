<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  Clock,
  Droplets,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
} from "lucide-vue-next";
import PetroleumIcon from "./icons/PetroleumIcon.vue";
import { computeGuidedHighlightIds } from "../core/playbookEngine";
import { useSim3dStore } from "../stores/sim3dStore";
import { useCampaignStore } from "../stores/campaignStore";
import type { DockDensity } from "../core/workspaceLayout";
import { fmtMw, fmtWeight } from "../utils/units";

const props = withDefaults(
  defineProps<{
    density?: DockDensity;
    heightPx?: number | null;
  }>(),
  {
    density: "normal",
    heightPx: null,
  }
);

const dockStyle = computed(() =>
  props.heightPx ? { height: `${props.heightPx}px` } : undefined
);

const { t } = useI18n();
const {
  s3d,
  st,
  out,
  isBlowout,
  togglePlayPause,
  toggleAutoBuild,
  setAutoBuildSpeed,
  setWcSpeed,
  sendEvent,
  resetToSafe,
  restartCampaignFromScratch,
  replaceAssets,
  stepOnce,
} = useSim3dStore();

const formattedAutoTimer = computed(() => {
  const total = Math.floor(s3d.autoBuildElapsedSec);
  const mins = String(Math.floor(total / 60)).padStart(2, "0");
  const secs = String(total % 60).padStart(2, "0");
  return `${mins}:${secs}`;
});

const { cState } = useCampaignStore();

const currentSpm = computed(() =>
  st.value ? Math.round(st.value.flow_in_lpm / 18.8) : 120
);

const guidedIds = computed(() => {
  if (!s3d.highlightGuidedControls || !st.value) return new Set<string>();
  return computeGuidedHighlightIds({
    st: st.value,
    out: out.value,
    killSheet: s3d.killSheet,
    mode: s3d.primaryModule,
  });
});

function onMwInput(val: number) {
  if (!st.value) return;
  s3d.targetMwSg = val;
  if (!s3d.realisticLagTime) {
    st.value.mud_weight_sg = val;
    stepOnce(0.1);
  }
}

function onSpmInput(spm: number) {
  if (!st.value) return;
  st.value.flow_in_lpm = Math.round(spm * 18.8);
  stepOnce(0.1);
}

function nudgeMw(delta: number) {
  if (!st.value) return;
  const cur = s3d.realisticLagTime ? s3d.targetMwSg : st.value.mud_weight_sg;
  const next = Math.min(2.25, Math.max(0.95, Math.round((cur + delta) * 100) / 100));
  onMwInput(next);
}

function nudgeSpm(delta: number) {
  const next = Math.min(200, Math.max(0, currentSpm.value + delta));
  onSpmInput(next);
}

function nudgeWob(delta: number) {
  if (!st.value) return;
  st.value.wob_tons = Math.min(35, Math.max(0, Math.round((st.value.wob_tons + delta) * 2) / 2));
  stepOnce(0.05);
}

function nudgeRpm(delta: number) {
  if (!st.value) return;
  st.value.rpm = Math.min(200, Math.max(0, st.value.rpm + delta));
  stepOnce(0.05);
}

function nudgeTripping(delta: number) {
  if (!st.value) return;
  st.value.tripping_speed_m_min = Math.min(40, Math.max(5, st.value.tripping_speed_m_min + delta));
}

function openLotModal() {
  if (!st.value) return;
  cState.campaignState = st.value;
  cState.lotPoints = [{ volumeL: 0, pressureBar: 0, lopBar: 40, leakedOff: false }];
  cState.lotModalOpen = true;
  sendEvent("start_lot");
}
</script>

<template>
  <section
    v-if="st"
    class="control-strip"
    :class="`density-${props.density}`"
    :style="dockStyle"
  >
    <!-- Playback, Separated Auto-Build (with Timer & Speeds) & Reset to Default -->
    <div class="ctrl-block playback-blk">
      <!-- Dedicated Auto-Build Section (Drilling Module Only) -->
      <div v-if="s3d.primaryModule === 'drilling'" class="auto-box">
        <div class="auto-top-row">
          <button
            class="auto-build-btn ico-btn"
            :class="{ active: s3d.autoBuildActive }"
            @click="toggleAutoBuild"
          >
            <Pause v-if="s3d.autoBuildActive" :size="14" />
            <Play v-else :size="14" />
            <span>{{ s3d.autoBuildActive ? t("controls.stopAuto") : t("controls.startAuto") }}</span>
          </button>
          <span class="mono auto-timer ico-btn">
            <Clock :size="13" />
            <span>{{ formattedAutoTimer }}</span>
          </span>
        </div>

        <div class="auto-spd-row">
          <button
            class="aspd-btn"
            :class="{ active: s3d.autoBuildSpeed === 'slow' }"
            @click="setAutoBuildSpeed('slow')"
          >
            {{ t("controls.speedSlow") }}
          </button>
          <button
            class="aspd-btn"
            :class="{ active: s3d.autoBuildSpeed === 'medium' }"
            @click="setAutoBuildSpeed('medium')"
          >
            {{ t("controls.speedMedium") }}
          </button>
          <button
            class="aspd-btn"
            :class="{ active: s3d.autoBuildSpeed === 'fast' }"
            @click="setAutoBuildSpeed('fast')"
          >
            {{ t("controls.speedFast") }}
          </button>
        </div>
      </div>

      <!-- Well Control Play/Pause + Adaptive Speed Toggle (Emergency IWCF Mode Only) -->
      <div v-else class="wc-play-box">
        <button
          class="btn-main ico-btn"
          :disabled="isBlowout"
          @click="togglePlayPause()"
        >
          <Pause v-if="s3d.isRunning" :size="13" />
          <Play v-else :size="13" />
          <span>{{ s3d.isRunning ? t("rig3d.pause") : t("rig3d.play") }}</span>
        </button>
        <div class="wc-spd-row">
          <button
            class="aspd-btn"
            :class="{ active: s3d.wcSpeed === 'slow' }"
            @click="setWcSpeed('slow')"
          >
            {{ t("controls.speedSlow") }}
          </button>
          <button
            class="aspd-btn"
            :class="{ active: s3d.wcSpeed === 'normal' }"
            @click="setWcSpeed('normal')"
          >
            {{ t("controls.speedNormal") }}
          </button>
        </div>
      </div>

      <div class="reset-pair-row">
        <button class="reset-default-btn ico-btn" :title="t('controls.resetToDefault')" @click="resetToSafe">
          <ShieldCheck :size="14" />
          <span>{{ t("controls.resetToDefault") }}</span>
        </button>

        <button class="restart-zero-btn ico-btn" :title="t('controls.restartFromScratch')" @click="restartCampaignFromScratch">
          <RotateCcw :size="13" />
          <span>{{ t("controls.restartFromScratch") }}</span>
        </button>
      </div>
    </div>

    <!-- Real Driller Sliders -->
    <div class="ctrl-block sliders-blk">
      <div class="sl-box" :class="{ 'guided-glow': guidedIds.has('mw') }">
        <div class="sl-top">
          <span class="sl-lbl" :title="t('controls.mw')">
            <PetroleumIcon name="mud-weight" :size="13" />
            <span>{{ t("controls.mw") }}</span>
          </span>
          <strong class="sl-val mono">{{ fmtMw(s3d.realisticLagTime ? s3d.targetMwSg : st.mud_weight_sg, s3d.unitSystem) }}</strong>
        </div>
        <div class="sl-ctrl">
          <button class="sl-step mono" type="button" @click="nudgeMw(-0.02)">−</button>
          <input
            type="range"
            min="0.95"
            max="2.25"
            step="0.01"
            :value="s3d.realisticLagTime ? s3d.targetMwSg : st.mud_weight_sg"
            @input="onMwInput(Number(($event.target as HTMLInputElement).value))"
          />
          <button class="sl-step mono" type="button" @click="nudgeMw(0.02)">+</button>
        </div>
      </div>

      <div class="sl-box" :class="{ 'guided-glow': guidedIds.has('spm') }">
        <div class="sl-top">
          <span class="sl-lbl" :title="t('controls.spm')">
            <PetroleumIcon name="pump-spm" :size="13" />
            <span>{{ t("controls.spm") }}</span>
          </span>
          <strong class="sl-val mono">{{ currentSpm }} SPM</strong>
        </div>
        <div class="sl-ctrl">
          <button class="sl-step mono" type="button" @click="nudgeSpm(-8)">−</button>
          <input
            type="range"
            min="0"
            max="200"
            step="4"
            :value="currentSpm"
            @input="onSpmInput(Number(($event.target as HTMLInputElement).value))"
          />
          <button class="sl-step mono" type="button" @click="nudgeSpm(8)">+</button>
        </div>
      </div>

      <div class="sl-box" :class="{ 'guided-glow': guidedIds.has('wob') }">
        <div class="sl-top">
          <span class="sl-lbl" :title="t('controls.wob')">
            <PetroleumIcon name="drill-kelly" :size="13" />
            <span>{{ t("controls.wob") }}</span>
          </span>
          <strong class="sl-val mono">{{ fmtWeight(st.wob_tons, s3d.unitSystem) }}</strong>
        </div>
        <div class="sl-ctrl">
          <button class="sl-step mono" type="button" @click="nudgeWob(-1)">−</button>
          <input v-model.number="st.wob_tons" type="range" min="0" max="35" step="0.5" @change="stepOnce(0.05)" />
          <button class="sl-step mono" type="button" @click="nudgeWob(1)">+</button>
        </div>
      </div>

      <div class="sl-box" :class="{ 'guided-glow': guidedIds.has('rpm') }">
        <div class="sl-top">
          <span class="sl-lbl" :title="t('controls.rpm')">
            <PetroleumIcon name="tricone-bit" :size="13" />
            <span>{{ t("controls.rpm") }}</span>
          </span>
          <strong class="sl-val mono">{{ st.rpm.toFixed(0) }} RPM</strong>
        </div>
        <div class="sl-ctrl">
          <button class="sl-step mono" type="button" @click="nudgeRpm(-10)">−</button>
          <input v-model.number="st.rpm" type="range" min="0" max="200" step="5" @change="stepOnce(0.05)" />
          <button class="sl-step mono" type="button" @click="nudgeRpm(10)">+</button>
        </div>
      </div>

      <div class="sl-box">
        <div class="sl-top">
          <span class="sl-lbl" :title="t('controls.tripping')">
            <PetroleumIcon name="tripping" :size="13" />
            <span>{{ t("controls.tripping") }}</span>
          </span>
          <strong class="sl-val mono">{{ s3d.unitSystem === "us_oilfield" ? `${(st.tripping_speed_m_min * 3.28084).toFixed(0)} ft/m` : `${st.tripping_speed_m_min} m/m` }}</strong>
        </div>
        <div class="sl-ctrl">
          <button class="sl-step mono" type="button" @click="nudgeTripping(-2)">−</button>
          <input v-model.number="st.tripping_speed_m_min" type="range" min="5" max="40" step="1" />
          <button class="sl-step mono" type="button" @click="nudgeTripping(2)">+</button>
        </div>
      </div>
    </div>

    <!-- Module-Specific Action Buttons -->
    <div v-if="s3d.primaryModule === 'drilling'" class="ctrl-block ops-blk">
      <button class="op-btn ico-btn" @click="sendEvent('start_drilling')">
        <PetroleumIcon name="drill-kelly" :size="14" /><span>{{ t("controls.drill") }}</span>
      </button>
      <button class="op-btn ico-btn" @click="sendEvent('make_connection')">
        <PetroleumIcon name="pipe-stand" :size="14" /><span>{{ t("controls.makeConnection") }}</span>
      </button>
      <button class="op-btn ico-btn" :class="{ 'guided-glow': guidedIds.has('replace_bit') }" @click="replaceAssets(true, true)">
        <PetroleumIcon name="tricone-bit" :size="14" /><span>{{ t("controls.replaceBit") }}</span>
      </button>
      <button class="op-btn gold ico-btn" @click="sendEvent('run_casing_and_cement')">
        <PetroleumIcon name="casing-cement" :size="14" /><span>{{ t("controls.runCasing") }}</span>
      </button>
      <button class="op-btn gold ico-btn" @click="openLotModal">
        <PetroleumIcon name="lot-curve" :size="14" /><span>{{ t("controls.lotTest") }}</span>
      </button>
      <button
        class="op-btn ico-btn"
        :class="[st.bop_closed ? 'danger' : st.kick_active ? 'danger' : 'safe', { 'guided-glow': guidedIds.has('bop') }]"
        @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
      >
        <PetroleumIcon name="bop-stack" :size="14" />
        <span>{{ st.bop_closed ? t("controls.openBop") : t("controls.closeBop") }}</span>
      </button>
      <button
        v-if="st.kick_active"
        class="op-btn safe ico-btn op-span-2"
        :class="{ 'guided-glow': guidedIds.has('kill_mud') }"
        @click="sendEvent('pump_kill_mud')"
      >
        <Droplets :size="14" /><span>{{ t("controls.pumpKillMud") }}</span>
      </button>
    </div>

    <div v-else class="ctrl-block ops-blk">
      <button class="op-btn ico-btn" @click="sendEvent('start_drilling')">
        <PetroleumIcon name="drill-kelly" :size="14" /><span>{{ t("controls.drill") }}</span>
      </button>
      <button class="op-btn ico-btn" @click="sendEvent('start_pooh')">
        <PetroleumIcon name="tripping" :size="14" /><span>{{ t("controls.pooh") }}</span>
      </button>
      <button class="op-btn gold ico-btn" @click="openLotModal">
        <PetroleumIcon name="lot-curve" :size="14" /><span>{{ t("controls.lotTest") }}</span>
      </button>
      <button
        class="op-btn ico-btn"
        :class="[st.bop_closed ? 'danger' : 'safe', { 'guided-glow': guidedIds.has('bop') }]"
        @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
      >
        <PetroleumIcon name="bop-stack" :size="14" />
        <span>{{ st.bop_closed ? t("controls.openBop") : t("controls.closeBop") }}</span>
      </button>
      <button class="op-btn ico-btn" :class="{ 'guided-glow': guidedIds.has('choke') }" @click="sendEvent('toggle_choke')">
        <Gauge :size="14" />
        <span>{{ st.choke_open ? t("controls.closeChoke") : t("controls.openChoke") }}</span>
      </button>
      <button class="op-btn safe ico-btn" :class="{ 'guided-glow': guidedIds.has('kill_mud') }" :disabled="!st.kick_active" @click="sendEvent('pump_kill_mud')">
        <Droplets :size="14" /><span>{{ t("controls.pumpKillMud") }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.control-strip {
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-strong);
  padding: 6px 12px;
  display: grid;
  grid-template-columns: minmax(196px, 224px) minmax(0, 2.4fr) minmax(196px, 240px);
  gap: 8px;
  align-items: stretch;
  flex-shrink: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
}

.control-strip.density-compact {
  padding: 4px 10px;
  gap: 6px;
}

.control-strip.density-compact .ctrl-block {
  padding: 4px 7px;
  border-radius: 5px;
}

.control-strip.density-compact .auto-box {
  padding: 3px 4px;
  gap: 3px;
}

.control-strip.density-compact .auto-build-btn,
.control-strip.density-compact .auto-timer,
.control-strip.density-compact .reset-default-btn,
.control-strip.density-compact .restart-zero-btn {
  padding: 3px 6px;
  font-size: 0.65rem;
}

.control-strip.density-compact .aspd-btn {
  padding: 2px 3px;
  font-size: 0.62rem;
}

.control-strip.density-compact .sl-box {
  padding: 4px 7px;
  gap: 4px;
  border-radius: 5px;
}

.control-strip.density-compact .sl-top {
  font-size: 0.63rem;
}

.control-strip.density-compact .sl-val {
  font-size: 0.61rem;
  padding: 0 4px;
}

.control-strip.density-compact .sl-step {
  width: 17px;
  height: 17px;
  font-size: 0.72rem;
}

.control-strip.density-compact .ops-blk {
  gap: 3px;
}

.control-strip.density-compact .op-btn {
  padding: 3px 6px;
  font-size: 0.66rem;
}

.control-strip.density-expanded {
  padding: 10px 14px;
  gap: 10px;
}

.control-strip.density-expanded .sl-box {
  padding: 9px 11px;
  gap: 9px;
}

.control-strip.density-expanded .sl-top {
  font-size: 0.74rem;
}

.control-strip.density-expanded .op-btn {
  padding: 7px 10px;
  font-size: 0.75rem;
}

@media (max-width: 1480px) {
  .control-strip {
    grid-template-columns: minmax(195px, 224px) minmax(0, 1.85fr) minmax(185px, 224px);
  }
}

@media (max-width: 1366px) {
  .control-strip {
    padding: 5px 10px;
    gap: 7px;
    grid-template-columns: minmax(196px, 220px) minmax(0, 1.45fr) minmax(180px, 1fr);
  }

  .ctrl-block {
    padding: 5px 7px;
  }

  .sl-top {
    font-size: 0.62rem;
  }
}

@media (max-width: 1150px) {
  .control-strip {
    grid-template-columns: 1fr 1fr;
    max-height: 36vh;
    overflow-y: auto;
  }

  .ops-blk {
    grid-column: 1 / -1;
  }
}

@media (max-width: 780px) {
  .control-strip {
    grid-template-columns: 1fr;
  }
}

.ctrl-block {
  min-width: 0;
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 7px 10px;
}

.playback-blk {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ico-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.auto-box {
  background: rgba(245, 158, 11, 0.07);
  border: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: 6px;
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.auto-top-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.auto-build-btn {
  flex: 1;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(234, 88, 12, 0.2));
  border: 1px solid var(--oil-gold);
  color: var(--oil-gold);
  padding: 5px 8px;
  border-radius: 5px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.72rem;
  white-space: nowrap;
  cursor: pointer;
}

.auto-timer {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--info-cyan);
  background: var(--bg-secondary);
  padding: 4px 6px;
  border-radius: 5px;
  border: 1px solid var(--border-subtle);
}

.auto-spd-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

.aspd-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 3px 4px;
  border-radius: 4px;
  font-family: var(--font-sans);
  font-size: 0.66rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.aspd-btn.active {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  background: rgba(245, 158, 11, 0.16);
}

.auto-build-btn.active {
  background: rgba(245, 158, 11, 0.92);
  color: #0b1120;
}

.wc-play-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.wc-spd-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

.row-gap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-main {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 5px 10px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.72rem;
  cursor: pointer;
}

.spd-grp {
  display: flex;
  gap: 3px;
  flex: 1;
}

.spd-btn {
  flex: 1;
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 4px 4px;
  border-radius: 5px;
  font-size: 0.68rem;
  cursor: pointer;
}

.spd-btn.active {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.reset-pair-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}

.reset-default-btn {
  width: 100%;
  background: var(--btn-safe-bg);
  border: 1px solid var(--btn-safe-border);
  color: var(--btn-safe-text);
  padding: 5px 6px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.67rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.reset-default-btn:hover {
  background: var(--btn-safe-bg-hover);
  color: #fff;
}

.restart-zero-btn {
  width: 100%;
  background: var(--btn-danger-bg);
  border: 1px solid var(--btn-danger-border);
  color: var(--btn-danger-text);
  padding: 5px 6px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.67rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.restart-zero-btn:hover {
  background: var(--btn-danger-bg-hover);
  color: #fff;
}

.sliders-blk {
  display: grid;
  grid-template-columns: repeat(5, minmax(118px, 1fr));
  gap: 6px;
  align-items: stretch;
}

@media (max-width: 1460px) {
  .sliders-blk {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
  }
}

@media (max-width: 1150px) {
  .sliders-blk {
    grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
  }
}

.sl-box {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  padding: 6px 9px;
}

.sl-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  font-size: 0.68rem;
  color: var(--text-secondary);
}

.sl-lbl {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  flex: 1 1 auto;
}

.sl-lbl span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 700;
}

.sl-val {
  color: var(--oil-gold);
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 0.65rem;
  white-space: nowrap;
  flex-shrink: 0;
}

.sl-ctrl {
  display: flex;
  align-items: center;
  gap: 5px;
}

.sl-step {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 0.78rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  line-height: 1;
}

.sl-step:hover {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.sl-ctrl input[type="range"] {
  flex: 1;
  min-width: 0;
  height: 5px;
  accent-color: var(--oil-gold);
  cursor: pointer;
}

.ops-blk {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  align-content: stretch;
}

.op-span-2 {
  grid-column: 1 / -1;
}

.op-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 5px 8px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.7rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.op-btn:hover:not(:disabled) {
  border-color: var(--oil-gold);
}

.op-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.op-btn.gold {
  border-color: rgba(245, 158, 11, 0.45);
  color: var(--oil-gold);
}

.op-btn.safe {
  border-color: rgba(16, 185, 129, 0.5);
  color: var(--safe-emerald);
}

.op-btn.danger {
  border-color: var(--btn-danger-border);
  background: var(--btn-danger-bg);
  color: var(--btn-danger-text);
}

.guided-glow {
  border-color: #fbbf24 !important;
  box-shadow: 0 0 0 1px rgba(251, 191, 36, 0.65), 0 0 14px rgba(245, 158, 11, 0.45);
  animation: guidedPulse 1.4s ease-in-out infinite;
}

@keyframes guidedPulse {
  0%, 100% {
    box-shadow: 0 0 0 1px rgba(251, 191, 36, 0.55), 0 0 8px rgba(245, 158, 11, 0.35);
  }
  50% {
    box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.9), 0 0 18px rgba(245, 158, 11, 0.7);
  }
}
</style>
