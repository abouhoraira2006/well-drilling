<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

const { state, currentFormation, totalSpm, openEquipmentDrawer } =
  useSimulatorStore();

const flowPhase = ref(0);
const bitRot = ref(0);
let animId: number | null = null;
let lastTs = 0;

function tick(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  if (totalSpm.value > 0) {
    flowPhase.value = (flowPhase.value + (totalSpm.value / 60) * 38 * dt) % 1000;
  }
  if (state.params.rpm > 0) {
    bitRot.value = (bitRot.value + state.params.rpm * 3.5 * dt) % 360;
  }

  animId = requestAnimationFrame(tick);
}

const bitDepthPct = computed(() =>
  Math.min(100, Math.max(0, (state.params.tvd_m / 3500) * 100))
);

const formationColor = computed(() => currentFormation.value?.color_hex ?? "#B45309");

// Animated cuttings & gas bubbles in the magnified annulus
const annulusParticles = computed(() => {
  const list = [];
  for (let i = 0; i < 10; i++) {
    const prog = ((i / 10) + flowPhase.value * 0.008) % 1;
    const y = 210 - prog * 195;
    const side = i % 2 === 0 ? -1 : 1;
    const x = 92 + side * (24 + (i % 3) * 6);
    const isGas = state.scada.kickActive && i % 2 === 1;
    list.push({
      x,
      y,
      r: isGas ? 3.5 + prog * 3.5 : 2.6,
      color: isGas ? "#ef4444" : "#f59e0b",
    });
  }
  return list;
});

onMounted(() => {
  animId = requestAnimationFrame(tick);
});

onBeforeUnmount(() => {
  if (animId !== null) cancelAnimationFrame(animId);
});
</script>

