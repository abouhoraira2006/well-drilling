<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

const { state, totalSpm, openEquipmentDrawer } = useSimulatorStore();

const phase = ref(0);
const annularSeal = ref(0); // 0 = open, 1 = compressed around pipe
const pipeRamSeal = ref(0); // 0 = retracted, 1 = locked on pipe
const shearRamSeal = ref(0); // 0 = retracted, 1 = sheared across bore

let animId: number | null = null;
let lastTs = 0;

function tick(ts: number) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  // Pump & Shaker animation speed proportional to live SPM
  const spm = totalSpm.value;
  if (spm > 0) {
    phase.value = (phase.value + (spm / 60) * Math.PI * 2 * dt) % (Math.PI * 200);
  }

  const lerp = (cur: number, tgt: number, spd: number) =>
    cur + (tgt - cur) * Math.min(1, dt * spd);

  annularSeal.value = lerp(annularSeal.value, state.scada.bop.annularClosed ? 1 : 0, 7);
  pipeRamSeal.value = lerp(pipeRamSeal.value, state.scada.bop.upperPipeRamsClosed ? 1 : 0, 8);
  shearRamSeal.value = lerp(shearRamSeal.value, state.scada.bop.blindShearRamsClosed ? 1 : 0, 9);

  animId = requestAnimationFrame(tick);
}

// 3 Triplex pistons out of phase by 120° (2*PI/3)
const pistonOffsets = computed(() => {
  const spm = totalSpm.value;
  if (spm <= 0) return [0, 0, 0];
  return [
    Math.sin(phase.value) * 11,
    Math.sin(phase.value + (2 * Math.PI) / 3) * 11,
    Math.sin(phase.value + (4 * Math.PI) / 3) * 11,
  ];
});

