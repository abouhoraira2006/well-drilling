<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useCampaignStore } from "../stores/campaignStore";
import { useSimulatorStore } from "../stores/simulatorStore";

import rigFloorImg from "../assets/rig/rig-floor.png";
import bopStackImg from "../assets/rig/bop-stack.png";
import mudPumpImg from "../assets/rig/mud-pump.png";
import shaleShakerImg from "../assets/rig/shale-shaker.png";
import mudPitsImg from "../assets/rig/mud-pits.png";
import pdcBitImg from "../assets/rig/pdc-bit.png";
import chokeManifoldImg from "../assets/rig/choke-manifold.png";

const { cState, isBlowout } = useCampaignStore();
const { state: simState, openEquipmentDrawer } = useSimulatorStore();

const st = computed(() => cState.campaignState);
const out = computed(() => cState.lastOutput);

const animPhase = ref(0);
let animId: number | null = null;
let lastTs = 0;

function tick(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  const flowSpeed = st.value && st.value.flow_in_lpm > 100 ? 1 : 0.1;
  animPhase.value = (animPhase.value + dt * 48 * flowSpeed) % 1000;
  animId = requestAnimationFrame(tick);
}

// Wellbore vertical coordinates in SVG (y: 235 to 450)
const wellTopY = 235;
const wellHeight = 215;
const depthToY = (m: number) => wellTopY + (Math.min(3500, Math.max(0, m)) / 3500) * wellHeight;

const bitY = computed(() => depthToY(st.value?.bit_depth_m ?? 50));
const bottomHoleY = computed(() => depthToY(st.value?.tvd_m ?? 50));

// Rising gas bubbles in annulus when kick_active
const gasBubbles = computed(() => {
  if (!st.value?.kick_active) return [];
  const topY = depthToY(st.value.gas_top_depth_m);
  const list = [];
  for (let i = 0; i < 10; i++) {
    const p = ((i / 10) + animPhase.value * 0.004) % 1;
    const y = bottomHoleY.value - p * Math.max(20, bottomHoleY.value - topY);
    const x = 350 + (i % 2 === 0 ? -16 : 16);
    list.push({ x, y, r: 3 + (1 - p) * 3.8 });
  }
  return list;
});

