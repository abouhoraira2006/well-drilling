<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useSimulatorStore } from "../stores/simulatorStore";

interface Chapter {
  id: number;
  startPct: number;
  endPct: number;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
}

interface Hotspot {
  id: string;
  labelAr: string;
  labelEn: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const { state, openEquipmentDrawer, setHoveredEquipment, refreshTelemetry } =
  useSimulatorStore();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const isPlaying = ref(true);
const progressPct = ref(0); // 0 to 100
const speedMultiplier = ref(1);
const kickSimulationActive = ref(false);
const hoverTooltip = ref<{
  id: string;
  labelAr: string;
  labelEn: string;
  x: number;
  y: number;
} | null>(null);

const chapters: Chapter[] = [
  {
    id: 1,
    startPct: 0,
    endPct: 12,
    titleAr: "1. نصب البرج وحفر البداية",
    titleEn: "Rig Up & Spudding (0–100m)",
    subtitleAr:
      "بداية الحفر بقطر 26 بوصة في رمال الميو-بليوسين غير المتماسكة وإنزال أنبوب التوجيه 18-5/8 بوصة لمنع انهيار السطح.",
    subtitleEn:
      "Spudding 26\" hole through unconsolidated Mio-Pliocene sand and setting 18-5/8\" conductor pipe.",
  },
  {
    id: 2,
    startPct: 12,
    endPct: 34,
    titleAr: "2. المقطع السطحي وحماية الألبيان",
    titleEn: "Surface Section & Albian Aquifer (100–1,650m)",
    subtitleAr:
      "عبور مناطق الفقدان في السينوني وحفر خزان المياه الجوفية العذبة (الألبيان)، ثم عزله بتغليف 13-3/8 بوصة.",
    subtitleEn:
      "Drilling 17-1/2\" hole past Senonian lost-circulation zones and isolating the Albian freshwater aquifer with 13-3/8\" casing.",
  },
  {
    id: 3,
    startPct: 34,
    endPct: 58,
    titleAr: "3. المقطع المتوسط وعبور الملح الثلاثي",
    titleEn: "Intermediate & Trias Salifère (1,650–3,200m)",
    subtitleAr:
      "حفر الملح الثلاثي الزاحف بقطر 12-1/4 بوصة باستخدام طين زيتي عالي الكثافة (1.98 جم/سم³) لمنع انغلاق البئر.",
    subtitleEn:
      "Drilling 12-1/4\" hole through plastic Trias Salifère halite using 1.98 g/cm³ OBM to prevent salt creep.",
  },
  {
    id: 4,
    startPct: 58,
    endPct: 74,
    titleAr: "4. التغليف والتسميت الأساسي",
    titleEn: "9-5/8\" Casing & Primary Cementing",
    subtitleAr:
      "إنزال أنابيب التغليف 9-5/8 بوصة حتى 3,200 م، ثم ضخ ملاط الأسمنت ودفعه بسدادة المسح (Wiper Plug) ليمتلئ الفراغ الحلقي.",
    subtitleEn:
      "Running 9-5/8\" casing to 3,200m, pumping cement slurry behind wiper plugs to seal the annulus.",
  },
  {
    id: 5,
    startPct: 74,
    endPct: 92,
    titleAr: "5. مقطع الإنتاج ومكمن الكمبري",
    titleEn: "Production & Cambrian Reservoir (3,200–3,500m)",
    subtitleAr:
      "اختراق الغطاء الصخري (TAG) والدخول بقطر 8-1/2 بوصة إلى مكمن الكمبري الكوارتزي عالي الضغط والحرارة (122°م، 475 بار).",
    subtitleEn:
      "Drilling 8-1/2\" production hole through TAG caprock into the HPHT Cambrian Ra/Ri quartzitic reservoir.",
  },
  {
    id: 6,
    startPct: 92,
    endPct: 100,
    titleAr: "6. التحكم بالبئر وإغلاق BOP",
    titleEn: "Well Control & BOP Shut-in",
    subtitleAr:
      "رصد تدفق غازي مفاجئ (Gas Kick) في المكمن، إغلاق مانع الانفجار (BOP) وتدوير الغاز عبر مجمع الخوانق بطين القتل.",
    subtitleEn:
      "Detecting an influx kick, shutting in the 10,000 psi BOP stack, and circulating gas out via Choke Manifold.",
  },
];

const currentChapter = computed<Chapter>(() => {
  if (kickSimulationActive.value) return chapters[5];
  const p = progressPct.value;
  return (
    chapters.find((c) => p >= c.startPct && p < c.endPct) ?? chapters[chapters.length - 1]
  );
});

const simDepthM = computed(() => {
  const p = progressPct.value;
  if (p < 12) return (p / 12) * 100;
  if (p < 34) return 100 + ((p - 12) / 22) * 1550;
  if (p < 58) return 1650 + ((p - 34) / 24) * 1550;
  if (p < 74) return 3200; // Casing & Cementing
  if (p < 92) return 3200 + ((p - 74) / 18) * 300;
  return 3500;
});

const isCementingPhase = computed(() => progressPct.value >= 58 && progressPct.value < 74);
const isKickPhase = computed(() => kickSimulationActive.value || progressPct.value >= 92);

let animFrameId: number | null = null;
let lastTimestamp = 0;
let lastSyncTime = 0;
let flowPhase = 0;
let activeHotspots: Hotspot[] = [];

// Sync depth/MW/kick state to Rust physics engine
function syncStoreWithMovie(force = false) {
  const now = performance.now();
  if (!force && now - lastSyncTime < 280) return;
  lastSyncTime = now;

  const d = simDepthM.value;
  state.params.tvd_m = Math.max(10, Math.round(d));

  if (d <= 250) {
    state.params.mud_weight_sg = 1.08;
    state.params.hole_diameter_in = 26.0;
  } else if (d <= 1650) {
    state.params.mud_weight_sg = 1.15;
    state.params.hole_diameter_in = 17.5;
  } else if (d <= 3200) {
    state.params.mud_weight_sg = 1.98;
    state.params.hole_diameter_in = 12.25;
  } else {
    state.params.mud_weight_sg = isKickPhase.value ? 1.32 : 1.48;
    state.params.hole_diameter_in = 8.5;
  }

  state.params.simulate_kick_offset_bar = isKickPhase.value ? 45.0 : null;
  refreshTelemetry();
}

function jumpToChapter(ch: Chapter) {
  kickSimulationActive.value = ch.id === 6;
  progressPct.value = ch.startPct + 0.5;
  syncStoreWithMovie(true);
}

function togglePlay() {
  isPlaying.value = !isPlaying.value;
}

function replay() {
  kickSimulationActive.value = false;
  progressPct.value = 0;
  isPlaying.value = true;
  syncStoreWithMovie(true);
}

function toggleKickSimulation() {
  kickSimulationActive.value = !kickSimulationActive.value;
  if (kickSimulationActive.value) {
    progressPct.value = 94;
  }
  syncStoreWithMovie(true);
}

watch(progressPct, () => {
  syncStoreWithMovie(false);
});

function handleCanvasMouseMove(e: MouseEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  const hit = activeHotspots.find(
    (h) => mx >= h.x && mx <= h.x + h.w && my >= h.y && my <= h.y + h.h
  );
  if (hit) {
    canvas.style.cursor = "pointer";
    hoverTooltip.value = {
      id: hit.id,
      labelAr: hit.labelAr,
      labelEn: hit.labelEn,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    setHoveredEquipment(hit.id);
  } else {
    canvas.style.cursor = "default";
    hoverTooltip.value = null;
    setHoveredEquipment(null);
  }
}

function handleCanvasClick(e: MouseEvent) {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;

  const hit = activeHotspots.find(
    (h) => mx >= h.x && mx <= h.x + h.w && my >= h.y && my <= h.y + h.h
  );
  if (hit) {
    openEquipmentDrawer(hit.id);
  }
}

function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);

