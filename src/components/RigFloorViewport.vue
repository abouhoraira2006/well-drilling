<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

const {
  state,
  openEquipmentDrawer,
  refreshTelemetry,
  syncPumpsToFlowRate,
} = useSimulatorStore();

const stepLabels: Record<number, { ar: string; en: string }> = {
  0: { ar: "حفر مستمر", en: "Normal Drilling" },
  1: { ar: "1. إيقاف الحفر ورفع الوصلة", en: "1. Stop Drilling & Pull Up Tool Joint" },
  2: { ar: "2. إنزال الأسافين (Set Slips)", en: "2. Set Power Slips in Rotary Bowl" },
  3: { ar: "3. فك الوصلة (Break Out)", en: "3. Iron Roughneck Break-Out" },
  4: { ar: "4. التقاط أنبوب جديد (9.5 م)", en: "4. Pick Up 9.5m Joint from Mousehole" },
  5: { ar: "5. ربط وعزم الوصلة (Make Up)", en: "5. Spin & Apply Make-Up Torque" },
  6: { ar: "6. سحب الأسافين واستئناف الحفر", en: "6. Pull Slips & Resume Drilling" },
};

// Animation state (60 FPS interpolation)
const rotationAngle = ref(0);
const tdsY = ref(68); // 68 = drilling low, 28 = elevated
const roughneckX = ref(0); // 0 = retracted (right), 1 = extended to pipe center
const slipsDepth = ref(0); // 0 = lifted out, 1 = seated in rotary bowl
const newJointY = ref(0); // 0 = in mousehole, 1 = lifted & stabbed
const makeUpTorqueFlash = ref(false);

let animId: number | null = null;
let lastTs = 0;
let stepTimer: number | null = null;

// Targets based on connectionStep (0..6)
const targetTdsY = computed(() => {
  switch (state.scada.connectionStep) {
    case 1:
    case 2:
    case 3:
      return 52;
    case 4:
      return 26; // Elevated to pick up new 9.5m joint
    case 5:
      return 48;
    case 6:
      return 64;
    default:
      return state.scada.drawworksMode === "raise" ? 42 : 68;
  }
});

const targetSlips = computed(() =>
  state.scada.slipsSet ||
  (state.scada.connectionStep >= 2 && state.scada.connectionStep <= 5)
    ? 1
    : 0
);

const targetRoughneck = computed(() =>
  state.scada.connectionStep === 3 || state.scada.connectionStep === 5 ? 1 : 0
);

const targetNewJoint = computed(() =>
  state.scada.connectionStep === 4 ? 1 : 0
);

// Run the 6-step Make a Connection sequence when connectionStep is set to 1
let savedRpm = 110;
let savedWob = 14;
let savedPump1 = true;
let savedPump2 = true;

function clearConnTimer() {
  if (stepTimer !== null) {
    window.clearTimeout(stepTimer);
    stepTimer = null;
  }
}

function advanceConnectionSequence(step: number) {
  clearConnTimer();
  state.scada.connectionStep = step;

  if (step === 1) {
    // Save current drilling params & ramp down
    savedRpm = state.params.rpm || 110;
    savedWob = state.params.wob_tons || 14;
    savedPump1 = state.scada.pump1On;
    savedPump2 = state.scada.pump2On;

    state.params.rpm = 0;
    state.params.wob_tons = 0;
    state.scada.pump1On = false;
    state.scada.pump2On = false;
    syncPumpsToFlowRate();

    stepTimer = window.setTimeout(() => advanceConnectionSequence(2), 1400);
  } else if (step === 2) {
    state.scada.slipsSet = true;
    stepTimer = window.setTimeout(() => advanceConnectionSequence(3), 1300);
  } else if (step === 3) {
    stepTimer = window.setTimeout(() => advanceConnectionSequence(4), 1600);
  } else if (step === 4) {
    stepTimer = window.setTimeout(() => advanceConnectionSequence(5), 1700);
  } else if (step === 5) {
    makeUpTorqueFlash.value = true;
    stepTimer = window.setTimeout(() => {
      makeUpTorqueFlash.value = false;
      advanceConnectionSequence(6);
    }, 1600);
  } else if (step === 6) {
    state.scada.slipsSet = false;
    state.params.tvd_m = Math.min(3500, Math.round((state.params.tvd_m + 9.5) * 10) / 10);
    state.params.rpm = savedRpm;
    state.params.wob_tons = savedWob;
    state.scada.pump1On = savedPump1;
    state.scada.pump2On = savedPump2;
    syncPumpsToFlowRate();
    refreshTelemetry();

    stepTimer = window.setTimeout(() => {
      state.scada.connectionStep = 0;
    }, 1100);
  }
}

