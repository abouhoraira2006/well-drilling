<script setup lang="ts">
import { computed } from "vue";
import {
  Activity,
  ArrowUp,
  Clock,
  Drill,
  Droplets,
  Gauge,
  Layers,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from "lucide-vue-next";
import { useSim3dStore } from "../stores/sim3dStore";
import { useCampaignStore } from "../stores/campaignStore";

const {
  s3d,
  st,
  isBlowout,
  togglePlayPause,
  toggleAutoBuild,
  setAutoBuildSpeed,
  sendEvent,
  resetToSafe,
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

function openLotModal() {
  if (!st.value) return;
  cState.campaignState = st.value;
  cState.lotPoints = [{ volumeL: 0, pressureBar: 0, lopBar: 40, leakedOff: false }];
  cState.lotModalOpen = true;
  sendEvent("start_lot");
}
</script>

<template>
  <section v-if="st" class="control-strip">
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
            <span>{{ s3d.autoBuildActive ? "إيقاف التلقائي" : "تشغيل تلقائي" }}</span>
          </button>
          <span class="mono auto-timer ico-btn" title="مدة التشغيل التلقائي">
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
            عادي (5د)
          </button>
          <button
            class="aspd-btn"
            :class="{ active: s3d.autoBuildSpeed === 'medium' }"
            @click="setAutoBuildSpeed('medium')"
          >
            سريع (3د)
          </button>
          <button
            class="aspd-btn"
            :class="{ active: s3d.autoBuildSpeed === 'fast' }"
            @click="setAutoBuildSpeed('fast')"
          >
            فائق (75ث)
          </button>
        </div>
      </div>

      <!-- Independent Manual Control Section -->
      <div class="row-gap">
        <button
          class="btn-main ico-btn"
          :disabled="isBlowout"
          @click="
            s3d.autoBuildActive = false;
            togglePlayPause();
          "
        >
          <Pause v-if="!s3d.autoBuildActive && s3d.isRunning" :size="13" />
          <Play v-else :size="13" />
          <span>يدوي</span>
        </button>
        <div class="spd-grp">
          <button
            v-for="spd in ([1, 5, 20, 50] as const)"
            :key="spd"
            class="spd-btn mono"
            :class="{ active: !s3d.autoBuildActive && s3d.speedMultiplier === spd }"
            @click="
              s3d.autoBuildActive = false;
              s3d.speedMultiplier = spd;
            "
          >
            {{ spd }}x
          </button>
        </div>
      </div>

      <button class="reset-default-btn ico-btn" @click="resetToSafe">
        <ShieldCheck :size="15" />
        <span>الضبط الآمن (Reset to Default)</span>
      </button>
    </div>

    <!-- Real Driller Sliders -->
    <div class="ctrl-block sliders-blk">
      <div class="sl-box">
        <div class="sl-top">
          <span>كثافة الطين (MW)</span>
          <strong class="mono">{{ (s3d.realisticLagTime ? s3d.targetMwSg : st.mud_weight_sg).toFixed(2) }} g/cm³</strong>
        </div>
        <input
          type="range"
          min="0.95"
          max="2.25"
          step="0.01"
          :value="s3d.realisticLagTime ? s3d.targetMwSg : st.mud_weight_sg"
          @input="onMwInput(Number(($event.target as HTMLInputElement).value))"
        />
      </div>

      <div class="sl-box">
        <div class="sl-top">
          <span>سرعة المضخات (SPM)</span>
          <strong class="mono">{{ currentSpm }} SPM</strong>
        </div>
        <input
          type="range"
          min="0"
          max="200"
          step="4"
          :value="currentSpm"
          @input="onSpmInput(Number(($event.target as HTMLInputElement).value))"
        />
      </div>

      <div class="sl-box">
        <div class="sl-top">
          <span>الوزن (WOB)</span>
          <strong class="mono">{{ st.wob_tons.toFixed(1) }} t</strong>
        </div>
        <input v-model.number="st.wob_tons" type="range" min="0" max="35" step="0.5" />
      </div>

      <div class="sl-box">
        <div class="sl-top">
          <span>الدوران (RPM)</span>
          <strong class="mono">{{ st.rpm.toFixed(0) }} RPM</strong>
        </div>
        <input v-model.number="st.rpm" type="range" min="0" max="200" step="5" />
      </div>

      <div class="sl-box">
        <div class="sl-top">
          <span>السحب (Tripping)</span>
          <strong class="mono">{{ st.tripping_speed_m_min }} m/m</strong>
        </div>
        <input v-model.number="st.tripping_speed_m_min" type="range" min="5" max="40" step="1" />
      </div>
    </div>

    <!-- Module-Specific Action Buttons -->
    <div v-if="s3d.primaryModule === 'drilling'" class="ctrl-block ops-blk">
      <button class="op-btn ico-btn" @click="sendEvent('start_drilling')">
        <Drill :size="14" /><span>حفر (Drill)</span>
      </button>
      <button class="op-btn ico-btn" @click="sendEvent('make_connection')">
        <Wrench :size="14" /><span>تركيب أنبوب</span>
      </button>
      <button class="op-btn ico-btn" @click="replaceAssets(true, true)">
        <RefreshCw :size="14" /><span>تبديل الدقاق</span>
      </button>
      <button class="op-btn gold ico-btn" @click="sendEvent('run_casing_and_cement')">
        <Layers :size="14" /><span>إنزال التغليف والتسميت</span>
      </button>
      <button class="op-btn gold ico-btn" @click="openLotModal">
        <Activity :size="14" /><span>اختبار التسرب (LOT)</span>
      </button>
    </div>

    <div v-else class="ctrl-block ops-blk">
      <button class="op-btn ico-btn" @click="sendEvent('start_drilling')">
        <Drill :size="14" /><span>حفر</span>
      </button>
      <button class="op-btn ico-btn" @click="sendEvent('start_pooh')">
        <ArrowUp :size="14" /><span>سحب (POOH)</span>
      </button>
      <button class="op-btn gold ico-btn" @click="openLotModal">
        <Activity :size="14" /><span>اختبار LOT</span>
      </button>
      <button
        class="op-btn ico-btn"
        :class="st.bop_closed ? 'danger' : 'safe'"
        @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
      >
        <ShieldCheck :size="14" />
        <span>{{ st.bop_closed ? "فتح BOP" : "إغلاق BOP" }}</span>
      </button>
      <button class="op-btn ico-btn" @click="sendEvent('toggle_choke')">
        <Gauge :size="14" />
        <span>{{ st.choke_open ? "إغلاق الخانق" : "فتح الخانق" }}</span>
      </button>
      <button class="op-btn safe ico-btn" :disabled="!st.kick_active" @click="sendEvent('pump_kill_mud')">
        <Droplets :size="14" /><span>ضخ طين القتل</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.control-strip {
  background: var(--bg-secondary);
  border-top: 2px solid var(--border-strong);
  padding: 8px 14px;
  display: grid;
  grid-template-columns: 270px 1.55fr 1fr;
  gap: 10px;
  align-items: center;
  flex-shrink: 0;
}

@media (max-width: 1200px) {
  .control-strip {
    grid-template-columns: 1fr;
  }
}

.ctrl-block {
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

.reset-default-btn {
  width: 100%;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(245, 158, 11, 0.18));
  border: 1px solid var(--safe-emerald);
  color: #d1fae5;
  padding: 5px 8px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.71rem;
  white-space: nowrap;
  cursor: pointer;
}

.reset-default-btn:hover {
  background: rgba(16, 185, 129, 0.36);
  color: #fff;
}

.sliders-blk {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
}

@media (max-width: 1200px) {
  .sliders-blk {
    grid-template-columns: repeat(2, 1fr);
  }
}

.sl-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sl-top {
  display: flex;
  justify-content: space-between;
  font-size: 0.66rem;
  color: var(--text-secondary);
}

.sl-top strong {
  color: var(--text-primary);
}

.sl-box input[type="range"] {
  width: 100%;
  accent-color: var(--oil-gold);
  cursor: pointer;
}

.ops-blk {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.op-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 6px 9px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 600;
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
  border-color: var(--gas-red);
  background: rgba(239, 68, 68, 0.22);
  color: #fecaca;
}
</style>
