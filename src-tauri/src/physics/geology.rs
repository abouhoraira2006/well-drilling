use serde::{Deserialize, Serialize};

use super::{bar_to_psi, m_to_ft, ppg_to_sg, sg_to_ppg, GRAVITY};

/// Geological formation layer in the Hassi Messaoud field (0 - 3,500 m TVD).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Formation {
    pub id: String,
    pub name_en: String,
    pub name_ar: String,
    pub top_m: f64,
    pub bottom_m: f64,
    pub lithology_en: String,
    pub lithology_ar: String,
    pub hazards_en: String,
    pub hazards_ar: String,
    /// Relative rock hardness / drillability factor (1.0 = soft, 10.0 = very hard abrasive quartzitic sandstone)
    pub hardness: f64,
    /// Pore pressure equivalent mud weight (g/cm³) at top of formation
    pub pore_pressure_emw_top: f64,
    /// Pore pressure equivalent mud weight (g/cm³) at bottom of formation
    pub pore_pressure_emw_bottom: f64,
    /// Fracture pressure equivalent mud weight (g/cm³) at top of formation
    pub fracture_emw_top: f64,
    /// Fracture pressure equivalent mud weight (g/cm³) at bottom of formation
    pub fracture_emw_bottom: f64,
    /// Overburden stress equivalent mud weight (g/cm³)
    pub overburden_emw: f64,
    /// Recommended mud weight (g/cm³)
    pub recommended_mw_sg: f64,
    /// Recommended mud type (e.g., WBM, OBM / Salt-Saturated)
    pub recommended_mud_type: String,
    /// Visualization color hex for 2D canvas
    pub color_hex: String,
}

/// Standard Casing & Hole Size stage for Hassi Messaoud.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CasingStage {
    pub stage: u8,
    pub name_en: String,
    pub name_ar: String,
    pub hole_size_in: f64,
    pub hole_size_label: String,
    pub casing_od_in: f64,
    pub casing_label: String,
    pub top_m: f64,
    pub bottom_m: f64,
    pub purpose_en: String,
    pub purpose_ar: String,
}

/// Well control & safety envelope status at a given TVD and mud parameters.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum WellControlStatus {
    Safe,
    KickAlert,
    LostCirculationAlert,
    NarrowMarginWarning,
}

/// Result of a real-time safety envelope check.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WellControlCheck {
    pub tvd_m: f64,
    pub formation_name_en: String,
    pub formation_name_ar: String,
    pub status: WellControlStatus,
    pub hydrostatic_pressure_bar: f64,
    pub hydrostatic_pressure_psi: f64,
    pub ecd_pressure_bar: f64,
    pub ecd_pressure_psi: f64,
    pub pore_pressure_bar: f64,
    pub pore_pressure_psi: f64,
    pub fracture_pressure_bar: f64,
    pub fracture_pressure_psi: f64,
    pub overburden_pressure_bar: f64,
    pub temperature_c: f64,
    /// Overbalance (Ph - Pp) in bar; negative means underbalanced (kick risk)
    pub overbalance_bar: f64,
    /// Fracture margin (Pf - P_ecd) in bar; negative means fracture / lost circulation risk
    pub fracture_margin_bar: f64,
    /// Estimated gas/fluid influx rate (L/min) when underbalanced
    pub influx_rate_lpm: f64,
    /// Estimated pit gain (m³) over a 1-minute interval if unshut
    pub pit_gain_m3_per_min: f64,
    /// Kill Mud Weight required to balance pore pressure (g/cm³ and ppg)
    pub kill_mud_weight_sg: f64,
    pub kill_mud_weight_ppg: f64,
    pub message_en: String,
    pub message_ar: String,
}

/// A single depth point for the Pressure Window vs. Depth chart.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PressureWindowPoint {
    pub depth_m: f64,
    pub pore_pressure_bar: f64,
    pub hydrostatic_pressure_bar: f64,
    pub ecd_pressure_bar: f64,
    pub fracture_pressure_bar: f64,
    pub overburden_pressure_bar: f64,
    pub pore_pressure_emw_sg: f64,
    pub fracture_emw_sg: f64,
}