  const surfaceY = 175;
  const wellCenterX = w * 0.48;
  const maxWellDepthPx = h - surfaceY - 26;
  const depthToY = (m: number) => surfaceY + (m / 3500) * maxWellDepthPx;

  // 1. Sky & Rig Pad
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surfaceY);
  skyGrad.addColorStop(0, "#09101f");
  skyGrad.addColorStop(1, "#162238");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, surfaceY);

  // Desert horizon glow
  ctx.fillStyle = "#334155";
  ctx.fillRect(0, surfaceY - 6, w, 6);

  // 2. Geological Formations (Subsurface)
  const formations = state.formations.length
    ? state.formations
    : [
        { id: "1", name_ar: "الميو-بليوسين", name_en: "Mio-Pliocene", top_m: 0, bottom_m: 250, color_hex: "#D97706" },
        { id: "2", name_ar: "السينوني / التوروني", name_en: "Senonian/Turonian", top_m: 250, bottom_m: 1100, color_hex: "#94A3B8" },
        { id: "3", name_ar: "الألبيان (مياه جوفية)", name_en: "Albian Aquifer", top_m: 1100, bottom_m: 1600, color_hex: "#0284C7" },
        { id: "4", name_ar: "الجوراسي / اللياس", name_en: "Jurassic/Lias", top_m: 1600, bottom_m: 2400, color_hex: "#64748B" },
        { id: "5", name_ar: "الملح الثلاثي", name_en: "Trias Salifère", top_m: 2400, bottom_m: 3150, color_hex: "#CBD5E1" },
        { id: "6", name_ar: "الترياس الطيني (TAG)", name_en: "TAG Seal", top_m: 3150, bottom_m: 3300, color_hex: "#475569" },
        { id: "7", name_ar: "مكمن الكمبري (Ra/Ri)", name_en: "Cambrian Reservoir", top_m: 3300, bottom_m: 3500, color_hex: "#B45309" },
      ];

  for (const f of formations) {
    const y1 = depthToY(f.top_m);
    const y2 = depthToY(f.bottom_m);
    ctx.fillStyle = f.color_hex;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(0, y1, w, y2 - y1);
    ctx.globalAlpha = 1.0;

    // Layer divider
    ctx.strokeStyle = "rgba(148,163,184,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y1);
    ctx.lineTo(w, y1);
    ctx.stroke();

    // Formation labels on left & right
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 11px Cairo, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(f.name_ar, w - 16, y1 + (y2 - y1) / 2 + 4);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px monospace";
    ctx.textAlign = "left";
    ctx.fillText(`${f.top_m}m`, 14, y1 + 14);
  }

  // 3. Wellbore & Casing Strings
  const currentDepth = simDepthM.value;
  const bitY = depthToY(currentDepth);

  // Open hole / Cased hole background
  const drawBoreSection = (topM: number, botM: number, halfW: number) => {
    const actualBot = Math.min(botM, currentDepth);
    if (actualBot <= topM) return;
    const y1 = depthToY(topM);
    const y2 = depthToY(actualBot);
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(wellCenterX - halfW, y1, halfW * 2, y2 - y1);
  };

  drawBoreSection(0, 100, 34);
  drawBoreSection(100, 1650, 26);
  drawBoreSection(1650, 3200, 20);
  drawBoreSection(3200, 3500, 14);

  // Installed Casing Walls
  const drawCasing = (topM: number, botM: number, halfW: number, color: string) => {
    const y1 = depthToY(topM);
    const y2 = depthToY(botM);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wellCenterX - halfW, y1);
    ctx.lineTo(wellCenterX - halfW, y2);
    ctx.moveTo(wellCenterX + halfW, y1);
    ctx.lineTo(wellCenterX + halfW, y2);
    ctx.stroke();
  };

  if (currentDepth >= 100) drawCasing(0, 100, 32, "#94a3b8"); // 18-5/8"
  if (currentDepth >= 1650) drawCasing(0, 1650, 24, "#cbd5e1"); // 13-3/8"
  if (progressPct.value >= 58) {
    // 9-5/8" Intermediate Casing running/set
    const casingProgress = isCementingPhase.value
      ? Math.min(1, (progressPct.value - 58) / 5)
      : 1;
    const casingBot = casingProgress * 3200;
    drawCasing(0, casingBot, 18, "#f59e0b");

    // Cement Slurry Animation during Chapter 4 (58-74%)
    if (isCementingPhase.value) {
      const cemPhase = Math.max(0, (progressPct.value - 63) / 11);
      // Cement in annulus rising from 3200m up to 1650m
      const cemTopM = 3200 - cemPhase * 1550;
      const cy1 = depthToY(cemTopM);
      const cy2 = depthToY(3200);
      ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
      ctx.fillRect(wellCenterX - 21, cy1, 4, cy2 - cy1);
      ctx.fillRect(wellCenterX + 17, cy1, 4, cy2 - cy1);

      // Wiper plug moving down inside casing
      const plugY = depthToY(Math.min(3200, cemPhase * 3200));
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(wellCenterX - 14, plugY - 4, 28, 8);
    } else if (progressPct.value >= 74) {
      // Hardened cement sheath
      const cy1 = depthToY(1650);
      const cy2 = depthToY(3200);
      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      ctx.fillRect(wellCenterX - 21, cy1, 3, cy2 - cy1);
      ctx.fillRect(wellCenterX + 18, cy1, 3, cy2 - cy1);
    }
  }

  // 4. Drill String, Mud Flow & Cuttings (when not cementing)
  if (!isCementingPhase.value) {
    // Drill pipe
    ctx.fillStyle = "#64748b";
    ctx.fillRect(wellCenterX - 5, surfaceY - 35, 10, bitY - (surfaceY - 35));

    // Animated mud flow down inside drill pipe
    ctx.strokeStyle = "#06b6d4";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -flowPhase * 2;
    ctx.beginPath();
    ctx.moveTo(wellCenterX, surfaceY - 25);
    ctx.lineTo(wellCenterX, bitY - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated cuttings & mud returning up the annulus
    const halfAnnulus = currentDepth > 3200 ? 11 : currentDepth > 1650 ? 15 : 20;
    const numCuttings = 18;
    for (let i = 0; i < numCuttings; i++) {
      const frac = ((i / numCuttings) + (flowPhase * 0.008)) % 1;
      const cy = bitY - frac * (bitY - surfaceY);
      const side = i % 2 === 0 ? -1 : 1;
      const cx = wellCenterX + side * (8 + (i % 3) * (halfAnnulus / 4));
      ctx.fillStyle = isKickPhase.value && i % 3 === 0 ? "#ef4444" : "#f59e0b";
      ctx.beginPath();
      ctx.arc(cx, cy, isKickPhase.value && i % 3 === 0 ? 4.5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drill Bit at bottomhole
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.moveTo(wellCenterX - 11, bitY - 10);
    ctx.lineTo(wellCenterX + 11, bitY - 10);
    ctx.lineTo(wellCenterX + 7, bitY);
    ctx.lineTo(wellCenterX - 7, bitY);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Surface Rig Equipment & Hotspots
  const hotspots: Hotspot[] = [];

  // Derrick / Mast
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(wellCenterX - 24, surfaceY - 6);
  ctx.lineTo(wellCenterX - 10, 20);
  ctx.lineTo(wellCenterX + 10, 20);
  ctx.lineTo(wellCenterX + 24, surfaceY - 6);
  ctx.stroke();
  // Cross braces
  for (let y = 45; y < surfaceY - 15; y += 30) {
    ctx.beginPath();
    ctx.moveTo(wellCenterX - 16, y);
    ctx.lineTo(wellCenterX + 16, y);
    ctx.stroke();
  }
  hotspots.push({
    id: "derrick_mast",
    labelAr: "برج الحفر (2000 HP)",
    labelEn: "Derrick / Mast",
    x: wellCenterX - 28,
    y: 16,
    w: 56,
    h: 95,
  });

  // Top Drive (bobbing slightly while drilling)
  const tdsY = 62 + Math.sin(flowPhase * 0.15) * 6;
  ctx.fillStyle = "#ea580c";
  ctx.fillRect(wellCenterX - 12, tdsY, 24, 22);
  ctx.strokeStyle = "#fed7aa";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(wellCenterX - 12, tdsY, 24, 22);
  hotspots.push({
    id: "top_drive",
    labelAr: "محرك التدوير العلوي (TDS)",
    labelEn: "Top Drive System",
    x: wellCenterX - 16,
    y: tdsY - 4,
    w: 32,
    h: 30,
  });

  // BOP Stack at Wellhead
  ctx.fillStyle = isKickPhase.value ? "#ef4444" : "#b91c1c";
  ctx.fillRect(wellCenterX - 18, surfaceY - 28, 36, 22);
  ctx.strokeStyle = isKickPhase.value ? "#fef08a" : "#fca5a5";
  ctx.lineWidth = isKickPhase.value ? 2.5 : 1.5;
  ctx.strokeRect(wellCenterX - 18, surfaceY - 28, 36, 22);
  hotspots.push({
    id: "annular_preventer",
    labelAr: isKickPhase.value ? "BOP مغلق (حالة طوارئ)" : "مجموعة مانع الانفجار (BOP)",
    labelEn: "10,000 psi BOP Stack",
    x: wellCenterX - 22,
    y: surfaceY - 32,
    w: 44,
    h: 30,
  });

  // Mud Pumps (Right of Rig)
  const pumpX = wellCenterX + 125;
  const pumpY = surfaceY - 44;
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "#06b6d4";
  ctx.lineWidth = 2;
  ctx.fillRect(pumpX, pumpY, 72, 38);
  ctx.strokeRect(pumpX, pumpY, 72, 38);
  ctx.fillStyle = "#06b6d4";
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MUD PUMPS", pumpX + 36, pumpY + 23);

  // Standpipe line from Mud Pump to Top Drive
  ctx.strokeStyle = "#06b6d4";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pumpX, pumpY + 18);
  ctx.lineTo(wellCenterX + 34, pumpY + 18);
  ctx.lineTo(wellCenterX + 34, tdsY + 10);
  ctx.lineTo(wellCenterX + 12, tdsY + 10);
  ctx.stroke();

  hotspots.push({
    id: "mud_pumps",
    labelAr: "مضخات الطين الثلاثية",
    labelEn: "Triplex Mud Pumps",
    x: pumpX,
    y: pumpY,
    w: 72,
    h: 38,
  });

  // Shale Shaker & Solids Control (Left of Rig)
  const shakerX = wellCenterX - 210;
  const shakerY = surfaceY - 42;
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 2;
  ctx.fillRect(shakerX, shakerY, 84, 36);
  ctx.strokeRect(shakerX, shakerY, 84, 36);
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SHALE SHAKER", shakerX + 42, shakerY + 22);

  // Flow line from BOP to Shale Shaker
  ctx.strokeStyle = isKickPhase.value ? "#ef4444" : "#f59e0b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wellCenterX - 18, surfaceY - 18);
  ctx.lineTo(shakerX + 84, shakerY + 18);
  ctx.stroke();

  hotspots.push({
    id: "shale_shaker",
    labelAr: "الهزاز الصخري (Shale Shaker)",
    labelEn: "Shale Shaker",
    x: shakerX,
    y: shakerY,
    w: 84,
    h: 36,
  });

  // Drill Bit Hotspot
  if (!isCementingPhase.value) {
    hotspots.push({
      id: "drill_bits",
      labelAr: "رأس الحفر (Drill Bit)",
      labelEn: "Drill Bit",
      x: wellCenterX - 18,
      y: bitY - 18,
      w: 36,
      h: 26,
    });
  }

  // Highlight hovered hotspot
  if (hoverTooltip.value) {
    const hSpot = hotspots.find((h) => h.id === hoverTooltip.value?.id);
    if (hSpot) {
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.strokeRect(hSpot.x - 3, hSpot.y - 3, hSpot.w + 6, hSpot.h + 6);
    }
  }

  activeHotspots = hotspots;
}

function tick(timestamp: number) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  if (isPlaying.value) {
    flowPhase += dt * 35 * speedMultiplier.value;
    if (!kickSimulationActive.value) {
      // ~55 seconds full movie at 1x speed
      progressPct.value += dt * (100 / 55) * speedMultiplier.value;
      if (progressPct.value >= 100) {
        progressPct.value = 100;
        isPlaying.value = false;
      }
    }
  }

  const canvas = canvasRef.value;
  if (canvas) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      drawScene(ctx, canvas.width, canvas.height);
    }
  }

  animFrameId = requestAnimationFrame(tick);
}

