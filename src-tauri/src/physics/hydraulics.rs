use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

use super::{
    ft_per_min_to_m_per_s, ft_to_m, gpm_to_lpm, lpm_to_gpm, m_to_ft, ppg_to_sg, psi_to_bar,
    sg_to_ppg,
};
use super::geology::{hydrostatic_pressure_bar, hydrostatic_pressure_psi};

/// Input parameters for hydraulics & bit optimization calculation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HydraulicsInput {
    /// True Vertical Depth (m)
    pub tvd_m: f64,
    /// Measured Depth (m) — defaults to tvd_m for vertical Hassi Messaoud wells
    pub md_m: f64,
    /// Mud Weight (g/cm³)
    pub mud_weight_sg: f64,
    /// Pump Flow Rate (L/min)
    pub flow_rate_lpm: f64,
    /// Plastic Viscosity (cP)
    pub pv_cp: f64,
    /// Yield Point (lb/100ft²)
    pub yp_lb_100ft2: f64,
    /// Open hole or casing ID (inches)
    pub hole_diameter_in: f64,
    /// Drill pipe OD (inches)
    pub pipe_od_in: f64,
    /// Drill pipe ID (inches)
    pub pipe_id_in: f64,
    /// Number of bit nozzles
    pub nozzle_count: u32,
    /// Nozzle diameter in 1/32 inch (e.g. 12 = 12/32")
    pub nozzle_size_32nd: f64,
}

impl Default for HydraulicsInput {
    fn default() -> Self {
        Self {
            tvd_m: 2800.0,
            md_m: 2800.0,
            mud_weight_sg: 1.98,
            flow_rate_lpm: 2200.0,
            pv_cp: 28.0,
            yp_lb_100ft2: 18.0,
            hole_diameter_in: 12.25,
            pipe_od_in: 5.0,
            pipe_id_in: 4.276,
            nozzle_count: 5,
            nozzle_size_32nd: 13.0,
        }
    }
}

/// Complete hydraulics calculation output.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HydraulicsResult {
    pub hydrostatic_pressure_bar: f64,
    pub hydrostatic_pressure_psi: f64,
    pub annular_pressure_loss_bar: f64,
    pub annular_pressure_loss_psi: f64,
    pub drillstring_pressure_loss_bar: f64,
    pub drillstring_pressure_loss_psi: f64,
    pub surface_pressure_loss_bar: f64,
    pub bit_pressure_drop_bar: f64,
    pub bit_pressure_drop_psi: f64,
    pub standpipe_pressure_bar: f64,
    pub standpipe_pressure_psi: f64,
    pub ecd_sg: f64,
    pub ecd_ppg: f64,
    pub tfa_in2: f64,
    pub nozzle_velocity_ft_s: f64,
    pub nozzle_velocity_m_s: f64,
    pub bit_hhp: f64,
    pub total_pump_hhp: f64,
    pub jet_impact_force_lbf: f64,
    pub jet_impact_force_n: f64,
    pub annular_velocity_ft_min: f64,
    pub annular_velocity_m_s: f64,
    pub cuttings_slip_velocity_ft_min: f64,
    pub cuttings_slip_velocity_m_s: f64,
    /// Transport ratio (0.0 to 1.0); > 0.55 is generally good hole cleaning
    pub cuttings_transport_ratio: f64,
    pub hole_cleaning_status_en: String,
    pub hole_cleaning_status_ar: String,
}

