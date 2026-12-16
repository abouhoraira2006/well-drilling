<script setup lang="ts">
import { computed } from "vue";
import { useCampaignStore } from "../stores/campaignStore";

const { cState, pumpLotStep, sendEvent } = useCampaignStore();

const st = computed(() => cState.campaignState);
const latestPoint = computed(
  () => cState.lotPoints[cState.lotPoints.length - 1] ?? null
);

const lotSvg = computed(() => {
  const pts = cState.lotPoints;
  if (!pts.length) return null;

  const W = 420;
  const H = 220;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxV = Math.max(400, ...pts.map((p) => p.volumeL));
  const maxP = Math.max(60, ...pts.map((p) => Math.max(p.pressureBar, p.lopBar * 1.15)));

  const toX = (v: number) => padL + (v / maxV) * plotW;
  const toY = (p: number) => padT + plotH - (p / maxP) * plotH;

  const polyline = pts
    .map((p) => `${toX(p.volumeL).toFixed(1)},${toY(p.pressureBar).toFixed(1)}`)
    .join(" ");

  const lopY = toY(latestPoint.value?.lopBar ?? 40);

  return { W, H, padL, padT, plotW, plotH, maxV, maxP, polyline, lopY, toX, toY };
});

async function finishLot() {
  await sendEvent("start_drilling");
  cState.lotModalOpen = false;
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="cState.lotModalOpen && st"
      class="modal-backdrop"
      @click.self="cState.lotModalOpen = false"
    >
      <div class="lot-modal" role="dialog" aria-modal="true">
        <header class="lot-hdr">
          <div>
            <h3>📈 اختبار التسرب وتحديد ضغط التشقق | Leak-Off Test (LOT)</h3>
            <p class="lot-sub mono">
              Casing Shoe: {{ st.last_casing_shoe_m.toFixed(0) }} m • MW: {{ st.mud_weight_sg.toFixed(2) }} g/cm³
            </p>
          </div>
          <button class="close-btn" @click="cState.lotModalOpen = false">✕</button>
        </header>

        <div class="lot-body">
          <!-- Pressure vs Volume SVG Plot -->
          <svg
            v-if="lotSvg"
            :viewBox="`0 0 ${lotSvg.W} ${lotSvg.H}`"
            class="lot-svg"
            direction="ltr"
          >
            <rect width="420" height="220" fill="#070c17" rx="8" />
            <!-- Axes -->
            <line
              :x1="lotSvg.padL"
              :y1="lotSvg.padT"
              :x2="lotSvg.padL"
              :y2="lotSvg.padT + lotSvg.plotH"
              stroke="#475569"
            />
            <line
              :x1="lotSvg.padL"
              :y1="lotSvg.padT + lotSvg.plotH"
              :x2="lotSvg.padL + lotSvg.plotW"
              :y2="lotSvg.padT + lotSvg.plotH"
              stroke="#475569"
            />

            <!-- Axis Labels -->
            <text :x="lotSvg.padL - 5" :y="lotSvg.padT + 8" fill="#94a3b8" font-size="9" text-anchor="end">
              {{ lotSvg.maxP.toFixed(0) }} bar
            </text>
            <text :x="lotSvg.padL - 5" :y="lotSvg.padT + lotSvg.plotH" fill="#94a3b8" font-size="9" text-anchor="end">
              0
            </text>
            <text :x="lotSvg.padL + lotSvg.plotW" :y="lotSvg.H - 6" fill="#94a3b8" font-size="9" text-anchor="end">
              Volume Pumped: {{ lotSvg.maxV.toFixed(0) }} L
            </text>

            <!-- LOP Threshold Line -->
            <line
              :x1="lotSvg.padL"
              :y1="lotSvg.lopY"
              :x2="lotSvg.padL + lotSvg.plotW"
              :y2="lotSvg.lopY"
              stroke="#ef4444"
              stroke-width="1"
              stroke-dasharray="4 3"
            />
            <text :x="lotSvg.padL + 6" :y="lotSvg.lopY - 4" fill="#fca5a5" font-size="8.5">
              LOP ({{ (latestPoint?.lopBar ?? 0).toFixed(1) }} bar)
            </text>

            <!-- P-V Curve -->
            <polyline :points="lotSvg.polyline" fill="none" stroke="#f59e0b" stroke-width="2.5" />

            <!-- Data Points -->
            <circle
              v-for="(pt, idx) in cState.lotPoints"
              :key="idx"
              :cx="lotSvg.toX(pt.volumeL)"
              :cy="lotSvg.toY(pt.pressureBar)"
              r="3.5"
              :fill="pt.leakedOff ? '#ef4444' : '#06b6d4'"
            />
          </svg>

          <!-- Live LOT Metrics -->
          <div class="lot-stats">
            <div class="l-stat">
              <span>الحجم المضغوط (Volume)</span>
              <strong class="mono">{{ st.lot_volume_pumped_l.toFixed(0) }} L</strong>
            </div>
            <div class="l-stat">
              <span>ضغط السطح (Surface P)</span>
              <strong class="mono">{{ (latestPoint?.pressureBar ?? 0).toFixed(1) }} bar</strong>
            </div>
            <div class="l-stat">
              <span>LOT EMW</span>
              <strong class="mono">{{ st.lot_emw_sg.toFixed(2) }} g/cm³</strong>
            </div>
            <div class="l-stat">
              <span>MAASP المسموح</span>
              <strong class="mono">{{ st.maasp_bar.toFixed(1) }} bar</strong>
            </div>
          </div>

          <div v-if="latestPoint?.leakedOff" class="lot-alert">
            ✅ تم الوصول إلى نقطة التسرب (Leak-Off Point)! تم تحديث <strong>MAASP = {{ st.maasp_bar.toFixed(1) }} bar</strong>. أوقف الضخ وعد للحفر.
          </div>

          <div class="lot-actions">
            <button class="pump-btn" @click="pumpLotStep(40)">
              💧 ضخ +40 لتر (Pump +40 L)
            </button>
            <button class="done-btn" @click="finishLot">
              ⛏️ إنهاء الاختبار والعودة للحفر
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.78);
  backdrop-filter: blur(4px);
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 20px;
}