/// Returns the 7 canonical Hassi Messaoud geological formations (0 - 3,500 m TVD).
pub fn hassi_messaoud_formations() -> Vec<Formation> {
    vec![
        Formation {
            id: "mio_pliocene".into(),
            name_en: "Mio-Pliocene".into(),
            name_ar: "الميو-بليوسين".into(),
            top_m: 0.0,
            bottom_m: 250.0,
            lithology_en: "Unconsolidated Sand & Clay".into(),
            lithology_ar: "رمال وطين غير متماسك".into(),
            hazards_en: "Surface mud losses, wellbore washouts, loose unconsolidated formations.".into(),
            hazards_ar: "فقدان سائل الحفر السطحي، توسع جدار البئر، طبقات هشة غير متماسكة.".into(),
            hardness: 1.5,
            pore_pressure_emw_top: 1.00,
            pore_pressure_emw_bottom: 1.03,
            fracture_emw_top: 1.22,
            fracture_emw_bottom: 1.28,
            overburden_emw: 1.85,
            recommended_mw_sg: 1.08,
            recommended_mud_type: "Spud Mud (Bentonite WBM)".into(),
            color_hex: "#D97706".into(),
        },
        Formation {
            id: "senonian_cenomanian".into(),
            name_en: "Senonian / Turonian / Cenomanian".into(),
            name_ar: "السينوني / التوروني / السينوماني".into(),
            top_m: 250.0,
            bottom_m: 1100.0,
            lithology_en: "Limestone, Dolomite, Anhydrite".into(),
            lithology_ar: "حجر جيري، دولوميت، أنهيدريت".into(),
            hazards_en: "Severe lost circulation zones in vuggy/fractured limestone.".into(),
            hazards_ar: "مناطق فقدان حاد لسائل الحفر في الحجر الجيري المتشقق.".into(),
            hardness: 4.5,
            pore_pressure_emw_top: 1.03,
            pore_pressure_emw_bottom: 1.06,
            fracture_emw_top: 1.28,
            fracture_emw_bottom: 1.38,
            overburden_emw: 2.15,
            recommended_mw_sg: 1.12,
            recommended_mud_type: "Water-Based Mud (WBM) + LCM".into(),
            color_hex: "#94A3B8".into(),
        },
        Formation {
            id: "albian".into(),
            name_en: "Albian".into(),
            name_ar: "الألبيان".into(),
            top_m: 1100.0,
            bottom_m: 1600.0,
            lithology_en: "Sandstone Aquifer".into(),
            lithology_ar: "خزان مائي رملي (الألبيان)".into(),
            hazards_en: "Critical freshwater aquifer — must be isolated by 13-3/8\" surface casing & cement.".into(),
            hazards_ar: "طبقة مياه جوفية عذبة حيوية — يجب عزلها تماماً بالتغليف والأسمنت.".into(),
            hardness: 3.5,
            pore_pressure_emw_top: 1.05,
            pore_pressure_emw_bottom: 1.08,
            fracture_emw_top: 1.40,
            fracture_emw_bottom: 1.52,
            overburden_emw: 2.22,
            recommended_mw_sg: 1.15,
            recommended_mud_type: "Freshwater Polymer WBM".into(),
            color_hex: "#0284C7".into(),
        },
        Formation {
            id: "jurassic_lias".into(),
            name_en: "Jurassic / Lias".into(),
            name_ar: "الجوراسي / اللياس".into(),
            top_m: 1600.0,
            bottom_m: 2400.0,
            lithology_en: "Carbonates, Shales, Evaporites".into(),
            lithology_ar: "كربونات، صخور طينية (شيل)، متبخرات".into(),
            hazards_en: "Shale swelling and wellbore instability, moderate pore pressure.".into(),
            hazards_ar: "انتفاخ الصخور الطينية وعدم استقرار جدار البئر، ضغط مسامي متوسط.".into(),
            hardness: 5.5,
            pore_pressure_emw_top: 1.12,
            pore_pressure_emw_bottom: 1.22,
            fracture_emw_top: 1.62,
            fracture_emw_bottom: 1.85,
            overburden_emw: 2.30,
            recommended_mw_sg: 1.32,
            recommended_mud_type: "Inhibitive WBM / OBM".into(),
            color_hex: "#64748B".into(),
        },
        Formation {
            id: "trias_salifere".into(),
            name_en: "Trias Salifère".into(),
            name_ar: "الملح الثلاثي (Trias Salifère)".into(),
            top_m: 2400.0,
            bottom_m: 3150.0,
            lithology_en: "Massive Halite (Salt) & Anhydrite".into(),
            lithology_ar: "ملح صخري ضخم (هاليت) وأنهيدريت".into(),
            hazards_en: "Plastic salt creep (زحف الملح); requires OBM or salt-saturated mud & high MW (1.90–2.10 g/cm³).".into(),
            hazards_ar: "زحف الملح البلاستيكي وإغلاق البئر؛ يتطلب طين زيتي أو مشبع بالملح وكثافة عالية (1.90–2.10 جم/سم³).".into(),
            hardness: 4.0,
            pore_pressure_emw_top: 1.25,
            pore_pressure_emw_bottom: 1.35,
            fracture_emw_top: 2.15,
            fracture_emw_bottom: 2.28,
            overburden_emw: 2.38,
            recommended_mw_sg: 1.98,
            recommended_mud_type: "Oil-Based Mud (OBM) / Salt-Saturated".into(),
            color_hex: "#E2E8F0".into(),
        },
        Formation {
            id: "trias_argilo_greseux".into(),
            name_en: "Trias Argilo-Gréseux (TAG)".into(),
            name_ar: "الترياس الطيني الرملي (TAG)".into(),
            top_m: 3150.0,
            bottom_m: 3300.0,
            lithology_en: "Shales & Tight Sandstone".into(),
            lithology_ar: "صخور طينية وحجر رملي ضيق".into(),
            hazards_en: "High-pressure transition zone & caprock seal above Cambrian reservoir.".into(),
            hazards_ar: "منطقة انتقالية عالية الضغط وغطاء صخري مانع فوق مكمن الكمبري.".into(),
            hardness: 6.8,
            pore_pressure_emw_top: 1.35,
            pore_pressure_emw_bottom: 1.39,
            fracture_emw_top: 2.10,
            fracture_emw_bottom: 2.05,
            overburden_emw: 2.42,
            recommended_mw_sg: 1.48,
            recommended_mud_type: "Oil-Based Mud (OBM)".into(),
            color_hex: "#475569".into(),
        },
        Formation {
            id: "cambrian_ra_ri".into(),
            name_en: "Cambrian (Ra / Ri Reservoir)".into(),
            name_ar: "الكمبري (مكمن Ra / Ri)".into(),
            top_m: 3300.0,
            bottom_m: 3500.0,
            lithology_en: "Quartzitic Sandstone".into(),
            lithology_ar: "حجر رملي كوارتزي صلب".into(),
            hazards_en: "Target Oil Reservoir — HPHT (~115–125°C, ~450–480 bar), hard abrasive rock, gas kick risk.".into(),
            hazards_ar: "مكمن النفط المستهدف — ضغط وحرارة عالية (115–125°م، 450–480 بار)، صخر كاشط صلب، خطر تدفق غازي (Kick).".into(),
            hardness: 9.2,
            pore_pressure_emw_top: 1.39,
            pore_pressure_emw_bottom: 1.41,
            fracture_emw_top: 1.95,
            fracture_emw_bottom: 1.98,
            overburden_emw: 2.48,
            recommended_mw_sg: 1.48,
            recommended_mud_type: "Low-Solids OBM (Reservoir Drill-In)".into(),
            color_hex: "#B45309".into(),
        },
    ]
}

