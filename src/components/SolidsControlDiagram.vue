<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

interface SolidsStage {
  id: string;
  order: number;
  nameAr: string;
  nameEn: string;
  cutAr: string;
  cutEn: string;
  targetParticle: "coarse" | "gas" | "sand" | "silt" | "colloid" | "clean";
  bypassedInWeightedObm?: boolean;
}

const { state, openEquipmentDrawer, setHoveredEquipment } = useSimulatorStore();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const weightedObmMode = ref(true); // Hassi Messaoud Trias/Cambrian OBM mode vs WBM

const stages: SolidsStage[] = [
  {
    id: "possum_belly",
    order: 1,
    nameAr: "حوض التهدئة",
    nameEn: "Possum Belly",
    cutAr: "توزيع التدفق",
    cutEn: "Flow Distribution",
    targetParticle: "clean",
  },
  {
    id: "shale_shaker",
    order: 2,
    nameAr: "الهزاز الصخري",
    nameEn: "Shale Shaker",
    cutAr: "> 74 ميكرون",
    cutEn: "> 74 µm (API 80–200)",
    targetParticle: "coarse",
  },
  {
    id: "vacuum_degasser",
    order: 3,
    nameAr: "نازع الغازات",
    nameEn: "Vacuum Degasser",
    cutAr: "فقاعات الغاز",
    cutEn: "Entrained Gas",
    targetParticle: "gas",
  },
  {
    id: "desander",
    order: 4,
    nameAr: "نازع الرمال",
    nameEn: "Desander (10\"–12\")",
    cutAr: "40 – 74 ميكرون",
    cutEn: "40 – 74 µm",
    targetParticle: "sand",
    bypassedInWeightedObm: true,
  },
  {
    id: "desilter",
    order: 5,
    nameAr: "نازع الطمي",
    nameEn: "Desilter (4\")",
    cutAr: "15 – 40 ميكرون",
    cutEn: "15 – 40 µm",
    targetParticle: "silt",
    bypassedInWeightedObm: true,
  },
  {
    id: "centrifuge",
    order: 6,
    nameAr: "الطرد المركزي",
    nameEn: "Decanting Centrifuge",
    cutAr: "2 – 10 ميكرون",
    cutEn: "2 – 10 µm + Barite",
    targetParticle: "colloid",
  },
  {
    id: "active_mud_pits",
    order: 7,
    nameAr: "خزانات الطين النشطة",
    nameEn: "Active Mud Pits",
    cutAr: "طين نظيف جاهز للضخ",
    cutEn: "Clean Conditioned Mud",
    targetParticle: "clean",
  },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  kind: "coarse" | "gas" | "sand" | "silt" | "colloid" | "barite";
  radius: number;
  color: string;
  removed: boolean;
  dropVy: number;
}

const particles: Particle[] = [];
let animId: number | null = null;
let lastTime = 0;

function spawnParticle(startX = 24): Particle {
  const r = Math.random();
  if (r < 0.22) {
    return {
      x: startX,
      y: 92 + (Math.random() - 0.5) * 20,
      vx: 75 + Math.random() * 25,
      kind: "coarse",
      radius: 5.5,
      color: "#f59e0b",
      removed: false,
      dropVy: 0,
    };
  }
  if (r < 0.36) {
    return {
      x: startX,
      y: 92 + (Math.random() - 0.5) * 18,
      vx: 85 + Math.random() * 25,
      kind: "gas",
      radius: 4.5,
      color: "#ef4444",
      removed: false,
      dropVy: 0,
    };
  }
  if (r < 0.54) {
    return {
      x: startX,
      y: 92 + (Math.random() - 0.5) * 16,
      vx: 85 + Math.random() * 25,
      kind: "sand",
      radius: 3.8,
      color: "#fb923c",
      removed: false,
      dropVy: 0,
    };
  }
  if (r < 0.72) {
    return {
      x: startX,
      y: 92 + (Math.random() - 0.5) * 16,
      vx: 90 + Math.random() * 25,
      kind: "silt",
      radius: 2.8,
      color: "#eab308",
      removed: false,
      dropVy: 0,
    };
  }
  if (r < 0.86) {
    return {
      x: startX,
      y: 92 + (Math.random() - 0.5) * 14,
      vx: 95 + Math.random() * 20,
      kind: "colloid",
      radius: 2.0,
      color: "#a855f7",
      removed: false,
      dropVy: 0,
    };
  }
  return {
    x: startX,
    y: 92 + (Math.random() - 0.5) * 14,
    vx: 100 + Math.random() * 20,
    kind: "barite",
    radius: 2.2,
    color: "#38bdf8",
    removed: false,
    dropVy: 0,
  };
}

function getStageX(idx: number, w: number): number {
  const pad = 65;
  const usable = w - pad * 2;
  return pad + (idx / (stages.length - 1)) * usable;
}

