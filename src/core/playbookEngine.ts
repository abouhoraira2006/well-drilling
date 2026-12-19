import type {
  CampaignState,
  CampaignStepOutput,
  KillSheetResult,
} from "../types/physics";

export type PlaybookStepStatus = "done" | "active" | "warning" | "pending";

export interface PlaybookStep {
  id: string;
  stage: number;
  title: string;
  instruction: string;
  targetValue?: string;
  status: PlaybookStepStatus;
}

/**
 * Extensible, physics-driven interactive procedure playbook.
 * Dynamically adapts instructions and recovery targets to live wellbore numbers
 * (MW, TVD, SIDPP, SICP, BHP vs Pp/Pf, hazards, and user mistakes).
 */
export type GuidedControlId =
  | "bop"
  | "choke"
  | "kill_mud"
  | "mw"
  | "spm"
  | "wob"
  | "rpm"
  | "replace_bit"
  | "drill";

/**
 * Returns the exact set of bottom-bar controls that should glow when
 * "Highlight Guided Controls" is enabled in Settings.
 */
export function computeGuidedHighlightIds(params: {
  st: CampaignState;
  out: CampaignStepOutput | null;
  killSheet: KillSheetResult | null;
  mode: "drilling" | "well_control";
}): Set<GuidedControlId> {
  const { st, out, killSheet, mode } = params;
  const ids = new Set<GuidedControlId>();
  const tvd = Math.max(1, st.tvd_m);
  const ppBar = out?.well_control.pore_pressure_bar ?? 0;
  const pfBar = out?.well_control.fracture_pressure_bar ?? 9999;
  const spm = Math.round(st.flow_in_lpm / 18.8);
  const estKillMw =
    killSheet?.kill_mud_weight_sg ??
    st.mud_weight_sg + Math.max(0, st.sidpp_bar) / (0.0981 * tvd);

  if (mode === "well_control") {
    const kickDetected = st.kick_active || st.pit_gain_m3 > 0.3 || st.flow_out_pct > 105;
    if (kickDetected && !st.bop_closed) {
      ids.add("bop");
      if (st.rpm > 5) ids.add("rpm");
      return ids;
    }
    if (st.bop_closed && st.kick_active) {
      if (st.mud_weight_sg < estKillMw - 0.02) {
        ids.add("mw");
      }
      if (!st.choke_open || st.bhp_bar < ppBar - 1.5 || (st.last_casing_shoe_m > 0 && st.sicp_bar > st.maasp_bar)) {
        ids.add("choke");
      }
      if (spm < 20) {
        ids.add("spm");
      }
      ids.add("kill_mud");
    }
    return ids;
  }

  // Drilling mode
  if (st.kick_active) {
    if (!st.bop_closed) {
      ids.add("bop");
    } else {
      ids.add("mw");
      ids.add("kill_mud");
    }
    return ids;
  }
  if (st.salt_creep_active) {
    ids.add("mw");
  }
  if (st.pack_off_active) {
    ids.add("spm");
  }
  if (st.lost_circulation_active || st.bhp_bar >= pfBar - 5) {
    ids.add("mw");
    ids.add("spm");
  }
  if (st.bit_health_pct < 25) {
    ids.add("replace_bit");
  }
  if (st.op_state === "drilling" && (st.wob_tons < 2 || st.rpm < 20)) {
    if (st.wob_tons < 2) ids.add("wob");
    if (st.rpm < 20) ids.add("rpm");
  }
  return ids;
}