/// Returns the 4-stage Hassi Messaoud Casing & Hole Size program.
pub fn hassi_messaoud_casing_program() -> Vec<CasingStage> {
    vec![
        CasingStage {
            stage: 1,
            name_en: "Conductor Pipe".into(),
            name_ar: "أنبوب التوجيه السطحي".into(),
            hole_size_in: 26.0,
            hole_size_label: "26\"".into(),
            casing_od_in: 18.625,
            casing_label: "18-5/8\"".into(),
            top_m: 0.0,
            bottom_m: 100.0,
            purpose_en: "Stabilize unconsolidated surface sand and establish mud return circulation.".into(),
            purpose_ar: "تثبيت الرمال السطحية غير المتماسكة وتأسيس دورة رجوع سائل الحفر.".into(),
        },
        CasingStage {
            stage: 2,
            name_en: "Surface Casing".into(),
            name_ar: "التغليف السطحي".into(),
            hole_size_in: 17.5,
            hole_size_label: "17-1/2\"".into(),
            casing_od_in: 13.375,
            casing_label: "13-3/8\"".into(),
            top_m: 0.0,
            bottom_m: 1650.0,
            purpose_en: "Isolate the critical Albian freshwater aquifer and Senonian lost-circulation zones.".into(),
            purpose_ar: "عزل طبقة المياه الجوفية العذبة (الألبيان) ومناطق الفقدان في السينوني.".into(),
        },
        CasingStage {
            stage: 3,
            name_en: "Intermediate Casing".into(),
            name_ar: "التغليف المتوسط".into(),
            hole_size_in: 12.25,
            hole_size_label: "12-1/4\"".into(),
            casing_od_in: 9.625,
            casing_label: "9-5/8\"".into(),
            top_m: 0.0,
            bottom_m: 3200.0,
            purpose_en: "Isolate the Trias Salifère plastic salt section and high-MW OBM before entering the reservoir.".into(),
            purpose_ar: "عزل طبقة الملح الثلاثي الزاحفة وسائل الحفر عالي الكثافة قبل دخول المكمن.".into(),
        },
        CasingStage {
            stage: 4,
            name_en: "Production Liner".into(),
            name_ar: "بطانة الإنتاج".into(),
            hole_size_in: 8.5,
            hole_size_label: "8-1/2\"".into(),
            casing_od_in: 7.0,
            casing_label: "7\"".into(),
            top_m: 3150.0,
            bottom_m: 3500.0,
            purpose_en: "Complete and produce the Cambrian Ra/Ri HPHT oil reservoir safely.".into(),
            purpose_ar: "إكمال وإنتاج مكمن الكمبري (Ra/Ri) عالي الضغط والحرارة بأمان.".into(),
        },
    ]
}