<template>
  <section class="viewport-card">
    <header class="vp-header">
      <span>3. البئر ورأس الحفر (Wellbore &amp; Bit Zoom)</span>
      <span class="mono vp-tvd">{{ state.params.tvd_m.toFixed(0) }} m TVD</span>
    </header>

    <div class="wb-grid">
      <!-- LEFT STRIP: Hassi Messaoud Strata & Casing Shoes (0 - 3,500m) -->
      <div class="strata-strip">
        <div
          v-for="f in state.formations"
          :key="f.id"
          class="strata-band"
          :style="{
            height: `${((f.bottom_m - f.top_m) / 3500) * 100}%`,
            backgroundColor: f.color_hex + '33',
            borderBottomColor: f.color_hex + '66',
          }"
          :title="`${f.name_ar} (${f.top_m}–${f.bottom_m}m)`"
        >
          <span class="st-name">{{ f.name_ar }}</span>
          <span class="st-m mono">{{ f.bottom_m }}m</span>
        </div>

        <!-- Casing Shoes Markers -->
        <div class="casing-shoe" style="top: 2.85%" title="18-5/8&quot; Conductor (100m)">18-5/8"</div>
        <div class="casing-shoe" style="top: 47.1%" title="13-3/8&quot; Surface (1,650m)">13-3/8"</div>
        <div class="casing-shoe" style="top: 91.4%" title="9-5/8&quot; Interm. (3,200m)">9-5/8"</div>

        <!-- Live Bit Position Indicator -->
        <div class="bit-marker" :style="{ top: `${bitDepthPct}%` }">
          <span class="bit-dot"></span>
          <span class="mono">BIT</span>
        </div>
      </div>

      <!-- RIGHT PANEL: Magnified Downhole Bit & Rock Cutaway -->
      <div class="bit-zoom-box">
        <svg viewBox="0 0 184 250" class="bit-svg">
          <defs>
            <linearGradient id="collarGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#334155" />
              <stop offset="50%" stop-color="#94a3b8" />
              <stop offset="100%" stop-color="#334155" />
            </linearGradient>
          </defs>

          <!-- Surrounding Rock Formation Walls -->
          <rect x="0" y="0" width="184" height="250" :fill="formationColor" opacity="0.22" />
          <!-- Borehole Cavities -->
          <rect x="46" y="0" width="92" height="214" fill="#070b14" />
          <!-- Jagged Rock Bottom -->
          <polygon
            points="0,214 46,214 60,218 92,213 124,218 138,214 184,214 184,250 0,250"
            :fill="formationColor"
            opacity="0.55"
          />

          <!-- Drill Collars & Stabilizer (Clickable) -->
          <g class="clickable" @click="openEquipmentDrawer('drill_collars')">
            <rect x="76" y="0" width="32" height="145" fill="url(#collarGrad)" stroke="#64748b" />
            <!-- Stabilizer Blades -->
            <rect x="64" y="62" width="12" height="36" rx="2" fill="#475569" stroke="#cbd5e1" stroke-width="0.8" />
            <rect x="108" y="62" width="12" height="36" rx="2" fill="#475569" stroke="#cbd5e1" stroke-width="0.8" />
            <!-- Internal Mud Flow Channel -->
            <line
              x1="92"
              y1="0"
              x2="92"
              y2="165"
              stroke="#06b6d4"
              stroke-width="6"
              stroke-dasharray="8 6"
              :stroke-dashoffset="-flowPhase * 2"
            />
          </g>

          <!-- Magnified Drill Bit (PDC or Tri-Cone) -->
          <g class="clickable" @click="openEquipmentDrawer('drill_bits')">
            <!-- Bit Shank -->
            <rect x="74" y="145" width="36" height="16" fill="#475569" stroke="#94a3b8" />

            <!-- PDC Bit Cutaway -->
            <template v-if="state.params.bit_type === 'pdc'">
              <path d="M58 161 L126 161 L132 198 Q92 216 52 198 Z" fill="#b45309" stroke="#f59e0b" stroke-width="1.5" />
              <!-- Diamond Cutters -->
              <circle
                v-for="cx in [64, 78, 92, 106, 120]"
                :key="cx"
                :cx="cx + Math.sin((bitRot * Math.PI) / 180) * 2.5"
                :cy="cx === 92 ? 205 : cx === 78 || cx === 106 ? 201 : 194"
                r="4"
                fill="#e2e8f0"
                stroke="#0b1120"
              />
            </template>

            <!-- Tri-Cone Bit Cutaway -->
            <template v-else>
              <polygon points="62,161 90,161 84,208 54,196" fill="#64748b" stroke="#cbd5e1" stroke-width="1.2" />
              <polygon points="122,161 94,161 100,208 130,196" fill="#64748b" stroke="#cbd5e1" stroke-width="1.2" />
              <circle cx="72" cy="192" r="5" fill="#f59e0b" />
              <circle cx="112" cy="192" r="5" fill="#f59e0b" />
            </template>

            <!-- High-Velocity Mud Jets -->
            <g v-if="totalSpm > 0">
              <line
                x1="76"
                y1="200"
                x2="58"
                y2="213"
                stroke="#06b6d4"
                stroke-width="2.5"
                stroke-dasharray="4 3"
                :stroke-dashoffset="-flowPhase"
              />
              <line
                x1="108"
                y1="200"
                x2="126"
                y2="213"
                stroke="#06b6d4"
                stroke-width="2.5"
                stroke-dasharray="4 3"
                :stroke-dashoffset="-flowPhase"
              />
            </g>
          </g>

          <!-- Rising Cuttings & Expanding Gas Bubbles in Annulus -->
          <circle
            v-for="(p, idx) in annulusParticles"
            :key="idx"
            :cx="p.x"
            :cy="p.y"
            :r="p.r"
            :fill="p.color"
          />

          <text x="92" y="236" fill="#f8fafc" font-size="8" font-weight="bold" text-anchor="middle">
            {{ currentFormation?.name_ar ?? "الكمبري" }}
          </text>
        </svg>
      </div>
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

.vp-tvd {
  font-size: 0.72rem;
  color: var(--info-cyan);
}

.wb-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 148px 1fr;
  background: #080e1c;
  min-height: 230px;
}

.strata-strip {
  position: relative;
  border-left: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.strata-band {
  width: 100%;
  border-bottom: 1px solid;
  padding: 2px 6px 2px 36px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  font-size: 0.59rem;
  color: var(--text-primary);
  overflow: hidden;
}

.st-name {
  white-space: normal;
  line-height: 1.15;
}

.st-m {
  font-size: 0.56rem;
  color: var(--text-secondary);
}

.casing-shoe {
  position: absolute;
  left: 2px;
  font-size: 0.55rem;
  font-family: var(--font-mono);
  background: rgba(11, 17, 32, 0.85);
  color: var(--oil-gold);
  padding: 0 3px;
  border-radius: 3px;
  transform: translateY(-50%);
}

.bit-marker {
  position: absolute;
  left: 2px;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 3px;
  background: rgba(234, 88, 12, 0.94);
  color: #fff;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 0.58rem;
  font-weight: 700;
  z-index: 3;
}

.bit-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #fff;
}

.bit-zoom-box {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #070b14;
}

.bit-svg {
  width: 100%;
  height: 100%;
  max-height: 280px;
  display: block;
}

.clickable {
  cursor: pointer;
}

.clickable:hover {
  filter: drop-shadow(0 0 4px rgba(245, 158, 11, 0.75));
}
</style>
