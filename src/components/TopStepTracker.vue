<script setup lang="ts">
import { computed } from "vue";
import { useSim3dStore, type WellControlScenario } from "../stores/sim3dStore";

const {
  s3d,
  st,
  currentStepIndex,
  switchPrimaryModule,
  loadWellControlScenario,
} = useSim3dStore();

const drillingSteps = [
  "1. السطحي (0–100m)",
  "2. تغليف 18-5/8\"",
  "3. المتوسط (100–1650m)",
  "4. تغليف 13-3/8\"+LOT",
  "5. الملح (1650–3200m)",
  "6. تغليف 9-5/8\"+LOT",
  "7. الكمبري (3200–3500m)",
  "8. بطانة 7\" وإتمام",
];

const wcSteps = [
  "1. الحفر",
  "2. كشف الـ Kick",
  "3. إغلاق البئر",
  "4. SIDPP / SICP",
  "5. Kill Sheet",
  "6. الدورة 1",
  "7. الدورة 2",
  "8. البئر آمن",
];

const wcScenarios: { id: WellControlScenario; label: string }[] = [
  { id: "guided_driller", label: "سيناريو 1: تدفق غازي في مكمن الكمبري (Driller's Method)" },
  { id: "guided_swab", label: "سيناريو 2: تدفق شفط أثناء السحب (Swab Kick)" },
  { id: "guided_lot", label: "سيناريو 3: اختبار التسرب وحماية الحذاء (LOT & MAASP)" },
  { id: "free_wc", label: "اختبار حر (Free Well Control Test)" },
];

const activeSteps = computed(() =>
  s3d.primaryModule === "drilling" ? drillingSteps : wcSteps
);

const progressPct = computed(() => {
  if (s3d.primaryModule === "drilling") {
    return Math.min(100, ((st.value?.tvd_m ?? 0) / 3500) * 100);
  }
  const total = s3d.killSheet?.total_circulation_strokes || 2000;
  return Math.min(100, ((s3d.totalStrokes % total) / total) * 100);
});
</script>

<template>
  <header class="top-header">
    <div class="hdr-row">
      <div class="brand">
        <span class="brand-icon">🛢️</span>
        <div>
          <h1 class="brand-title">محاكي حاسي مسعود 3D</h1>
          <p class="brand-sub ltr-inline">Hassi Messaoud 3D Drilling &amp; Well Control</p>
        </div>
      </div>

      <!-- Primary 2-Module Switcher -->
      <div class="primary-switcher">
        <button
          class="mod-tab"
          :class="{ active: s3d.primaryModule === 'drilling' }"
          @click="switchPrimaryModule('drilling')"
        >
          ⛏️ محاكاة الحفر وبناء البئر
        </button>
        <button
          class="mod-tab wc"
          :class="{ active: s3d.primaryModule === 'well_control' }"
          @click="switchPrimaryModule('well_control')"
        >
          🛡️ محاكاة السيطرة على البئر (IWCF)
        </button>
      </div>

      <div class="mode-controls">
        <select
          v-if="s3d.primaryModule === 'well_control'"
          class="mode-select"
          :value="s3d.wcScenario"
          @change="loadWellControlScenario(($event.target as HTMLSelectElement).value as WellControlScenario)"
        >
          <option v-for="sc in wcScenarios" :key="sc.id" :value="sc.id">
            {{ sc.label }}
          </option>
        </select>

        <label v-if="s3d.primaryModule === 'well_control'" class="opt-toggle">
          <input v-model="s3d.randomGeohazards" type="checkbox" />
          <span>مفاجآت جيولوجية</span>
        </label>

        <label class="opt-toggle">
          <input v-model="s3d.realisticLagTime" type="checkbox" />
          <span>تأخير الطين الواقعي</span>
        </label>
      </div>
    </div>

    <!-- Horizontal 8-Step Timeline -->
    <div class="timeline-row">
      <div class="steps-track">
        <div
          v-for="(lbl, idx) in activeSteps"
          :key="idx"
          class="step-node"
          :class="{
            done: idx < currentStepIndex,
            active: idx === currentStepIndex,
          }"
        >
          <span class="step-lbl">{{ lbl }}</span>
        </div>
      </div>

      <!-- Progress Bar (Depth in Drilling, STK in Well Control) -->
      <div class="stk-bar-wrap">
        <span class="mono stk-lbl">
          {{
            s3d.primaryModule === "drilling"
              ? `${(st?.tvd_m ?? 0).toFixed(0)} / 3,500 m`
              : `STK ${s3d.totalStrokes}`
          }}
        </span>
        <div class="stk-track">
          <div class="stk-fill" :style="{ width: `${progressPct}%` }"></div>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.top-header {
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

.hdr-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid var(--border-strong);
  display: grid;
  place-items: center;
  font-size: 1.15rem;
}

.brand-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--text-primary);
}

.brand-sub {
  font-size: 0.66rem;
  color: var(--text-secondary);
}

.primary-switcher {
  display: flex;
  gap: 6px;
  background: var(--bg-primary);
  padding: 4px;
  border-radius: 9px;
  border: 1px solid var(--border-subtle);
}

.mod-tab {
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-secondary);
  padding: 6px 14px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.mod-tab.active {
  background: rgba(245, 158, 11, 0.18);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.mod-tab.wc.active {
  background: rgba(239, 68, 68, 0.18);
  border-color: var(--gas-red);
  color: #fecaca;
}

.mode-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.mode-select {
  background: var(--bg-primary);
  border: 1px solid var(--border-strong);
  color: var(--oil-gold);
  padding: 5px 10px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
}

.opt-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  color: var(--text-secondary);
  cursor: pointer;
}

.timeline-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.steps-track {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 5px;
}

.step-node {
  background: var(--bg-primary);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 6px;
  padding: 4px 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.68rem;
  color: #cbd5e1;
}

.step-node.done {
  border-color: rgba(16, 185, 129, 0.45);
  color: var(--safe-emerald);
}

.step-node.active {
  background: rgba(245, 158, 11, 0.15);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}

.step-lbl {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stk-bar-wrap {
  width: 170px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.stk-lbl {
  font-size: 0.68rem;
  color: var(--info-cyan);
  font-weight: 700;
}

.stk-track {
  height: 6px;
  background: var(--bg-primary);
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
}

.stk-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--info-cyan), var(--oil-gold));
  transition: width 0.2s;
}
</style>