/// Finds the formation at a given True Vertical Depth (m). Clamps to [0, 3500].
pub fn formation_at_depth(tvd_m: f64) -> Formation {
    let clamped = tvd_m.clamp(0.0, 3500.0);
    let formations = hassi_messaoud_formations();
    for f in &formations {
        if clamped >= f.top_m && clamped <= f.bottom_m {
            return f.clone();
        }
    }
    formations.into_iter().last().expect("formations non-empty")
}

/// Linearly interpolates a formation property between top and bottom depths.
fn interp_in_formation(f: &Formation, tvd_m: f64, top_val: f64, bottom_val: f64) -> f64 {
    let span = (f.bottom_m - f.top_m).max(1.0);
    let ratio = ((tvd_m - f.top_m) / span).clamp(0.0, 1.0);
    top_val + ratio * (bottom_val - top_val)
}

/// Estimates bottomhole temperature (°C) for Hassi Messaoud (~25°C surface + ~2.85°C / 100m -> ~122°C at 3400m).
pub fn temperature_at_depth_c(tvd_m: f64) -> f64 {
    25.0 + 0.0285 * tvd_m.max(0.0)
}

/// Computes hydrostatic pressure in bar from density (g/cm³) and TVD (m):
/// P_h = (rho_kg_m3 * g * h_m) / 1e5
pub fn hydrostatic_pressure_bar(mud_weight_sg: f64, tvd_m: f64) -> f64 {
    let rho_kg_m3 = mud_weight_sg.max(0.0) * 1000.0;
    (rho_kg_m3 * GRAVITY * tvd_m.max(0.0)) / 100_000.0
}

/// Computes hydrostatic pressure in psi from mud weight (ppg) and TVD (ft):
/// P_h = 0.052 * MW_ppg * TVD_ft
pub fn hydrostatic_pressure_psi(mud_weight_ppg: f64, tvd_ft: f64) -> f64 {
    0.052 * mud_weight_ppg.max(0.0) * tvd_ft.max(0.0)
}

/// Computes pore, fracture, and overburden EMW (g/cm³) at a given TVD (m).
pub fn formation_pressures_emw(tvd_m: f64) -> (f64, f64, f64, Formation) {
    let f = formation_at_depth(tvd_m);
    let pp_emw = interp_in_formation(&f, tvd_m, f.pore_pressure_emw_top, f.pore_pressure_emw_bottom);
    let pf_emw = interp_in_formation(&f, tvd_m, f.fracture_emw_top, f.fracture_emw_bottom);
    let sv_emw = f.overburden_emw;
    (pp_emw, pf_emw, sv_emw, f)
}