export function buildPlaybookSteps(params: {
  st: CampaignState;
  out: CampaignStepOutput | null;
  killSheet: KillSheetResult | null;
  mode: "drilling" | "well_control";
  locale: string;
  properShutInDone: boolean;
  wellSecured: boolean;
}): PlaybookStep[] {
  const { st, out, killSheet, mode, locale, properShutInDone, wellSecured } = params;
  const isAr = locale === "ar";
  const isFr = locale === "fr";

  const tvd = Math.max(1, st.tvd_m);
  const ppBar = out?.well_control.pore_pressure_bar ?? 0;
  const pfBar = out?.well_control.fracture_pressure_bar ?? 9999;
  const bhpBar = st.bhp_bar;
  const sppBar = out?.hydraulics.standpipe_pressure_bar ?? 0;
  const spm = Math.round(st.flow_in_lpm / 18.8);

  // Dynamic Kill Mud Weight calculated live from current TVD & SIDPP
  const estKillMw =
    killSheet?.kill_mud_weight_sg ??
    st.mud_weight_sg + Math.max(0, st.sidpp_bar) / (0.0981 * tvd);

  // ------------------------------------------------------------------
  // 1. WELL CONTROL (IWCF) INTERACTIVE PLAYBOOK
  // ------------------------------------------------------------------
  if (mode === "well_control") {
    const kickDetected = st.kick_active || st.pit_gain_m3 > 0.3 || st.flow_out_pct > 105;
    const isShutIn = st.bop_closed;
    const killMudReady = st.mud_weight_sg >= estKillMw - 0.02;
    const circulating = isShutIn && spm >= 20 && st.choke_open;
    const underbalanced = bhpBar < ppBar - 1.5;
    const overFracture = st.last_casing_shoe_m > 0 && st.sicp_bar > st.maasp_bar && st.maasp_bar > 0;

    const steps: PlaybookStep[] = [];

    // Step 1: Detect Kick & Stop Rotation/Pumps
    const step1Done = kickDetected && st.rpm <= 5 && (isShutIn || spm <= 5);
    steps.push({
      id: "wc_detect",
      stage: 1,
      title: isAr ? "كشف الرفسة وإيقاف الحفر" : isFr ? "Détecter le kick & stopper" : "Detect Kick & Stop Drilling",
      instruction: isAr
        ? "راقب زيادة الحوض (Pit Gain) والتدفق الخارج. أوقف الدوران (RPM = 0) والمضخات عند التأكد."
        : isFr
          ? "Surveillez le gain de bassin. Arrêtez la rotation (RPM = 0) et les pompes."
          : "Monitor Pit Gain & Flow Out. Stop rotation (RPM = 0) and pumps on positive kick.",
      targetValue: `Gain: ${st.pit_gain_m3.toFixed(2)} m³ | Flow: ${st.flow_out_pct.toFixed(0)}%`,
      status: step1Done ? "done" : kickDetected ? "active" : "pending",
    });

    // Step 2: Shut In Well (Close BOP)
    const step2Warn = kickDetected && !isShutIn && st.pit_gain_m3 > 1.2;
    steps.push({
      id: "wc_shutin",
      stage: 2,
      title: isAr ? "إغلاق البئر (إغلاق BOP)" : isFr ? "Fermer le puits (BOP)" : "Shut In Well (Close BOP)",
      instruction: step2Warn
        ? isAr
          ? "خطر! الرفسة تتوسع — اضغط «إغلاق BOP» فوراً في الشريط السفلي لمنع الانفجار."
          : isFr
            ? "Urgence ! Fermez le BOP immédiatement pour stopper l'éruption."
            : "Urgent! Kick is expanding — click 'Close BOP' immediately to prevent blowout."
        : isAr
          ? "أغلق مانع الانفجار (BOP) لعزل البئر وتثبيت الضغوط."
          : isFr
            ? "Fermez le BOP pour isoler le puits et stabiliser les pressions."
            : "Close the BOP to isolate the wellbore and stabilize shut-in pressures.",
      targetValue: isShutIn ? "BOP: CLOSED" : "BOP: OPEN → CLOSE",
      status: isShutIn || properShutInDone ? "done" : step2Warn ? "warning" : kickDetected ? "active" : "pending",
    });

    // Step 3: Record SIDPP & SICP & Calculate Kill MW
    const pressuresReady = isShutIn && (st.sidpp_bar > 0 || st.sicp_bar > 0);
    steps.push({
      id: "wc_read",
      stage: 3,
      title: isAr ? "قراءة SIDPP / SICP وحساب طين القتل" : isFr ? "Lire SIDPP/SICP & Densité" : "Read SIDPP / SICP & Kill MW",
      instruction: isAr
        ? `اضبط كثافة الطين (MW) إلى الكثافة المطلوبة لقتل البئر وموازنة ضغط الطبقة (${ppBar.toFixed(0)} bar).`
        : isFr
          ? `Ajustez la densité (MW) pour équilibrer la pression de pore (${ppBar.toFixed(0)} bar).`
          : `Raise Mud Weight (MW) to Kill MW to balance formation pressure (${ppBar.toFixed(0)} bar).`,
      targetValue: `Kill MW ≥ ${estKillMw.toFixed(2)} g/cm³`,
      status: killMudReady && isShutIn ? "done" : pressuresReady ? "active" : "pending",
    });

    // Step 4: Circulate Kill Mud & Control Choke
    const step4Warn = underbalanced || overFracture;
    steps.push({
      id: "wc_circulate",
      stage: 4,
      title: isAr ? "تدوير طين القتل ومراقبة الخانق" : isFr ? "Circuler boue lourde & Duse" : "Circulate Kill Mud & Choke",
      instruction: underbalanced
        ? isAr
          ? `تنبيه: BHP (${bhpBar.toFixed(0)} bar) أقل من Pp (${ppBar.toFixed(0)} bar)! ارفع MW أو أغلق الخانق جزئياً.`
          : isFr
            ? `Alerte : BHP < Pp (${ppBar.toFixed(0)} bar) ! Augmentez MW ou fermez la duse.`
            : `Warning: BHP (${bhpBar.toFixed(0)} bar) < Pp (${ppBar.toFixed(0)} bar)! Raise MW or choke back.`
        : overFracture
          ? isAr
            ? `خطر تشقق الحذاء! SICP تجاوز MAASP (${st.maasp_bar.toFixed(0)} bar) — افتح الخانق لتخفيف الضغط.`
            : isFr
              ? `Risque fracture sabot ! SICP > MAASP (${st.maasp_bar.toFixed(0)} bar) — ouvrez la duse.`
              : `Shoe fracture risk! SICP > MAASP (${st.maasp_bar.toFixed(0)} bar) — open choke.`
          : isAr
            ? "افتح الخانق واضغط «ضخ طين القتل» مع سرعة مضخات بطيئة (30–50 SPM) مع إبقاء BHP ≥ Pp."
            : isFr
              ? "Ouvrez la duse et pompez la boue de contrôle (30–50 SPM) en gardant BHP ≥ Pp."
              : "Open choke and click 'Pump Kill Mud' at slow pump rate (30–50 SPM) keeping BHP ≥ Pp.",
      targetValue: `BHP: ${bhpBar.toFixed(0)} / Pp: ${ppBar.toFixed(0)} bar | SPM: ${spm}`,
      status: wellSecured ? "done" : step4Warn ? "warning" : circulating || (isShutIn && killMudReady) ? "active" : "pending",
    });

    // Step 5: Verify Well Secured
    steps.push({
      id: "wc_secure",
      stage: 5,
      title: isAr ? "تأمين البئر وفتح الـ BOP" : isFr ? "Puits sécurisé & Ouvrir BOP" : "Secure Well & Open BOP",
      instruction: isAr
        ? "بعد تصفير SIDPP وSICP وتوازن البئر، يمكنك فتح BOP بأمان واستئناف العمليات."
        : isFr
          ? "Une fois SIDPP/SICP à zéro, ouvrez le BOP en toute sécurité."
          : "Once SIDPP/SICP reach zero and well is balanced, safely open BOP.",
      targetValue: `SICP: ${st.sicp_bar.toFixed(1)} bar | SIDPP: ${st.sidpp_bar.toFixed(1)} bar`,
      status: wellSecured && !st.kick_active ? "done" : "pending",
    });

    return steps;
  }

  // ------------------------------------------------------------------
  // 2. WELL DRILLING INTERACTIVE PLAYBOOK (DYNAMIC HAZARD & STAGE GUIDE)
  // ------------------------------------------------------------------
  const steps: PlaybookStep[] = [];
  let stage = 1;

  // Active Hazard Recovery Steps (highest priority!)
  if (st.kick_active) {
    steps.push({
      id: "dr_kick_recover",
      stage: stage++,
      title: isAr ? "طوارئ: رفسة غاز (Kick)!" : isFr ? "Urgence : Venue (Kick) !" : "Emergency: Gas Kick!",
      instruction: !st.bop_closed
        ? isAr
          ? "أغلق BOP فوراً من الشريط السفلي، ثم ارفع كثافة الطين لموازنة ضغط المكمن."
          : isFr
            ? "Fermez le BOP immédiatement, puis augmentez la densité (MW)."
            : "Close BOP immediately from the control bar, then raise MW to balance pore pressure."
        : isAr
          ? `البئر مغلق — ارفع MW إلى ≥ ${estKillMw.toFixed(2)} g/cm³ واضغط «ضخ طين القتل».`
          : isFr
            ? `Puits fermé — montez MW ≥ ${estKillMw.toFixed(2)} g/cm³ et pompez la boue lourde.`
            : `Well shut in — raise MW ≥ ${estKillMw.toFixed(2)} g/cm³ and click 'Pump Kill Mud'.`,
      targetValue: `Kill MW ≥ ${estKillMw.toFixed(2)} g/cm³ | Pp: ${ppBar.toFixed(0)} bar`,
      status: "warning",
    });
  }

  if (st.salt_creep_active) {
    steps.push({
      id: "dr_salt_recover",
      stage: stage++,
      title: isAr ? "معالجة زحف الملح الثلاثي" : isFr ? "Traiter le fluage du sel" : "Mitigate Trias Salt Creep",
      instruction: isAr
        ? "الضغط الهيدروستاتيكي غير كافٍ في طبقة الملح. ارفع كثافة الطين (MW) فوراً إلى 1.98 جم/سم³."
        : isFr
          ? "Densité insuffisante dans le sel. Montez MW immédiatement à 1.98 g/cm³."
          : "Hydrostatic pressure too low in Trias Salt. Raise MW immediately to 1.98 g/cm³.",
      targetValue: `MW: ${st.mud_weight_sg.toFixed(2)} → 1.98 g/cm³`,
      status: "warning",
    });
  }

  if (st.pack_off_active) {
    steps.push({
      id: "dr_packoff_recover",
      stage: stage++,
      title: isAr ? "معالجة انسداد الفتات (Pack-Off)" : isFr ? "Débloquer le bourrage" : "Clear Cuttings Pack-Off",
      instruction: isAr
        ? "سرعة المضخات ضعيفة لتنظيف البئر. ارفع SPM إلى 120 على الأقل لتدوير الفتات."
        : isFr
          ? "Débit pompe trop faible. Montez les SPM à ≥ 120."
          : "Pump rate too low for hole cleaning. Increase SPM to at least 120.",
      targetValue: `SPM: ${spm} → ≥ 120`,
      status: "warning",
    });
  }

  if (st.lost_circulation_active) {
    steps.push({
      id: "dr_loss_recover",
      stage: stage++,
      title: isAr ? "معالجة فقدان سائل الحفر" : isFr ? "Traiter la perte de boue" : "Mitigate Lost Circulation",
      instruction: isAr
        ? `ECD مرتفع قرب ضغط التشقق (${pfBar.toFixed(0)} bar). خفّض MW أو قلل SPM تدريجياً.`
        : isFr
          ? `ECD proche de la fracture (${pfBar.toFixed(0)} bar). Réduisez MW ou SPM.`
          : `ECD near fracture (${pfBar.toFixed(0)} bar). Reduce MW or lower SPM gradually.`,
      targetValue: `BHP: ${bhpBar.toFixed(0)} < Pf: ${pfBar.toFixed(0)} bar`,
      status: "warning",
    });
  }

  // Normal Drilling Procedure Guidance
  const paramsOk = st.wob_tons >= 2 && st.rpm >= 20 && spm >= 60;
  steps.push({
    id: "dr_params",
    stage: stage++,
    title: isAr ? "ضبط معطيات الحفر المثالية" : isFr ? "Paramètres de forage" : "Set Drilling Parameters",
    instruction: isAr
      ? "حافظ على وزن مناسب (WOB: 8–18 t) ودوران (RPM: 80–130) وضخ كافٍ (SPM ≥ 100)."
      : isFr
        ? "Maintenez WOB (8–18 t), RPM (80–130) et pompes (SPM ≥ 100)."
        : "Maintain balanced WOB (8–18 t), RPM (80–130), and pumps (SPM ≥ 100).",
    targetValue: `WOB: ${st.wob_tons.toFixed(1)}t | RPM: ${st.rpm.toFixed(0)} | SPM: ${spm}`,
    status: paramsOk ? "done" : "active",
  });

  if (st.bit_health_pct < 35) {
    steps.push({
      id: "dr_bit_swap",
      stage: stage++,
      title: isAr ? "تبديل الـ BIT المتآكل" : isFr ? "Remplacer le trépan" : "Replace Worn Drill Bit",
      instruction: isAr
        ? `صحة الـ BIT منخفضة (${st.bit_health_pct.toFixed(0)}%). اضغط «تبديل الـ BIT» لاستعادة سرعة الحفر.`
        : isFr
          ? `État du trépan bas (${st.bit_health_pct.toFixed(0)}%). Remplacez-le.`
          : `Bit health is low (${st.bit_health_pct.toFixed(0)}%). Click 'Replace Bit' to restore ROP.`,
      targetValue: `Bit: ${st.bit_health_pct.toFixed(0)}%`,
      status: st.bit_health_pct < 20 ? "warning" : "active",
    });
  }

  steps.push({
    id: "dr_casing",
    stage: stage++,
    title: isAr ? "التغليف والتسميت عند الأعماق المحددة" : isFr ? "Tubage & Cimentation" : "Casing & Cementing Milestones",
    instruction: isAr
      ? `الهدف التالي للتغليف عند عمق ${st.next_casing_depth_m.toFixed(0)} م (ضغط المضخات الحالي ${sppBar.toFixed(0)} bar).`
      : isFr
        ? `Prochain sabot prévu à ${st.next_casing_depth_m.toFixed(0)} m.`
        : `Next casing shoe target at ${st.next_casing_depth_m.toFixed(0)} m.`,
    targetValue: `${st.tvd_m.toFixed(0)} / ${st.next_casing_depth_m.toFixed(0)} m`,
    status: st.op_state === "casing_and_cementing" ? "active" : st.tvd_m >= 3500 ? "done" : "pending",
  });

  return steps;
}