watch(
  () => state.scada.connectionStep,
  (val, oldVal) => {
    if (val === 1 && oldVal === 0) {
      advanceConnectionSequence(1);
    }
  }
);

function tick(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  // Rotate Rotary Table & Top Drive Quill synced to live RPM
  const rpm = state.params.rpm;
  if (rpm > 0) {
    rotationAngle.value = (rotationAngle.value + rpm * 3.2 * dt) % 360;
  }

  // Smooth mechanical interpolation
  const lerp = (cur: number, tgt: number, speed: number) =>
    cur + (tgt - cur) * Math.min(1, dt * speed);

  tdsY.value = lerp(tdsY.value, targetTdsY.value, 5.5);
  slipsDepth.value = lerp(slipsDepth.value, targetSlips.value, 7.0);
  roughneckX.value = lerp(roughneckX.value, targetRoughneck.value, 6.0);
  newJointY.value = lerp(newJointY.value, targetNewJoint.value, 5.0);

  animId = requestAnimationFrame(tick);
}

const currentStepInfo = computed(
  () => stepLabels[state.scada.connectionStep] ?? stepLabels[0]
);

onMounted(() => {
  animId = requestAnimationFrame(tick);
});

onBeforeUnmount(() => {
  if (animId !== null) cancelAnimationFrame(animId);
  clearConnTimer();
});
</script>