/// Core hydraulics calculation using Bingham Plastic / API oilfield correlations.
pub fn compute_hydraulics(input: &HydraulicsInput) -> HydraulicsResult {
    let tvd_m = input.tvd_m.clamp(1.0, 6000.0);
    let md_m = input.md_m.max(tvd_m);
    let tvd_ft = m_to_ft(tvd_m);
    let md_ft = m_to_ft(md_m);

    let mw_sg = input.mud_weight_sg.clamp(0.8, 2.5);
    let mw_ppg = sg_to_ppg(mw_sg);

    let q_lpm = input.flow_rate_lpm.clamp(100.0, 6000.0);
    let q_gpm = lpm_to_gpm(q_lpm);

    let pv = input.pv_cp.clamp(1.0, 150.0);
    let yp = input.yp_lb_100ft2.clamp(0.0, 100.0);

    let dh = input.hole_diameter_in.clamp(4.0, 30.0);
    let dp_od = input.pipe_od_in.clamp(2.375, dh - 0.5);
    let dp_id = input.pipe_id_in.clamp(1.5, dp_od - 0.3);

    // 1. Hydrostatic Pressure
    let ph_bar = hydrostatic_pressure_bar(mw_sg, tvd_m);
    let ph_psi = hydrostatic_pressure_psi(mw_ppg, tvd_ft);

    // 2. Annular Velocity (ft/min)
    let annular_area_factor = (dh * dh - dp_od * dp_od).max(0.5);
    let va_ft_min = (24.5 * q_gpm) / annular_area_factor;
    let va_m_s = ft_per_min_to_m_per_s(va_ft_min);
    let va_ft_s = va_ft_min / 60.0;

    // 3. Annular Pressure Loss (Bingham Plastic approximation in psi)
    // dP_a = (PV * Va_ft_s * L) / (1000 * (Dh - Dp)^2) + (YP * L) / (200 * (Dh - Dp))
    let gap = (dh - dp_od).max(0.25);
    let dp_annular_viscous = (pv * va_ft_s * md_ft) / (1000.0 * gap * gap);
    let dp_annular_yield = (yp * md_ft) / (200.0 * gap);
    let dp_annular_psi = (dp_annular_viscous + dp_annular_yield).max(0.0);
    let dp_annular_bar = psi_to_bar(dp_annular_psi);

    // 4. ECD
    let ecd_ppg = mw_ppg + (dp_annular_psi / (0.052 * tvd_ft));
    let ecd_sg = ppg_to_sg(ecd_ppg);

    // 5. Drillstring & Surface Pressure Losses
    let vp_ft_s = (0.408 * q_gpm) / (dp_id * dp_id);
    // Turbulent flow in pipe (Blasius / API approximation)
    let dp_ds_psi = (0.000077 * mw_ppg.powf(0.8) * q_gpm.powf(1.8) * pv.powf(0.2) * md_ft)
        / dp_id.powf(4.8);
    let dp_ds_bar = psi_to_bar(dp_ds_psi);

    // Surface equipment pressure loss (standpipe, kelly/rotary hose, top drive)
    let dp_surf_psi = 0.00025 * mw_ppg * q_gpm.powf(1.86) / 100.0;
    let dp_surf_bar = psi_to_bar(dp_surf_psi);

    // 6. Bit Hydraulics
    let n_count = input.nozzle_count.clamp(1, 12) as f64;
    let d_nozzle_in = input.nozzle_size_32nd.clamp(6.0, 32.0) / 32.0;
    let tfa_in2 = n_count * (PI / 4.0) * d_nozzle_in * d_nozzle_in;

    let vn_ft_s = (0.32086 * q_gpm) / tfa_in2.max(0.05);
    let vn_m_s = ft_to_m(vn_ft_s);

    // API Bit Pressure Drop (Cd = 0.95 -> 12031 * TFA^2)
    let dp_bit_psi = (mw_ppg * q_gpm * q_gpm) / (12031.0 * tfa_in2 * tfa_in2);
    let dp_bit_bar = psi_to_bar(dp_bit_psi);

    // Hydraulic Horsepower at Bit & Total Pump
    let bit_hhp = (dp_bit_psi * q_gpm) / 1714.0;
    let spp_psi = dp_surf_psi + dp_ds_psi + dp_bit_psi + dp_annular_psi;
    let spp_bar = psi_to_bar(spp_psi);
    let total_pump_hhp = (spp_psi * q_gpm) / 1714.0;

    // Jet Impact Force (lbf & N)
    let jet_impact_lbf = 0.000516 * mw_ppg * q_gpm * vn_ft_s;
    let jet_impact_n = jet_impact_lbf * 4.44822;

    // 7. Cuttings Slip Velocity (Chien correlation approximation for ~0.25" cuttings, 21.7 ppg rock)
    let cuttings_density_ppg = 21.7;
    let d_cuttings_in: f64 = 0.25;
    let apparent_visc = pv + (5.0 * yp * gap) / va_ft_min.max(10.0);
    let slip_factor = ((cuttings_density_ppg - mw_ppg).max(0.5) / mw_ppg).sqrt();
    let vs_ft_min = (86.0 * (d_cuttings_in).sqrt() * slip_factor)
        / (1.0 + (apparent_visc / 35.0).powf(0.45));
    let vs_m_s = ft_per_min_to_m_per_s(vs_ft_min);

    let transport_ratio = if va_ft_min > 0.1 {
        (1.0 - (vs_ft_min / va_ft_min)).clamp(0.0, 0.99)
    } else {
        0.0
    };

    let (hole_cleaning_status_en, hole_cleaning_status_ar) = if transport_ratio >= 0.70 {
        (
            "Excellent Hole Cleaning".into(),
            "تنظيف ممتاز للبئر".into(),
        )
    } else if transport_ratio >= 0.50 {
        (
            "Adequate Hole Cleaning".into(),
            "تنظيف مقبول للبئر".into(),
        )
    } else {
        (
            "Poor Hole Cleaning — Cuttings Accumulation Risk!".into(),
            "تنظيف ضعيف — خطر تراكم الفتات الصخري وانحشار الأنابيب!".into(),
        )
    };

    let _ = vp_ft_s; // retained for clarity
    let _ = gpm_to_lpm(q_gpm);

    HydraulicsResult {
        hydrostatic_pressure_bar: ph_bar,
        hydrostatic_pressure_psi: ph_psi,
        annular_pressure_loss_bar: dp_annular_bar,
        annular_pressure_loss_psi: dp_annular_psi,
        drillstring_pressure_loss_bar: dp_ds_bar,
        drillstring_pressure_loss_psi: dp_ds_psi,
        surface_pressure_loss_bar: dp_surf_bar,
        bit_pressure_drop_bar: dp_bit_bar,
        bit_pressure_drop_psi: dp_bit_psi,
        standpipe_pressure_bar: spp_bar,
        standpipe_pressure_psi: spp_psi,
        ecd_sg,
        ecd_ppg,
        tfa_in2,
        nozzle_velocity_ft_s: vn_ft_s,
        nozzle_velocity_m_s: vn_m_s,
        bit_hhp,
        total_pump_hhp,
        jet_impact_force_lbf: jet_impact_lbf,
        jet_impact_force_n: jet_impact_n,
        annular_velocity_ft_min: va_ft_min,
        annular_velocity_m_s: va_m_s,
        cuttings_slip_velocity_ft_min: vs_ft_min,
        cuttings_slip_velocity_m_s: vs_m_s,
        cuttings_transport_ratio: transport_ratio,
        hole_cleaning_status_en,
        hole_cleaning_status_ar,
    }
}

#[tauri::command]
pub fn calculate_hydraulics(input: HydraulicsInput) -> HydraulicsResult {
    compute_hydraulics(&input)
}