.lot-modal {
  width: min(520px, 95vw);
  background: var(--bg-secondary);
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
}

.lot-hdr {
  background: var(--bg-panel);
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lot-hdr h3 {
  font-size: 0.96rem;
  color: var(--oil-gold);
}

.lot-sub {
  font-size: 0.74rem;
  color: var(--text-secondary);
  margin-top: 2px;
}

.close-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  width: 30px;
  height: 30px;
  border-radius: 6px;
  cursor: pointer;
}

.lot-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.lot-svg {
  width: 100%;
  height: 220px;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
}

.lot-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.l-stat {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: 7px;
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.l-stat span {
  font-size: 0.65rem;
  color: var(--text-muted);
}

.l-stat strong {
  font-size: 0.82rem;
  color: var(--text-primary);
}

.lot-alert {
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.45);
  color: var(--safe-emerald);
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 0.8rem;
}

.lot-actions {
  display: flex;
  gap: 10px;
}

.pump-btn {
  flex: 1;
  background: rgba(6, 182, 212, 0.18);
  border: 1px solid var(--info-cyan);
  color: var(--info-cyan);
  padding: 9px 12px;
  border-radius: 8px;
  font-family: var(--font-sans);
  font-weight: 700;
  cursor: pointer;
}

.done-btn {
  flex: 1;
  background: var(--oil-gold);
  border: none;
  color: #0b1120;
  padding: 9px 12px;
  border-radius: 8px;
  font-family: var(--font-sans);
  font-weight: 700;
  cursor: pointer;
}
</style>
