<script setup lang="ts">
import { computed } from "vue";
import { useCampaignStore } from "../stores/campaignStore";

const {
  cState,
  isBlowout,
  togglePlayPause,
  saveCheckpoint,
  restoreCheckpoint,
  sendEvent,
  replaceAssets,
  resetToSafe,
  stepOnce,
} = useCampaignStore();

const st = computed(() => cState.campaignState);

const currentSpm = computed(() =>
  st.value ? Math.round(st.value.flow_in_lpm / 18.8) : 120
);

function onMwInput(val: number) {
  if (!st.value) return;
  cState.targetMwSg = val;
  if (!cState.lagTimeEnabled) {
    st.value.mud_weight_sg = val;
    stepOnce(0.1);
  }
}

function onSpmInput(spm: number) {
  if (!st.value) return;
  st.value.flow_in_lpm = Math.round(spm * 18.8);
  stepOnce(0.1);
}
</script>

<template>
  <section v-if="st" class="campaign-controls">
    <!-- 1. Playback, Speed & Safe Reset -->
    <div class="ctrl-group">
      <div class="grp-lbl">التحكم بالمحاكاة | Simulation</div>
      <div class="btn-row">
        <button
          class="c-btn primary"
          :disabled="isBlowout"
          @click="togglePlayPause"
        >
          {{ cState.isRunning ? "⏸ إيقاف" : "▶ تشغيل" }}
        </button>

        <div class="spd-pills">
          <button
            v-for="spd in ([1, 5, 20, 50] as const)"
            :key="spd"
            class="spd-btn mono"
            :class="{ active: cState.speedMultiplier === spd }"
            @click="cState.speedMultiplier = spd"
          >
            {{ spd }}x
          </button>
        </div>
      </div>

      <button class="reset-safe-btn" @click="resetToSafe">
        🛡️ الضبط الآمن (Reset to Default)
      </button>

      <div class="btn-row">
        <button class="c-btn" @click="saveCheckpoint">💾 حفظ (Save)</button>
        <button class="c-btn" :disabled="!cState.checkpoint" @click="restoreCheckpoint">
          ↺ استرجاع (Restore)
        </button>
      </div>
    </div>

    <!-- 2. Real Driller Sliders (MW, SPM, WOB, RPM) -->
    <div class="ctrl-group sliders-box">
      <div class="grp-hdr-row">
        <span class="grp-lbl">معاملات الحفار الحية | Driller Controls</span>
        <label class="lag-toggle">
          <input v-model="cState.lagTimeEnabled" type="checkbox" />
          <span>تأخير الكثافة (Lag Time)</span>
        </label>
      </div>

      <div class="sliders-grid">
        <div class="sl-item">
          <div class="sl-lbl">
            <span>كثافة الطين (MW)</span>
            <span class="mono">{{ (cState.lagTimeEnabled ? cState.targetMwSg : st.mud_weight_sg).toFixed(2) }} g/cm³</span>
          </div>
          <input
            type="range"
            min="0.95"
            max="2.25"
            step="0.01"
            :value="cState.lagTimeEnabled ? cState.targetMwSg : st.mud_weight_sg"
            @input="onMwInput(Number(($event.target as HTMLInputElement).value))"
          />
        </div>

        <div class="sl-item">
          <div class="sl-lbl">
            <span>سرعة المضخات (SPM)</span>
            <span class="mono">{{ currentSpm }} SPM ({{ st.flow_in_lpm.toFixed(0) }} L/m)</span>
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

        <div class="sl-item">
          <div class="sl-lbl">
            <span>الوزن على الرأس (WOB)</span>
            <span class="mono">{{ st.wob_tons.toFixed(1) }} t</span>
          </div>
          <input v-model.number="st.wob_tons" type="range" min="0" max="35" step="0.5" />
        </div>

        <div class="sl-item">
          <div class="sl-lbl">
            <span>سرعة الدوران (RPM)</span>
            <span class="mono">{{ st.rpm.toFixed(0) }} RPM</span>
          </div>
          <input v-model.number="st.rpm" type="range" min="0" max="200" step="5" />
        </div>
      </div>
    </div>

    <!-- 3. Operational & Well Control Actions (Organic Only) -->
    <div class="ctrl-group">
      <div class="grp-lbl">العمليات والتحكم بالبئر | Operations &amp; BOP</div>
      <div class="btn-row wrap">
        <button class="c-btn" @click="sendEvent('start_drilling')">⛏️ حفر</button>
        <button class="c-btn" @click="sendEvent('start_pooh')">▲ سحب (POOH)</button>
        <button class="c-btn" @click="sendEvent('start_rih')">▼ إنزال (RIH)</button>
        <button class="c-btn" @click="replaceAssets(true, false)">🔄 رأس جديد</button>
        <button class="c-btn" @click="replaceAssets(false, true)">🔧 تبديل أنبوب</button>
        <button class="c-btn gold" @click="sendEvent('run_casing_and_cement')">🧱 تغليف وتسميت</button>
        <button class="c-btn gold" @click="sendEvent('start_lot')">📈 اختبار LOT</button>
        <button
          class="c-btn"
          :class="st.bop_closed ? 'danger' : 'safe'"
          @click="sendEvent(st.bop_closed ? 'open_bop' : 'shut_in_bop')"
        >
          🛡️ {{ st.bop_closed ? "فتح BOP" : "إغلاق BOP" }}
        </button>
        <button class="c-btn" @click="sendEvent('toggle_choke')">
          🎛️ {{ st.choke_open ? "إغلاق الخانق" : "فتح الخانق" }}
        </button>
        <button class="c-btn safe" :disabled="!st.kick_active" @click="sendEvent('pump_kill_mud')">
          🧪 ضخ طين القتل
        </button>
      </div>

      <div class="trip-slider">
        <span>سرعة السحب:</span>
        <input v-model.number="st.tripping_speed_m_min" type="range" min="5" max="40" step="1" />
        <span class="mono">{{ st.tripping_speed_m_min }} m/m</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.campaign-controls {
  background: var(--bg-secondary);
  border-top: 2px solid var(--border-strong);
  padding: 10px 14px;
  display: grid;
  grid-template-columns: 235px 1.25fr 1.1fr;
  gap: 10px;
  align-items: start;
}