onMounted(() => {
  syncStoreWithMovie(true);
  animFrameId = requestAnimationFrame(tick);
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  state.params.simulate_kick_offset_bar = null;
});
</script>

<template>
  <div class="movie-view">
    <!-- Top Info & Kick Toggle -->
    <div class="movie-header">
      <div>
        <h2 class="movie-title">
          🎬 محاكاة الحفر التفاعلية — حاسي مسعود | Interactive Drilling Movie
        </h2>
        <div class="chapter-badge-row">
          <span class="badge badge-gold">{{ currentChapter.titleAr }}</span>
          <span class="mono depth-readout">
            Depth: {{ simDepthM.toFixed(0) }} m TVD • Hole: {{ state.params.hole_diameter_in }}"
          </span>
        </div>
      </div>

      <button
        class="kick-toggle-btn"
        :class="{ active: isKickPhase }"
        @click="toggleKickSimulation"
      >
        <span>🚨</span>
        <span>{{ isKickPhase ? "إيقاف محاكاة التدفق (Kick)" : "محاكاة تدفق غازي (Gas Kick & BOP)" }}</span>
      </button>
    </div>

    <!-- Canvas Stage -->
    <div class="canvas-stage">
      <canvas
        ref="canvasRef"
        width="920"
        height="500"
        class="drilling-canvas"
        @mousemove="handleCanvasMouseMove"
        @mouseleave="hoverTooltip = null"
        @click="handleCanvasClick"
      ></canvas>

      <!-- Floating Hotspot Tooltip -->
      <div
        v-if="hoverTooltip"
        class="canvas-tooltip"
        :style="{ left: `${hoverTooltip.x + 12}px`, top: `${hoverTooltip.y - 12}px` }"
      >
        <div class="tt-ar">{{ hoverTooltip.labelAr }}</div>
        <div class="tt-en ltr-inline">{{ hoverTooltip.labelEn }} • انقر للفحص</div>
      </div>

      <!-- Live Narration Subtitles Overlay -->
      <div class="subtitle-overlay" :class="{ kick: isKickPhase }">
        <div class="sub-ar">{{ currentChapter.subtitleAr }}</div>
        <div class="sub-en ltr-inline">{{ currentChapter.subtitleEn }}</div>
      </div>
    </div>

    <!-- Video Player Controls & Timeline Scrubber -->
    <div class="player-controls">
      <div class="scrubber-row">
        <input
          v-model.number="progressPct"
          type="range"
          min="0"
          max="100"
          step="0.2"
          class="scrubber-slider"
        />
      </div>

      <div class="controls-row">
        <div class="playback-btns">
          <button class="ctrl-btn primary" @click="togglePlay">
            {{ isPlaying ? "⏸ إيقاف مؤقت" : "▶ تشغيل" }}
          </button>
          <button class="ctrl-btn" @click="replay">↺ إعادة</button>

          <div class="speed-group">
            <button
              v-for="spd in [0.5, 1, 2, 4]"
              :key="spd"
              class="spd-btn mono"
              :class="{ active: speedMultiplier === spd }"
              @click="speedMultiplier = spd"
            >
              {{ spd }}x
            </button>
          </div>
        </div>

        <div class="chapter-pills">
          <button
            v-for="ch in chapters"
            :key="ch.id"
            class="ch-pill"
            :class="{ active: currentChapter.id === ch.id }"
            @click="jumpToChapter(ch)"
          >
            {{ ch.id }}. {{ ch.titleAr.split(".")[1]?.trim() || ch.titleAr }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.movie-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 16px 20px;
  overflow-y: auto;
}