// High-frequency Shale Shaker deck oscillation
const shakerVibY = computed(() => {
  if (totalSpm.value <= 0) return 0;
  return Math.sin(phase.value * 4.5) * 1.8;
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
      <span>2. مكدس BOP ومضخات الطين والهزاز (Cellar &amp; Surface)</span>
      <span class="mono vp-status">10,000 psi BOP • {{ totalSpm }} SPM</span>
    </header>

    <div class="split-cutaways">
      <!-- LEFT SUB-PANEL: 10,000 psi BOP STACK CUTAWAY -->
      <div class="subpanel">
        <div class="sub-label">مقطع BOP (أسفل أرضية الحفر)</div>
        <svg viewBox="-4 0 218 250" class="cutaway-svg" direction="ltr">
          <defs>
            <linearGradient id="bopBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#7f1d1d" />
              <stop offset="50%" stop-color="#dc2626" />
              <stop offset="100%" stop-color="#7f1d1d" />
            </linearGradient>
            <linearGradient id="flangeSteel" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#334155" />
              <stop offset="50%" stop-color="#94a3b8" />
              <stop offset="100%" stop-color="#334155" />
            </linearGradient>
          </defs>

          <!-- Wellbore Internal Cutaway Bore -->
          <rect x="92" y="10" width="26" height="232" fill="#050914" />

          <!-- Bell Nipple & Flow Line to Shaker -->
          <path d="M84 12 L126 12 L120 34 L90 34 Z" fill="url(#flangeSteel)" stroke="#cbd5e1" stroke-width="0.8" />
          <line x1="122" y1="22" x2="205" y2="22" stroke="#78350f" stroke-width="8" />
          <line
            v-if="totalSpm > 0"
            x1="125"
            y1="22"
            x2="205"
            y2="22"
            :stroke="state.scada.kickActive ? '#ef4444' : '#f59e0b'"
            stroke-width="3"
            stroke-dasharray="6 5"
            :stroke-dashoffset="-phase * 4"
          />
          <text x="164" y="13" fill="#94a3b8" font-size="6.5" text-anchor="middle">FLOW LINE</text>

          <!-- Drill Pipe passing through BOP Stack (split if sheared) -->
          <rect
            x="99"
            y="6"
            width="12"
            :height="shearRamSeal > 0.7 ? 152 : 236"
            fill="#64748b"
            stroke="#cbd5e1"
            stroke-width="0.6"
          />
          <rect
            v-if="shearRamSeal > 0.7"
            x="99"
            y="182"
            width="12"
            height="60"
            fill="#475569"
          />

          <!-- 1. ANNULAR PREVENTER (Dome Housing + Elastomer Packing Element) -->
          <g class="clickable" @click="openEquipmentDrawer('annular_preventer')">
            <path d="M62 42 Q105 26 148 42 L148 80 L62 80 Z" fill="url(#bopBody)" stroke="#fca5a5" stroke-width="1" />
            <!-- Internal Cutaway Chamber -->
            <rect x="78" y="44" width="54" height="30" fill="#0b1120" />
            <!-- Elastomer Packing Element (Compresses inward toward pipe) -->
            <rect
              :x="79"
              y="48"
              :width="12 + annularSeal * 8"
              height="22"
              rx="3"
              fill="#1e293b"
              stroke="#f59e0b"
              stroke-width="1"
            />
            <rect
              :x="119 - annularSeal * 8"
              y="48"
              :width="12 + annularSeal * 8"
              height="22"
              rx="3"
              fill="#1e293b"
              stroke="#f59e0b"
              stroke-width="1"
            />
            <text x="105" y="41" fill="#fff" font-size="6.5" font-weight="bold" text-anchor="middle">ANNULAR</text>
          </g>

          <!-- API Bolted Flange 1 -->
          <rect x="66" y="80" width="78" height="7" fill="url(#flangeSteel)" />
          <circle cx="72" cy="83.5" r="1.5" fill="#0b1120" />
          <circle cx="138" cy="83.5" r="1.5" fill="#0b1120" />

          <!-- 2. UPPER PIPE RAMS (Hydraulic Cylinders + Pistons) -->
          <g class="clickable" @click="openEquipmentDrawer('pipe_rams')">
            <rect x="64" y="87" width="82" height="34" fill="url(#bopBody)" stroke="#fca5a5" stroke-width="0.9" />
            <!-- Left & Right Hydraulic Cylinders -->
            <rect x="28" y="92" width="36" height="24" rx="2" fill="#334155" stroke="#94a3b8" />
            <rect x="146" y="92" width="36" height="24" rx="2" fill="#334155" stroke="#94a3b8" />
            <!-- Internal Cutaway Cavity -->
            <rect x="74" y="92" width="62" height="24" fill="#0b1120" />
            <!-- Sliding Ram Pistons -->
            <rect
              :x="64 + pipeRamSeal * 22"
              y="95"
              width="14"
              height="18"
              fill="#cbd5e1"
              stroke="#f59e0b"
              stroke-width="1"
            />
            <rect
              :x="132 - pipeRamSeal * 22"
              y="95"
              width="14"
              height="18"
              fill="#cbd5e1"
              stroke="#f59e0b"
              stroke-width="1"
            />
            <text x="105" y="120" fill="#fecaca" font-size="6" font-weight="bold" text-anchor="middle">PIPE RAMS</text>
          </g>

          <!-- API Bolted Flange 2 -->
          <rect x="66" y="121" width="78" height="7" fill="url(#flangeSteel)" />

          <!-- 3. BLIND / SHEAR RAMS -->
          <g class="clickable" @click="openEquipmentDrawer('blind_shear_rams')">
            <rect x="64" y="128" width="82" height="34" fill="#991b1b" stroke="#fca5a5" stroke-width="0.9" />
            <rect x="28" y="133" width="36" height="24" rx="2" fill="#334155" stroke="#94a3b8" />
            <rect x="146" y="133" width="36" height="24" rx="2" fill="#334155" stroke="#94a3b8" />
            <rect x="74" y="133" width="62" height="24" fill="#0b1120" />
            <!-- Shear Blades -->
            <polygon
              :points="`${64 + shearRamSeal * 27},136 ${80 + shearRamSeal * 27},145 ${64 + shearRamSeal * 27},154`"
              fill="#fbbf24"
            />
            <polygon
              :points="`${146 - shearRamSeal * 27},136 ${130 - shearRamSeal * 27},145 ${146 - shearRamSeal * 27},154`"
              fill="#fbbf24"
            />
            <text x="105" y="160" fill="#fecaca" font-size="6" font-weight="bold" text-anchor="middle">SHEAR RAMS</text>
          </g>

          <!-- API Bolted Flange 3 -->
          <rect x="66" y="162" width="78" height="7" fill="url(#flangeSteel)" />

          <!-- 4. DRILLING SPOOL + HCR CHOKE & KILL VALVES -->
          <rect x="72" y="169" width="66" height="36" fill="#334155" stroke="#94a3b8" stroke-width="1" />
          <rect x="92" y="169" width="26" height="36" fill="#050914" />
          <!-- Left: Choke Line + HCR Valve -->
          <g class="clickable" @click="openEquipmentDrawer('choke_manifold')">
            <line x1="16" y1="187" x2="72" y2="187" stroke="#f59e0b" stroke-width="5" />
            <circle
              cx="46"
              cy="187"
              r="7"
              :fill="state.scada.bop.hcrChokeOpen ? '#10b981' : '#ef4444'"
              stroke="#fff"
              stroke-width="1"
            />
            <text x="36" y="176" fill="#f59e0b" font-size="6.5" text-anchor="middle">HCR CHOKE</text>
          </g>
          <!-- Right: Kill Line -->
          <g class="clickable" @click="openEquipmentDrawer('kill_line')">
            <line x1="138" y1="187" x2="194" y2="187" stroke="#06b6d4" stroke-width="5" />
            <text x="172" y="176" fill="#06b6d4" font-size="6.5" text-anchor="middle">KILL LINE</text>
          </g>

          <!-- Wellhead Housing -->
          <rect x="62" y="205" width="86" height="34" fill="url(#flangeSteel)" stroke="#cbd5e1" />
          <text x="105" y="225" fill="#0b1120" font-size="7.5" font-weight="bold" text-anchor="middle">WELLHEAD 10K</text>
        </svg>
      </div>

      <!-- RIGHT SUB-PANEL: TRIPLEX MUD PUMPS & SHALE SHAKER -->
      <div class="subpanel">
        <div class="sub-label">مضخات الطين الثلاثية والهزاز الصخري</div>
        <svg viewBox="-4 0 218 250" class="cutaway-svg" direction="ltr">
          <!-- TOP: TRIPLEX MUD PUMP CUTAWAY (3 Reciprocating Pistons) -->
          <g class="clickable" @click="openEquipmentDrawer('mud_pumps')">
            <rect x="6" y="8" width="198" height="114" rx="6" fill="#0f172a" stroke="#334155" stroke-width="1.2" />
            <text x="14" y="21" fill="#06b6d4" font-size="7" font-weight="bold" text-anchor="start">TRIPLEX MUD PUMP (3 PISTONS)</text>

            <!-- Pulsation Dampener -->
            <ellipse cx="176" cy="36" rx="12" ry="15" fill="#ea580c" stroke="#fed7aa" stroke-width="1" />
            <text x="176" y="38" fill="#fff" font-size="6" text-anchor="middle">DAMP</text>

            <!-- 3 Liners & Pistons -->
            <g v-for="(offset, idx) in pistonOffsets" :key="idx" :transform="`translate(0, ${idx * 27})`">
              <!-- Cylinder Liner -->
              <rect x="50" y="34" width="76" height="18" rx="2" fill="#1e293b" stroke="#64748b" />
              <!-- Mud Fluid Inside Liner -->
              <rect x="88" y="36" width="36" height="14" fill="#78350f" opacity="0.85" />
              <!-- Crankshaft / Rod + Reciprocating Piston -->
              <line x1="26" y1="43" :x2="74 + offset" y2="43" stroke="#94a3b8" stroke-width="3.5" />
              <rect :x="72 + offset" y="36" width="12" height="14" rx="1.5" fill="#f59e0b" stroke="#0b1120" />
              <!-- Discharge Check Valve -->
              <circle cx="136" cy="43" r="4" :fill="offset > 0 ? '#10b981' : '#475569'" />
            </g>

            <!-- Discharge Manifold -->
            <line x1="145" y1="34" x2="145" y2="105" stroke="#06b6d4" stroke-width="4" />
            <line x1="145" y1="55" x2="176" y2="55" stroke="#06b6d4" stroke-width="3" />
          </g>

          <!-- BOTTOM: SHALE SHAKER VIBRATING DECK -->
          <g class="clickable" @click="openEquipmentDrawer('shale_shaker')">
            <rect x="6" y="130" width="198" height="112" rx="6" fill="#0f172a" stroke="#334155" stroke-width="1.2" />
            <text x="14" y="143" fill="#f59e0b" font-size="7" font-weight="bold" text-anchor="start">SHALE SHAKER (API 140)</text>

            <!-- Possum Belly -->
            <rect x="16" y="156" width="32" height="28" fill="#78350f" stroke="#f59e0b" stroke-width="1" />

            <!-- Vibrating Screen Basket + Attached Motor Housing -->
            <g :transform="`translate(0, ${shakerVibY})`">
              <!-- Basket Side Frame -->
              <polygon points="48,172 164,188 164,195 48,179" fill="#1e293b" stroke="#64748b" stroke-width="0.9" />
              <!-- Screen Mesh -->
              <line x1="50" y1="175" x2="162" y2="191" stroke="#10b981" stroke-width="3.5" stroke-dasharray="5 3" />
              <!-- Motor Mounting Bridge attached directly to basket -->
              <polygon points="88,178 122,183 116,171 94,168" fill="#334155" stroke="#94a3b8" stroke-width="0.8" />
              <!-- Vibrator Motor Housing seated on Bridge -->
              <rect x="94" y="156" width="24" height="14" rx="4" fill="#ea580c" stroke="#fed7aa" stroke-width="1" />
              <circle cx="106" cy="163" r="4" fill="#0b1120" stroke="#fbbf24" stroke-width="1" />
            </g>

            <!-- Coil Springs supporting the Vibrating Basket -->
            <path d="M56,180 L60,184 L54,188 L60,192 L56,197" fill="none" stroke="#94a3b8" stroke-width="1.5" />
            <path d="M150,193 L154,197 L148,201 L154,205 L150,209" fill="none" stroke="#94a3b8" stroke-width="1.5" />

            <!-- Mud Falling Through Mesh into Sand Trap -->
            <rect x="52" y="198" width="104" height="34" fill="#78350f" opacity="0.6" stroke="#64748b" />
            <line
              v-if="totalSpm > 0"
              x1="78"
              y1="184"
              x2="78"
              y2="202"
              stroke="#06b6d4"
              stroke-width="2"
              stroke-dasharray="3 3"
            />
            <line
              v-if="totalSpm > 0"
              x1="115"
              y1="188"
              x2="115"
              y2="202"
              stroke="#06b6d4"
              stroke-width="2"
              stroke-dasharray="3 3"
            />

            <!-- Cuttings Tumbling Off End -->
            <circle cx="170" cy="200" r="3" fill="#f59e0b" />
            <circle cx="180" cy="212" r="3.5" fill="#f59e0b" />
            <circle cx="174" cy="224" r="3" fill="#f59e0b" />
            <text x="104" y="218" fill="#e2e8f0" font-size="6.5" text-anchor="middle">RECOVERED MUD</text>
          </g>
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

.vp-status {
  font-size: 0.72rem;
  color: var(--info-cyan);
}

.split-cutaways {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 8px;
  background: #080e1c;
}

.subpanel {
  background: #0b1120;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sub-label {
  font-size: 0.68rem;
  color: var(--text-secondary);
  text-align: center;
  padding: 4px 6px;
  background: rgba(30, 41, 59, 0.6);
  border-bottom: 1px solid var(--border-subtle);
}

.cutaway-svg {
  width: 100%;
  height: 100%;
  max-height: 280px;
  display: block;
}

.clickable {
  cursor: pointer;
}

.clickable:hover {
  filter: drop-shadow(0 0 4px rgba(245, 158, 11, 0.7));
}
</style>