@media (max-width: 1250px) {
  .campaign-controls {
    grid-template-columns: 1fr;
  }
}

.ctrl-group {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 9px;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.grp-hdr-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.grp-lbl {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.lag-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.68rem;
  color: var(--text-secondary);
  cursor: pointer;
}

.sliders-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.sl-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sl-lbl {
  display: flex;
  justify-content: space-between;
  font-size: 0.68rem;
  color: var(--text-secondary);
}

.sl-lbl .mono {
  color: var(--text-primary);
  font-weight: 700;
}

.sl-item input[type="range"],
.trip-slider input[type="range"] {
  width: 100%;
  accent-color: var(--oil-gold);
  cursor: pointer;
}

.btn-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-row.wrap {
  flex-wrap: wrap;
}

.c-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 5px 8px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.71rem;
  font-weight: 600;
  cursor: pointer;
}

.c-btn:hover:not(:disabled) {
  border-color: var(--oil-gold);
}

.c-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.c-btn.primary {
  background: var(--oil-gold);
  color: #0b1120;
  border-color: var(--oil-gold);
  font-weight: 700;
}

.reset-safe-btn {
  width: 100%;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(6, 182, 212, 0.16));
  border: 1px solid var(--safe-emerald);
  color: #a7f3d0;
  padding: 7px 10px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.reset-safe-btn:hover {
  background: rgba(16, 185, 129, 0.32);
  color: #fff;
}

.c-btn.gold {
  border-color: rgba(245, 158, 11, 0.45);
  color: var(--oil-gold);
}

.c-btn.safe {
  border-color: rgba(16, 185, 129, 0.5);
  color: var(--safe-emerald);
}

.c-btn.danger {
  border-color: rgba(239, 68, 68, 0.55);
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.16);
}

.spd-pills {
  display: flex;
  gap: 3px;
}

.spd-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 4px 6px;
  border-radius: 5px;
  font-size: 0.68rem;
  cursor: pointer;
}

.spd-btn.active {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}

.trip-slider {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.69rem;
  color: var(--text-secondary);
}

.trip-slider input[type="range"] {
  flex: 1;
}
</style>