function drawSolidsChain(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number) {
  ctx.clearRect(0, 0, w, h);

  const pipeY = 92;

  // Main flow pipe
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(20, pipeY);
  ctx.lineTo(w - 20, pipeY);
  ctx.stroke();

  ctx.strokeStyle = "#0284c7";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, pipeY - 11);
  ctx.lineTo(w - 20, pipeY - 11);
  ctx.moveTo(20, pipeY + 11);
  ctx.lineTo(w - 20, pipeY + 11);
  ctx.stroke();

  // Draw Stage Nodes
  stages.forEach((st, idx) => {
    const sx = getStageX(idx, w);
    const bypassed = weightedObmMode.value && st.bypassedInWeightedObm;

    // Discharge chute (downward for solids, upward for degasser)
    if (st.targetParticle !== "clean" && !bypassed) {
      ctx.strokeStyle = st.targetParticle === "gas" ? "#ef4444" : "#f59e0b";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      if (st.targetParticle === "gas") {
        ctx.moveTo(sx, pipeY - 26);
        ctx.lineTo(sx, 22);
      } else {
        ctx.moveTo(sx, pipeY + 26);
        ctx.lineTo(sx, h - 22);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Equipment box
    ctx.fillStyle = bypassed ? "#0f172a" : "#151f32";
    ctx.strokeStyle = bypassed
      ? "#475569"
      : st.id === "active_mud_pits"
        ? "#10b981"
        : "#f59e0b";
    ctx.lineWidth = bypassed ? 1.5 : 2;
    ctx.beginPath();
    ctx.roundRect(sx - 44, pipeY - 26, 88, 52, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bypassed ? "#64748b" : "#f8fafc";
    ctx.font = "bold 11px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(st.nameAr, sx, pipeY - 3);

    ctx.fillStyle = bypassed ? "#475569" : "#94a3b8";
    ctx.font = "10px monospace";
    ctx.fillText(bypassed ? "BYPASSED" : st.cutEn.split(" ")[0] + (st.cutEn.includes("µm") ? " µm" : ""), sx, pipeY + 14);
  });

  // Update & draw particles
  if (particles.length < 75 && Math.random() < 0.45) {
    particles.push(spawnParticle(20));
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (!p.removed) {
      p.x += p.vx * dt;

      // Check stage filtering thresholds
      const shakerX = getStageX(1, w);
      const degasserX = getStageX(2, w);
      const desanderX = getStageX(3, w);
      const desilterX = getStageX(4, w);
      const centrifugeX = getStageX(5, w);

      if (p.kind === "coarse" && Math.abs(p.x - shakerX) < 12) {
        p.removed = true;
        p.dropVy = 85;
      } else if (p.kind === "gas" && Math.abs(p.x - degasserX) < 12) {
        p.removed = true;
        p.dropVy = -90; // Gas rises to vent
      } else if (
        p.kind === "sand" &&
        !weightedObmMode.value &&
        Math.abs(p.x - desanderX) < 12
      ) {
        p.removed = true;
        p.dropVy = 85;
      } else if (
        p.kind === "silt" &&
        !weightedObmMode.value &&
        Math.abs(p.x - desilterX) < 12
      ) {
        p.removed = true;
        p.dropVy = 85;
      } else if (p.kind === "colloid" && Math.abs(p.x - centrifugeX) < 12) {
        p.removed = true;
        p.dropVy = 80;
      }
    } else {
      p.y += p.dropVy * dt;
    }

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    if (p.x > w - 18 || p.y > h - 10 || p.y < 10) {
      particles.splice(i, 1);
    }
  }
}

function tick(ts: number) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.05, (ts - lastTime) / 1000);
  lastTime = ts;

  const canvas = canvasRef.value;
  if (canvas) {
    const ctx = canvas.getContext("2d");
    if (ctx) drawSolidsChain(ctx, canvas.width, canvas.height, dt);
  }
  animId = requestAnimationFrame(tick);
}

const flowRateDisplay = computed(() => state.params.flow_rate_lpm.toFixed(0));

onMounted(() => {
  animId = requestAnimationFrame(tick);
});

onBeforeUnmount(() => {
  if (animId !== null) cancelAnimationFrame(animId);
});
</script>