// Animated mud cuttings particles in annulus
const cuttingsParticles = computed(() => {
  if (!st.value || st.value.bop_closed || st.value.flow_out_lpm < 100) return [];
  const list = [];
  for (let i = 0; i < 12; i++) {
    const p = ((i / 12) + animPhase.value * 0.006) % 1;
    const y = bottomHoleY.value - p * Math.max(15, bottomHoleY.value - wellTopY);
    const x = 350 + (i % 2 === 0 ? -20 : 20);
    list.push({ x, y });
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
  <div class="loop-canvas-container">
    <!-- 1. ANIMATED SVG PIPING, STRATA & WELLBORE LAYER -->
    <svg
      v-if="st"
      viewBox="0 0 760 460"
      class="overlay-svg"
      direction="ltr"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="pipeMetal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#1e293b" />
          <stop offset="50%" stop-color="#64748b" />
          <stop offset="100%" stop-color="#1e293b" />
        </linearGradient>
      </defs>

      <rect width="760" height="460" fill="#0b1120" />

      <!-- ===== CLOSED-LOOP HYDRAULIC PIPING ===== -->
      <!-- Mud Pits (Right) -> Triplex Mud Pump -->
      <path d="M585 142 L515 142" fill="none" stroke="#1e293b" stroke-width="8" />
      <path
        d="M585 142 L515 142"
        fill="none"
        stroke="#38bdf8"
        stroke-width="3"
        stroke-dasharray="7 6"
        :stroke-dashoffset="animPhase"
      />

      <!-- Mud Pump -> Standpipe -> Rig Floor Top Drive -->
      <path d="M470 96 L470 32 L380 32 L380 58" fill="none" stroke="#1e293b" stroke-width="7" />
      <path
        d="M470 96 L470 32 L380 32 L380 58"
        fill="none"
        stroke="#06b6d4"
        stroke-width="3"
        stroke-dasharray="8 5"
        :stroke-dashoffset="-animPhase * 1.4"
      />

      <!-- BOP -> Shale Shaker (Flow Line) -->
      <path
        v-if="!(st.bop_closed && st.choke_open)"
        d="M340 198 L225 198 L225 145"
        fill="none"
        stroke="#78350f"
        stroke-width="7"
      />
      <path
        v-if="!(st.bop_closed && st.choke_open) && st.flow_out_lpm > 50"
        d="M340 198 L225 198 L225 145"
        fill="none"
        :stroke="st.kick_active ? '#ef4444' : '#f59e0b'"
        stroke-width="3"
        stroke-dasharray="7 5"
        :stroke-dashoffset="-animPhase * 1.3"
      />

      <!-- Choke Manifold Route (when BOP closed & Choke open) -->
      <g class="clickable" @click="openEquipmentDrawer('choke_manifold')">
        <path
          d="M340 214 L250 214 L250 228 L152 228 L152 152"
          fill="none"
          :stroke="st.bop_closed && st.choke_open ? '#f59e0b' : '#334155'"
          stroke-width="4"
        />
        <image
          :href="chokeManifoldImg"
          x="170"
          y="188"
          width="88"
          height="62"
          style="mix-blend-mode: lighten;"
          :class="{ 'pulse-active': st.bop_closed && st.choke_open }"
        />
      </g>

      <!-- Shale Shaker -> Active Mud Pits -->
      <path d="M165 82 L165 18 L660 18 L660 95" fill="none" stroke="#0f766e" stroke-width="6" />
      <path
        d="M165 82 L165 18 L660 18 L660 95"
        fill="none"
        stroke="#10b981"
        stroke-width="2.5"
        stroke-dasharray="7 5"
        :stroke-dashoffset="-animPhase * 1.1"
      />

      <!-- ===== 6 GENERATED PNG INDUSTRIAL EQUIPMENT ASSETS ===== -->
      <!-- 1. Shale Shaker (Top Left) -->
      <g
        class="clickable"
        :class="{ 'shaker-vib': st.flow_out_lpm > 100 && !st.bop_closed }"
        @click="openEquipmentDrawer('shale_shaker')"
      >
        <image
          :href="shaleShakerImg"
          x="70"
          y="58"
          width="165"
          height="112"
          style="mix-blend-mode: lighten;"
        />
        <text x="152" y="176" fill="#f59e0b" font-size="8.5" font-weight="bold" text-anchor="middle">
          SHALE SHAKER • Out {{ st.flow_out_lpm.toFixed(0) }} L/m
        </text>
      </g>

      <!-- 2. Rig Floor & Top Drive (Center Top) -->
      <g class="clickable" @click="openEquipmentDrawer('rig_floor')">
        <image
          :href="rigFloorImg"
          x="295"
          y="38"
          width="170"
          height="136"
          style="mix-blend-mode: lighten;"
          @click.stop="openEquipmentDrawer('top_drive')"
        />
      </g>

      <!-- 3. 10,000 psi BOP Stack (Below Rig Floor) -->
      <g class="clickable" @click="openEquipmentDrawer('annular_preventer')">
        <image
          :href="bopStackImg"
          x="332"
          y="168"
          width="96"
          height="70"
          style="mix-blend-mode: lighten;"
        />
        <rect
          x="336"
          y="170"
          width="88"
          height="65"
          rx="4"
          fill="none"
          :stroke="st.bop_closed ? '#ef4444' : 'transparent'"
          stroke-width="2"
        />
      </g>

      <!-- 4. Triplex Mud Pump (Right-Center) -->
      <g
        class="clickable"
        :class="{ 'pump-pulse': st.flow_in_lpm > 100 }"
        @click="openEquipmentDrawer('mud_pumps')"
      >
        <image
          :href="mudPumpImg"
          x="430"
          y="78"
          width="135"
          height="95"
          style="mix-blend-mode: lighten;"
        />
        <text x="497" y="180" fill="#06b6d4" font-size="8.5" font-weight="bold" text-anchor="middle">
          MUD PUMP • {{ out?.hydraulics.standpipe_pressure_bar.toFixed(0) ?? 0 }} bar
        </text>
      </g>

      <!-- 5. Active Mud Pits (Far Right) -->
      <g class="clickable" @click="openEquipmentDrawer('active_mud_pits')">
        <image
          :href="mudPitsImg"
          x="580"
          y="78"
          width="165"
          height="105"
          style="mix-blend-mode: lighten;"
        />
        <text x="662" y="190" fill="#10b981" font-size="8.5" font-weight="bold" text-anchor="middle">
          MUD PITS • Gain {{ st.pit_gain_m3 >= 0 ? "+" : "" }}{{ st.pit_gain_m3.toFixed(2) }} m³
        </text>
      </g>

      <!-- ===== WELLBORE & HASSI MESSAOUD STRATA (0 - 3,500m) ===== -->
      <!-- Geological Formations -->
      <g v-for="f in simState.formations" :key="f.id">
        <rect
          x="260"
          :y="depthToY(f.top_m)"
          width="240"
          :height="depthToY(f.bottom_m) - depthToY(f.top_m)"
          :fill="f.color_hex"
          opacity="0.22"
        />
        <line
          x1="260"
          :y1="depthToY(f.top_m)"
          x2="500"
          :y2="depthToY(f.top_m)"
          stroke="rgba(148,163,184,0.25)"
          stroke-width="0.8"
        />
        <text
          x="494"
          :y="depthToY(f.top_m) + (depthToY(f.bottom_m) - depthToY(f.top_m)) / 2 + 3"
          fill="#cbd5e1"
          font-size="7.5"
          text-anchor="end"
        >
          {{ f.name_ar }}
        </text>
      </g>

      <!-- Open Borehole & Casing Strings -->
      <rect x="348" :y="wellTopY" width="64" :height="Math.max(10, bottomHoleY - wellTopY)" fill="#050914" />
      <!-- Casing Shoes -->
      <line v-if="st.last_casing_shoe_m >= 100" x1="346" :y1="wellTopY" x2="346" :y2="depthToY(100)" stroke="#94a3b8" stroke-width="3" />
      <line v-if="st.last_casing_shoe_m >= 100" x1="414" :y1="wellTopY" x2="414" :y2="depthToY(100)" stroke="#94a3b8" stroke-width="3" />
      <line v-if="st.last_casing_shoe_m >= 1650" x1="350" :y1="wellTopY" x2="350" :y2="depthToY(1650)" stroke="#cbd5e1" stroke-width="2.5" />
      <line v-if="st.last_casing_shoe_m >= 1650" x1="410" :y1="wellTopY" x2="410" :y2="depthToY(1650)" stroke="#cbd5e1" stroke-width="2.5" />
      <line v-if="st.last_casing_shoe_m >= 3200" x1="354" :y1="wellTopY" x2="354" :y2="depthToY(3200)" stroke="#f59e0b" stroke-width="2.5" />
      <line v-if="st.last_casing_shoe_m >= 3200" x1="406" :y1="wellTopY" x2="406" :y2="depthToY(3200)" stroke="#f59e0b" stroke-width="2.5" />

      <!-- Drill String -->
      <g class="clickable" @click="openEquipmentDrawer('drill_pipe')">
        <rect x="374" y="150" width="12" :height="Math.max(20, bitY - 150)" fill="url(#pipeMetal)" />
        <line
          x1="380"
          y1="152"
          x2="380"
          :y2="bitY - 4"
          stroke="#06b6d4"
          stroke-width="3"
          stroke-dasharray="6 6"
          :stroke-dashoffset="-animPhase * 1.6"
        />
      </g>

      <!-- Salt Creep Squeezing Visual -->
      <g v-if="st.salt_creep_active">
        <rect x="348" :y="depthToY(2400)" width="12" :height="depthToY(3150) - depthToY(2400)" fill="#e2e8f0" opacity="0.55" />
        <rect x="400" :y="depthToY(2400)" width="12" :height="depthToY(3150) - depthToY(2400)" fill="#e2e8f0" opacity="0.55" />
      </g>

      <!-- Pipe Washout Leak -->
      <g v-if="st.pipe_washout_active">
        <line x1="374" y1="290" x2="352" y2="280" stroke="#38bdf8" stroke-width="3" stroke-dasharray="3 2" />
        <line x1="386" y1="290" x2="408" y2="280" stroke="#38bdf8" stroke-width="3" stroke-dasharray="3 2" />
      </g>

      <!-- 6. PDC Drill Bit PNG at Bottomhole -->
      <g
        class="clickable"
        :class="{ 'bit-vib': st.rpm > 10 && !st.stuck_pipe_active && !st.bop_closed }"
        @click="openEquipmentDrawer('drill_bits')"
      >
        <image
          :href="pdcBitImg"
          x="364"
          :y="bitY - 12"
          width="32"
          height="28"
          style="mix-blend-mode: lighten;"
        />
        <text x="272" :y="bitY + 4" fill="#f59e0b" font-size="7.5" font-family="monospace">
          Bit {{ st.bit_health_pct.toFixed(0) }}% • {{ st.bit_depth_m.toFixed(0) }}m
        </text>
      </g>

      <!-- Annulus Cuttings Particles -->
      <circle
        v-for="(c, idx) in cuttingsParticles"
        :key="'c' + idx"
        :cx="c.x + 30"
        :cy="c.y"
        r="2.4"
        fill="#f59e0b"
      />

      <!-- Expanding Gas Kick Bubbles -->
      <circle
        v-for="(b, idx) in gasBubbles"
        :key="'g' + idx"
        :cx="b.x + 30"
        :cy="b.y"
        :r="b.r"
        fill="#ef4444"
        opacity="0.88"
      />

      <!-- Blowout Eruption Visual -->
      <g v-if="isBlowout">
        <polygon points="360,165 400,165 435,12 325,12" fill="rgba(239, 68, 68, 0.5)" />
        <polygon points="370,165 390,165 410,20 350,20" fill="rgba(245, 158, 11, 0.72)" />
        <rect x="240" y="10" width="280" height="28" rx="6" fill="#dc2626" stroke="#fef08a" stroke-width="2" />
        <text x="380" y="28" fill="#fff" font-size="11" font-weight="bold" text-anchor="middle">
          🚨 BLOWOUT — UNCONTROLLED ERUPTION 🚨
        </text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.loop-canvas-container {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0b1120;
  padding: 6px;
}

.overlay-svg {
  width: 100%;
  height: 100%;
  max-height: 480px;
  display: block;
}

.clickable {
  cursor: pointer;
}

.clickable:hover {
  filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.75));
}

@keyframes shakerVib {
  0%, 100% { transform: translate(0, 0); }
  25% { transform: translate(1px, -1px); }
  50% { transform: translate(-1px, 1px); }
  75% { transform: translate(1px, 1px); }
}

@keyframes pumpPulse {
  0%, 100% { filter: drop-shadow(0 0 2px rgba(6, 182, 212, 0.25)); }
  50% { filter: drop-shadow(0 0 8px rgba(6, 182, 212, 0.65)); }
}

@keyframes bitVib {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(1.2px); }
}

.shaker-vib {
  animation: shakerVib 0.14s infinite linear;
}

.pump-pulse,
.pulse-active {
  animation: pumpPulse 0.9s infinite ease-in-out;
}

.bit-vib {
  animation: bitVib 0.12s infinite linear;
}
</style>