/// Evaluates well control safety envelope at a given depth, mud weight, and ECD.
pub fn evaluate_well_control(
    tvd_m: f64,
    mud_weight_sg: f64,
    ecd_sg: f64,
    simulate_kick_offset_bar: f64,
) -> WellControlCheck {
    let tvd = tvd_m.clamp(1.0, 3500.0);
    let (pp_emw, pf_emw, sv_emw, formation) = formation_pressures_emw(tvd);

    let ph_bar = hydrostatic_pressure_bar(mud_weight_sg, tvd);
    let ph_psi = hydrostatic_pressure_psi(sg_to_ppg(mud_weight_sg), m_to_ft(tvd));

    let ecd_bar = hydrostatic_pressure_bar(ecd_sg, tvd);
    let ecd_psi = bar_to_psi(ecd_bar);

    let pp_bar = hydrostatic_pressure_bar(pp_emw, tvd) + simulate_kick_offset_bar.max(0.0);
    let pp_psi = bar_to_psi(pp_bar);

    let pf_bar = hydrostatic_pressure_bar(pf_emw, tvd);
    let pf_psi = bar_to_psi(pf_bar);

    let sv_bar = hydrostatic_pressure_bar(sv_emw, tvd);

    let overbalance_bar = ph_bar - pp_bar;
    let fracture_margin_bar = pf_bar - ecd_bar;

    // Effective pore pressure EMW including any simulated kick surge
    let effective_pp_emw = (pp_bar * 100_000.0) / (1000.0 * GRAVITY * tvd);
    // Kill Mud Weight adds a small 0.03 g/cm³ safety trip margin
    let kmw_sg = effective_pp_emw + 0.03;
    let kmw_ppg = sg_to_ppg(kmw_sg);

    let (status, influx_rate_lpm, pit_gain_m3_per_min, message_en, message_ar) =
        if overbalance_bar < 0.0 {
            let underbalance = -overbalance_bar;
            // Simplified productivity index influx estimate (L/min per bar underbalance)
            let influx = (underbalance * 4.5).clamp(5.0, 450.0);
            let pit_gain = influx / 1000.0;
            (
                WellControlStatus::KickAlert,
                influx,
                pit_gain,
                format!(
                    "KICK ALERT! Underbalanced by {:.1} bar. Increase MW to KMW {:.2} g/cm³ ({:.1} ppg) and shut in BOP.",
                    underbalance, kmw_sg, kmw_ppg
                ),
                format!(
                    "تحذير تدفق (Kick)! عجز في الضغط الهيدروستاتيكي بمقدار {:.1} بار. ارفع كثافة الطين إلى {:.2} جم/سم³ وأغلق مانع الانفجار (BOP).",
                    underbalance, kmw_sg
                ),
            )
        } else if fracture_margin_bar < 0.0 {
            let excess = -fracture_margin_bar;
            (
                WellControlStatus::LostCirculationAlert,
                0.0,
                0.0,
                format!(
                    "LOST CIRCULATION ALERT! ECD exceeds fracture pressure by {:.1} bar. Reduce pump rate or MW.",
                    excess
                ),
                format!(
                    "تحذير فقدان سائل الحفر! الضغط المكافئ (ECD) يتجاوز ضغط التشقق بمقدار {:.1} بار. خفّض معدل الضخ أو الكثافة.",
                    excess
                ),
            )
        } else if overbalance_bar < 10.0 || fracture_margin_bar < 15.0 {
            (
                WellControlStatus::NarrowMarginWarning,
                0.0,
                0.0,
                format!(
                    "Narrow drilling window: Overbalance {:.1} bar, Fracture margin {:.1} bar.",
                    overbalance_bar, fracture_margin_bar
                ),
                format!(
                    "نافذة حفر ضيقة: هامش الأمان فوق ضغط المسام {:.1} بار وتحت التشقق {:.1} بار.",
                    overbalance_bar, fracture_margin_bar
                ),
            )
        } else {
            (
                WellControlStatus::Safe,
                0.0,
                0.0,
                format!(
                    "Within safe drilling window (Overbalance +{:.1} bar, Fracture margin +{:.1} bar).",
                    overbalance_bar, fracture_margin_bar
                ),
                format!(
                    "ضمن نافذة الحفر الآمنة (فائض ضغط +{:.1} بار، هامش التشقق +{:.1} بار).",
                    overbalance_bar, fracture_margin_bar
                ),
            )
        };

    WellControlCheck {
        tvd_m: tvd,
        formation_name_en: formation.name_en,
        formation_name_ar: formation.name_ar,
        status,
        hydrostatic_pressure_bar: ph_bar,
        hydrostatic_pressure_psi: ph_psi,
        ecd_pressure_bar: ecd_bar,
        ecd_pressure_psi: ecd_psi,
        pore_pressure_bar: pp_bar,
        pore_pressure_psi: pp_psi,
        fracture_pressure_bar: pf_bar,
        fracture_pressure_psi: pf_psi,
        overburden_pressure_bar: sv_bar,
        temperature_c: temperature_at_depth_c(tvd),
        overbalance_bar,
        fracture_margin_bar,
        influx_rate_lpm,
        pit_gain_m3_per_min,
        kill_mud_weight_sg: kmw_sg,
        kill_mud_weight_ppg: kmw_ppg,
        message_en,
        message_ar,
    }
}