<template>
  <div class="solids-view">
    <!-- Header -->
    <div class="solids-header">
      <div>
        <h2 class="solids-title">
          🌀 مستكشف نظام تصفية سائل الحفر | Solids Control Explorer
        </h2>
        <p class="solids-desc">
          تتبع مراحل تنقية سائل الحفر من الفتات الصخري والغازات حسب حجم الجسيمات، وانقر على أي وحدة لفحص مواصفاتها.
        </p>
      </div>

      <div class="mode-controls">
        <button
          class="mode-btn"
          :class="{ active: !weightedObmMode }"
          @click="weightedObmMode = false"
        >
          طين مائي خفيف (Unweighted WBM)
        </button>
        <button
          class="mode-btn"
          :class="{ active: weightedObmMode }"
          @click="weightedObmMode = true"
        >
          طين زيتي ثقيل بالباريت (Weighted OBM)
        </button>
      </div>
    </div>

    <!-- Animated Particle Separation Canvas -->
    <div class="chain-canvas-box">
      <canvas
        ref="canvasRef"
        width="960"
        height="210"
        class="chain-canvas"
      ></canvas>

      <div class="legend-bar">
        <span class="legend-item"><i style="background:#f59e0b"></i> فتات خشن (&gt;74 µm)</span>
        <span class="legend-item"><i style="background:#ef4444"></i> فقاعات غاز</span>
        <span class="legend-item"><i style="background:#fb923c"></i> رمال (40–74 µm)</span>
        <span class="legend-item"><i style="background:#eab308"></i> طمي (15–40 µm)</span>
        <span class="legend-item"><i style="background:#a855f7"></i> غرويات (2–10 µm)</span>
        <span class="legend-item"><i style="background:#38bdf8"></i> باريت مستعاد (Barite)</span>
        <span class="mono flow-tag">Flow: {{ flowRateDisplay }} L/min</span>
      </div>
    </div>

    <!-- Engineering Note for Weighted OBM -->
    <div v-if="weightedObmMode" class="obm-note">
      <strong>ملاحظة ميدانية (حاسي مسعود - الملح الثلاثي):</strong>
      عند استخدام الطين الزيتي الثقيل بالباريت (1.98 جم/سم³)، يتم تجاوز
      <span class="ltr-inline">Desander &amp; Desilter</span>
      حتى لا تطرد المخاريط مسحوق الباريت المكلف، ويُعتمد على الهزاز الصخري والطرد المركزي لاستعادة الباريت.
    </div>

    <!-- Interactive Stage Cards -->
    <div class="stages-grid">
      <div
        v-for="st in stages"
        :key="st.id"
        class="stage-card"
        :class="{ bypassed: weightedObmMode && st.bypassedInWeightedObm }"
        @mouseenter="setHoveredEquipment(st.id)"
        @mouseleave="setHoveredEquipment(null)"
        @click="openEquipmentDrawer(st.id)"
      >
        <div class="stage-top">
          <span class="stage-num mono">#{{ st.order }}</span>
          <span
            class="badge"
            :class="
              weightedObmMode && st.bypassedInWeightedObm
                ? 'badge-warn'
                : 'badge-safe'
            "
          >
            {{ weightedObmMode && st.bypassedInWeightedObm ? "تجاوز (Bypass)" : "نشط (Active)" }}
          </span>
        </div>

        <h3 class="stage-ar">{{ st.nameAr }}</h3>
        <div class="stage-en ltr-inline">{{ st.nameEn }}</div>

        <div class="stage-cut">
          <span>نطاق الفصل:</span>
          <strong class="mono">{{ st.cutAr }}</strong>
        </div>

        <div class="stage-footer">
          <span class="ltr-inline text-muted">{{ st.cutEn }}</span>
          <span class="inspect-link">فحص ⬅</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.solids-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
  height: 100%;
  overflow-y: auto;
  padding: 20px;
}

.solids-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}

.solids-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-primary);
}

.solids-desc {
  font-size: 0.84rem;
  color: var(--text-secondary);
  margin-top: 4px;
}

.mode-controls {
  display: flex;
  gap: 8px;
}

.mode-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 7px 14px;
  border-radius: 8px;
  font-family: var(--font-sans);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.mode-btn.active {
  background: rgba(245, 158, 11, 0.16);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
}

.chain-canvas-box {
  background: #070c17;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  overflow: hidden;
}

.chain-canvas {
  width: 100%;
  height: 210px;
  display: block;
}

.legend-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 8px 14px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-subtle);
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-item i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  display: inline-block;
}

.flow-tag {
  margin-right: auto;
  color: var(--info-cyan);
  font-weight: 700;
}

.obm-note {
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 0.82rem;
  color: var(--text-primary);
  line-height: 1.5;
}

.stages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.stage-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 14px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: transform 0.15s, border-color 0.15s;
}

.stage-card:hover {
  transform: translateY(-2px);
  border-color: var(--oil-gold);
}

.stage-card.bypassed {
  opacity: 0.65;
}

.stage-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stage-num {
  font-size: 0.82rem;
  color: var(--oil-gold);
  font-weight: 700;
}

.stage-ar {
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stage-en {
  font-size: 0.76rem;
  color: var(--text-secondary);
}

.stage-cut {
  margin-top: 4px;
  font-size: 0.78rem;
  color: var(--text-secondary);
  display: flex;
  justify-content: space-between;
}

.stage-cut strong {
  color: var(--info-cyan);
}

.stage-footer {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
}

.text-muted {
  color: var(--text-muted);
}

.inspect-link {
  color: var(--oil-gold);
  font-weight: 700;
}
</style>