<template>
  <section class="viewport-card">
    <header class="vp-header">
      <div class="vp-title-grp">
        <span>1. أرضية الحفر (Rig Floor Close-Up)</span>
        <span class="step-pill" :class="{ active: state.scada.connectionStep > 0 }">
          {{ currentStepInfo.ar }}
        </span>
      </div>
      <span class="mono vp-rpm">{{ state.params.rpm }} RPM</span>
    </header>

    <div class="svg-stage">
      <svg viewBox="36 8 348 258" class="rig-floor-svg">
        <defs>
          <!-- Steel & Industrial Gradients -->
          <linearGradient id="steelDark" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="50%" stop-color="#475569" />
            <stop offset="100%" stop-color="#1e293b" />
          </linearGradient>
          <linearGradient id="pipeSteel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#334155" />
            <stop offset="35%" stop-color="#94a3b8" />
            <stop offset="65%" stop-color="#cbd5e1" />
            <stop offset="100%" stop-color="#334155" />
          </linearGradient>
          <linearGradient id="orangeHousing" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f97316" />
            <stop offset="100%" stop-color="#9a3412" />
          </linearGradient>
          <linearGradient id="goldAccent" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fbbf24" />
            <stop offset="100%" stop-color="#b45309" />
          </linearGradient>
        </defs>

        <!-- Background Mast & Guide Rails + Subtle Steel Derrick Lattice/Truss -->
        <rect x="36" y="8" width="348" height="258" fill="#080e1c" />
        <!-- Outer Derrick Truss Frame -->
        <g stroke="#1e293b" stroke-width="1.6" opacity="0.65">
          <line x1="120" y1="232" x2="152" y2="8" />
          <line x1="300" y1="232" x2="268" y2="8" />
          <line x1="126" y1="190" x2="294" y2="190" />
          <line x1="133" y1="140" x2="287" y2="140" />
          <line x1="140" y1="90" x2="280" y2="90" />
          <line x1="147" y1="40" x2="273" y2="40" />
          <!-- X-bracing -->
          <line x1="126" y1="190" x2="287" y2="140" stroke-width="1" opacity="0.55" />
          <line x1="294" y1="190" x2="133" y2="140" stroke-width="1" opacity="0.55" />
          <line x1="133" y1="140" x2="280" y2="90" stroke-width="1" opacity="0.55" />
          <line x1="287" y1="140" x2="140" y2="90" stroke-width="1" opacity="0.55" />
          <line x1="140" y1="90" x2="273" y2="40" stroke-width="1" opacity="0.55" />
          <line x1="280" y1="90" x2="147" y2="40" stroke-width="1" opacity="0.55" />
        </g>
        <!-- Guide Rails -->
        <line x1="168" y1="8" x2="168" y2="232" stroke="#334155" stroke-width="4.5" />
        <line x1="252" y1="8" x2="252" y2="232" stroke="#334155" stroke-width="4.5" />

        <!-- Mousehole (Left) with Fresh 9.5m Drill Pipe Joint -->
        <g transform="translate(52, 165)">
          <rect x="0" y="65" width="22" height="45" fill="#0f172a" stroke="#475569" stroke-width="2" />
          <text x="11" y="104" fill="#64748b" font-size="7" text-anchor="middle">MOUSEHOLE</text>
          <!-- Fresh Joint rising during Step 4 -->
          <g :transform="`translate(${newJointY * 147}, ${-newJointY * 62})`">
            <rect x="5" y="-12" width="12" height="80" fill="url(#pipeSteel)" stroke="#1e293b" stroke-width="0.8" />
            <rect x="3" y="-16" width="16" height="8" rx="1" fill="#64748b" />
          </g>
        </g>

        <!-- Lower Drill String (below Rotary Table) -->
        <rect x="202" y="230" width="16" height="45" fill="url(#pipeSteel)" />

        <!-- Active Drill Pipe & Tool Joint (from TDS down into Rotary Table) -->
        <g class="clickable-eq" @click="openEquipmentDrawer('drill_pipe')">
          <rect
            x="202"
            :y="tdsY + 46"
            width="16"
            :height="230 - (tdsY + 46)"
            fill="url(#pipeSteel)"
          />
          <!-- Tool Joint Collar (box/pin) -->
          <rect
            x="198"
            y="188"
            width="24"
            height="18"
            rx="2"
            fill="#475569"
            stroke="#94a3b8"
            stroke-width="1"
          />
          <!-- Animated Rotation Stripes on Pipe -->
          <line
            v-if="state.params.rpm > 0"
            :x1="202 + ((rotationAngle / 360) * 16)"
            :y1="tdsY + 50"
            :x2="202 + ((rotationAngle / 360) * 16)"
            y2="225"
            stroke="#f59e0b"
            stroke-width="1.4"
            opacity="0.7"
          />
        </g>

        <!-- TOP DRIVE (TDS-11SA) & Traveling Block Assembly -->
        <g
          class="clickable-eq"
          :transform="`translate(0, ${tdsY - 68})`"
          @click="openEquipmentDrawer('top_drive')"
        >
          <!-- Traveling Block Links -->
          <rect x="190" y="18" width="40" height="18" rx="3" fill="url(#steelDark)" stroke="#64748b" />
          <line x1="196" y1="36" x2="196" y2="54" stroke="#cbd5e1" stroke-width="3" />
          <line x1="224" y1="36" x2="224" y2="54" stroke="#cbd5e1" stroke-width="3" />

          <!-- Mud Gooseneck Hose -->
          <path d="M148 56 Q168 35 190 56" fill="none" stroke="#06b6d4" stroke-width="4.5" />

          <!-- TDS Main Motor Housing -->
          <rect x="182" y="52" width="56" height="46" rx="5" fill="url(#orangeHousing)" stroke="#fed7aa" stroke-width="1.3" />
          <rect x="191" y="60" width="38" height="16" rx="2" fill="#0b1120" />
          <text x="210" y="71" fill="#f59e0b" font-size="8" font-weight="bold" text-anchor="middle">TDS-11SA</text>

          <!-- IBOP & Rotating Quill -->
          <rect x="200" y="98" width="20" height="14" fill="url(#goldAccent)" stroke="#78350f" />
        </g>

        <!-- RIG FLOOR STEEL DECK -->
        <rect x="0" y="232" width="420" height="43" fill="#111827" stroke="#334155" stroke-width="2" />
        <!-- Deck Bolts -->
        <circle cx="30" cy="242" r="2.2" fill="#64748b" />
        <circle cx="110" cy="242" r="2.2" fill="#64748b" />
        <circle cx="310" cy="242" r="2.2" fill="#64748b" />
        <circle cx="390" cy="242" r="2.2" fill="#64748b" />

        <!-- ROTARY TABLE (Table de Rotation) -->
        <g transform="translate(150, 222)">
          <!-- Heavy Outer Steel Housing -->
          <rect x="0" y="6" width="120" height="22" rx="3" fill="url(#steelDark)" stroke="#94a3b8" stroke-width="1.5" />
          <!-- Rotating Master Bushing -->
          <rect x="22" y="2" width="76" height="10" rx="2" fill="#334155" stroke="#cbd5e1" stroke-width="1" />
          <!-- Rotating Bushing Indicator Marks -->
          <rect
            :x="26 + ((rotationAngle / 360) * 60)"
            y="3"
            width="8"
            height="8"
            rx="1"
            fill="#f59e0b"
          />
          <text x="60" y="23" fill="#cbd5e1" font-size="7.5" font-weight="bold" text-anchor="middle">
            ROTARY TABLE
          </text>
        </g>

        <!-- POWER SLIPS (الأسافين) -->
        <g :transform="`translate(0, ${-14 + slipsDepth * 14})`">
          <!-- Left Slip Wedge -->
          <polygon points="184,218 201,218 201,232 190,232" fill="#ea580c" stroke="#fed7aa" stroke-width="1" />
          <line x1="184" y1="218" x2="176" y2="208" stroke="#cbd5e1" stroke-width="2.5" />
          <!-- Right Slip Wedge -->
          <polygon points="236,218 219,218 219,232 230,232" fill="#ea580c" stroke="#fed7aa" stroke-width="1" />
          <line x1="236" y1="218" x2="244" y2="208" stroke="#cbd5e1" stroke-width="2.5" />
        </g>

        <!-- IRON ROUGHNECK (فكاش الأنابيب الآلي) on Right Sliding Track -->
        <g :transform="`translate(${328 - roughneckX * 92}, 152)`">
          <!-- Base Pedestal & Hydraulic Slide -->
          <rect x="35" y="45" width="38" height="35" rx="3" fill="url(#steelDark)" stroke="#64748b" />
          <rect x="10" y="54" width="30" height="10" fill="#94a3b8" />
          <!-- Spinning Wrench & Torque Jaws -->
          <rect x="-12" y="24" width="38" height="32" rx="4" fill="url(#orangeHousing)" stroke="#fed7aa" stroke-width="1.2" />
          <rect x="-18" y="32" width="12" height="16" rx="2" fill="#f59e0b" />
          <text x="7" y="43" fill="#0b1120" font-size="6.5" font-weight="bold" text-anchor="middle">ROUGHNECK</text>
        </g>

        <!-- Make-Up Torque Spike Badge -->
        <g v-if="makeUpTorqueFlash">
          <rect x="242" y="164" width="112" height="22" rx="5" fill="rgba(245,158,11,0.92)" />
          <text x="298" y="178" fill="#0b1120" font-size="9" font-weight="bold" text-anchor="middle">
            TORQUE: 32.5 kN·m ✓
          </text>
        </g>
      </svg>
    </div>
  </section>
</template>

<style scoped>
.viewport-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.vp-header {
  background: var(--bg-panel);
  border-bottom: 1px solid var(--border-subtle);
  padding: 7px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.vp-title-grp {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-pill {
  font-size: 0.68rem;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-primary);
  color: var(--text-secondary);
  border: 1px solid var(--border-subtle);
}

.step-pill.active {
  background: rgba(6, 182, 212, 0.18);
  border-color: var(--info-cyan);
  color: var(--info-cyan);
}

.vp-rpm {
  font-size: 0.74rem;
  color: var(--safe-emerald);
}

.svg-stage {
  flex: 1;
  background: #080e1c;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 230px;
}

.rig-floor-svg {
  width: 100%;
  height: 100%;
  max-height: 310px;
  display: block;
}

.clickable-eq {
  cursor: pointer;
}

.clickable-eq:hover {
  filter: drop-shadow(0 0 5px rgba(245, 158, 11, 0.75));
}
</style>