.movie-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.movie-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary);
}

.chapter-badge-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 6px;
}

.depth-readout {
  font-size: 0.82rem;
  color: var(--info-cyan);
  font-weight: 700;
}

.kick-toggle-btn {
  background: var(--bg-secondary);
  border: 1px solid rgba(239, 68, 68, 0.45);
  color: #fca5a5;
  padding: 8px 14px;
  border-radius: 8px;
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 0.82rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}

.kick-toggle-btn.active,
.kick-toggle-btn:hover {
  background: rgba(239, 68, 68, 0.22);
  border-color: var(--gas-red);
  color: #fff;
}

.canvas-stage {
  position: relative;
  flex: 1;
  min-height: 380px;
  background: #070c17;
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.drilling-canvas {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.canvas-tooltip {
  position: absolute;
  pointer-events: none;
  background: rgba(11, 17, 32, 0.94);
  border: 1px solid var(--oil-gold);
  border-radius: 8px;
  padding: 6px 10px;
  z-index: 10;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
}

.tt-ar {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--oil-gold);
}

.tt-en {
  font-size: 0.7rem;
  color: var(--text-secondary);
}

.subtitle-overlay {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  width: min(760px, 92%);
  background: rgba(11, 17, 32, 0.88);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 10px 16px;
  text-align: center;
  backdrop-filter: blur(4px);
}

.subtitle-overlay.kick {
  border-color: var(--gas-red);
  background: rgba(69, 10, 10, 0.88);
}

.sub-ar {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sub-en {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 3px;
}

.player-controls {
  background: var(--bg-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.scrubber-slider {
  width: 100%;
  accent-color: var(--oil-gold);
  cursor: pointer;
}

.controls-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.playback-btns {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ctrl-btn {
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
  padding: 6px 14px;
  border-radius: 7px;
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 0.82rem;
  cursor: pointer;
}

.ctrl-btn.primary {
  background: var(--oil-gold);
  color: #0b1120;
  border-color: var(--oil-gold);
  font-weight: 700;
}

.speed-group {
  display: flex;
  gap: 4px;
  margin-right: 6px;
}

.spd-btn {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 0.75rem;
  cursor: pointer;
}

.spd-btn.active {
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}

.chapter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ch-pill {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  padding: 5px 10px;
  border-radius: 6px;
  font-family: var(--font-sans);
  font-size: 0.74rem;
  cursor: pointer;
}

.ch-pill.active {
  background: rgba(245, 158, 11, 0.16);
  border-color: var(--oil-gold);
  color: var(--oil-gold);
  font-weight: 700;
}
</style>