/// Generates a depth-indexed Pressure Window profile from 0 to 3,500 m.
pub fn generate_pressure_window(
    mud_weight_sg: f64,
    ecd_sg: f64,
    step_m: f64,
) -> Vec<PressureWindowPoint> {
    let step = step_m.clamp(25.0, 500.0);
    let mut points = Vec::new();
    let mut depth = 50.0;
    while depth <= 3500.0 {
        let (pp_emw, pf_emw, sv_emw, _) = formation_pressures_emw(depth);
        points.push(PressureWindowPoint {
            depth_m: depth,
            pore_pressure_bar: hydrostatic_pressure_bar(pp_emw, depth),
            hydrostatic_pressure_bar: hydrostatic_pressure_bar(mud_weight_sg, depth),
            ecd_pressure_bar: hydrostatic_pressure_bar(ecd_sg, depth),
            fracture_pressure_bar: hydrostatic_pressure_bar(pf_emw, depth),
            overburden_pressure_bar: hydrostatic_pressure_bar(sv_emw, depth),
            pore_pressure_emw_sg: pp_emw,
            fracture_emw_sg: pf_emw,
        });
        depth += step;
    }
    points
}

#[tauri::command]
pub fn get_formations() -> Vec<Formation> {
    hassi_messaoud_formations()
}

#[tauri::command]
pub fn get_casing_program() -> Vec<CasingStage> {
    hassi_messaoud_casing_program()
}

#[tauri::command]
pub fn get_formation_at_depth(tvd_m: f64) -> Formation {
    formation_at_depth(tvd_m)
}

#[tauri::command]
pub fn check_well_control(
    tvd_m: f64,
    mud_weight_sg: f64,
    ecd_sg: f64,
    simulate_kick_offset_bar: Option<f64>,
) -> WellControlCheck {
    evaluate_well_control(
        tvd_m,
        mud_weight_sg,
        ecd_sg,
        simulate_kick_offset_bar.unwrap_or(0.0),
    )
}

#[tauri::command]
pub fn get_pressure_window_profile(
    mud_weight_sg: f64,
    ecd_sg: f64,
    step_m: Option<f64>,
) -> Vec<PressureWindowPoint> {
    generate_pressure_window(mud_weight_sg, ecd_sg, step_m.unwrap_or(100.0))
}

/// Computes Kill Mud Weight (ppg and g/cm³) from Shut-In Drill Pipe Pressure (SIDPP in psi),
/// current mud weight (ppg), and TVD (ft).
#[tauri::command]
pub fn calculate_kill_mud_weight(
    current_mw_ppg: f64,
    sidpp_psi: f64,
    tvd_ft: f64,
) -> (f64, f64) {
    let kmw_ppg = current_mw_ppg + sidpp_psi.max(0.0) / (0.052 * tvd_ft.max(1.0));
    let kmw_sg = ppg_to_sg(kmw_ppg);
    (kmw_sg, kmw_ppg)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_hydrostatic_strictly_increases_with_tvd() {
        let profile = generate_pressure_window(1.30, 1.34, 100.0);
        assert!(profile.len() >= 35);
        for w in profile.windows(2) {
            assert!(w[1].depth_m > w[0].depth_m);
            assert!(
                w[1].hydrostatic_pressure_bar > w[0].hydrostatic_pressure_bar,
                "Hydrostatic pressure must strictly increase with TVD"
            );
        }
    }

    #[test]
    fn test_formations_contiguous_and_valid_pressure_window() {
        let formations = hassi_messaoud_formations();
        assert_eq!(formations.len(), 7);
        assert_eq!(formations[0].top_m, 0.0);
        assert_eq!(formations[6].bottom_m, 3500.0);

        for i in 0..formations.len() {
            let f = &formations[i];
            assert!(f.bottom_m > f.top_m);
            if i > 0 {
                assert!(
                    (f.top_m - formations[i - 1].bottom_m).abs() < 1e-6,
                    "Formations must be contiguous without gaps"
                );
            }
            let mid_tvd = (f.top_m + f.bottom_m) * 0.5;
            let wc = evaluate_well_control(mid_tvd, f.recommended_mw_sg, f.recommended_mw_sg + 0.03, 0.0);
            assert!(
                wc.pore_pressure_bar < wc.fracture_pressure_bar,
                "Pp must be strictly less than Pf in {}",
                f.name_en
            );
        }
    }
}
