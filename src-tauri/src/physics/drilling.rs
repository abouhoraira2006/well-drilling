use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

use super::geology::{formation_pressures_emw, hydrostatic_pressure_bar};
use super::{sg_to_ppg, KN_M_TO_FT_LBS, METRIC_TON_TO_KLBS};

/// Drill bit type affecting ROP and torque characteristics.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BitType {
    Pdc,
    TriCone,
}

/// Input parameters for drilling mechanics calculation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DrillingInput {
    /// True Vertical Depth (m)
    pub tvd_m: f64,
    /// Weight on Bit (metric tons)
    pub wob_tons: f64,
    /// Rotary speed (RPM)
    pub rpm: f64,
    /// Mud Weight (g/cm³)
    pub mud_weight_sg: f64,
    /// Bit diameter (inches)
    pub bit_diameter_in: f64,
    /// Bit type (PDC vs Tri-Cone)
    pub bit_type: BitType,
    /// Optional hole cleaning efficiency factor (0.5 to 1.2)
    pub hydraulic_cleaning_factor: Option<f64>,
}

impl Default for DrillingInput {
    fn default() -> Self {
        Self {
            tvd_m: 2800.0,
            wob_tons: 14.0,
            rpm: 110.0,
            mud_weight_sg: 1.98,
            bit_diameter_in: 12.25,
            bit_type: BitType::Pdc,
            hydraulic_cleaning_factor: Some(1.0),
        }
    }
}

/// Complete drilling mechanics output.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DrillingResult {
    pub rop_m_hr: f64,
    pub rop_ft_hr: f64,
    pub buoyancy_factor: f64,
    pub string_weight_air_tons: f64,
    pub string_weight_air_klbs: f64,
    pub hookload_tons: f64,
    pub hookload_klbs: f64,
    pub surface_torque_kn_m: f64,
    pub surface_torque_ft_lbs: f64,
    pub mse_mpa: f64,
    pub mse_psi: f64,
    pub overbalance_bar: f64,
    pub formation_hardness: f64,
    pub formation_name_en: String,
    pub formation_name_ar: String,
}

/// Computes ROP, Buoyancy Factor, Hookload, Surface Torque, and Mechanical Specific Energy (MSE).
pub fn compute_drilling_mechanics(input: &DrillingInput) -> DrillingResult {
    let tvd_m = input.tvd_m.clamp(1.0, 5000.0);
    let wob_tons = input.wob_tons.clamp(0.0, 45.0);
    let rpm = input.rpm.clamp(0.0, 250.0);
    let mw_sg = input.mud_weight_sg.clamp(0.8, 2.5);
    let mw_ppg = sg_to_ppg(mw_sg);
    let bit_d_in = input.bit_diameter_in.clamp(4.0, 30.0);

    let (pp_emw, _, _, formation) = formation_pressures_emw(tvd_m);
    let ph_bar = hydrostatic_pressure_bar(mw_sg, tvd_m);
    let pp_bar = hydrostatic_pressure_bar(pp_emw, tvd_m);
    let overbalance_bar = ph_bar - pp_bar;

    // 1. Buoyancy Factor: BF = 1 - (MW_ppg / 65.4)
    let buoyancy_factor = (1.0 - (mw_ppg / 65.4)).clamp(0.5, 0.95);

    // 2. Drillstring weight in air:
    // ~150m BHA (Drill Collars + HWDP) at ~135 kg/m + remaining 5" G-105 drill pipe at ~32 kg/m
    let bha_len_m = tvd_m.min(180.0);
    let pipe_len_m = (tvd_m - bha_len_m).max(0.0);
    let string_weight_air_tons = (bha_len_m * 0.135) + (pipe_len_m * 0.032);
    let string_weight_air_klbs = string_weight_air_tons * METRIC_TON_TO_KLBS;

    // Traveling block + Top Drive (TDS-11SA) dead weight ~ 26 metric tons
    let traveling_equipment_tons = 26.0;
    let hookload_tons =
        (string_weight_air_tons * buoyancy_factor + traveling_equipment_tons - wob_tons).max(15.0);
    let hookload_klbs = hookload_tons * METRIC_TON_TO_KLBS;

    // 3. Rate of Penetration (ROP) model (modified Bourgoyne & Young style)
    // - Proportional to WOB^0.9 and RPM^0.75
    // - Inversely affected by formation hardness
    // - Chip hold-down penalty when overbalance is high
    let bit_efficiency = match input.bit_type {
        BitType::Pdc => 1.35,
        BitType::TriCone => 0.95,
    };
    let cleaning = input.hydraulic_cleaning_factor.unwrap_or(1.0).clamp(0.4, 1.25);

    // Overbalance chip hold-down factor (higher overbalance slows ROP)
    let overbalance_factor = if overbalance_bar > 0.0 {
        (-0.0045 * overbalance_bar).exp().max(0.35)
    } else {
        1.05
    };

    // Scale to realistic Hassi Messaoud ROPs (e.g. ~35-60 m/hr in Mio-Pliocene, ~3-8 m/hr in Cambrian)
    let hardness_divisor = formation.hardness.powf(1.25);
    let rop_m_hr = if wob_tons < 0.2 || rpm < 1.0 {
        0.0
    } else {
        let base_rop = 4.2
            * bit_efficiency
            * cleaning
            * overbalance_factor
            * wob_tons.powf(0.88)
            * (rpm / 60.0).powf(0.75)
            / hardness_divisor;
        base_rop.clamp(0.2, 85.0)
    };
    let rop_ft_hr = rop_m_hr * 3.28084;

    // 4. Surface Torque estimation (kN·m)
    // Bit torque (proportional to WOB, bit diameter, bit sliding friction) + Drillstring rotary drag
    let bit_friction = match input.bit_type {
        BitType::Pdc => 0.28,
        BitType::TriCone => 0.18,
    };
    let wob_kn = wob_tons * 9.80665;
    let bit_radius_m = (bit_d_in * 0.0254) / 2.0;
    let bit_torque_kn_m = bit_friction * wob_kn * bit_radius_m * (0.7 + 0.08 * formation.hardness);
    // Drillstring parasitic drag in borehole
    let string_drag_kn_m = (tvd_m / 1000.0) * 2.4 * (0.6 + 0.4 * (rpm / 120.0));
    let surface_torque_kn_m = if rpm < 1.0 {
        0.0
    } else {
        bit_torque_kn_m + string_drag_kn_m
    };
    let surface_torque_ft_lbs = surface_torque_kn_m * KN_M_TO_FT_LBS;

    // 5. Mechanical Specific Energy (MSE in MPa and psi)
    // MSE = (4 * WOB / (pi * D^2)) + (480 * N * T / (D^2 * ROP)) in psi (using klbs, in, rpm, ft/hr, ft-lbs)
    let mse_psi = if rop_ft_hr > 0.1 && rpm > 1.0 {
        let wob_lbs = wob_tons * METRIC_TON_TO_KLBS * 1000.0;
        let area_in2 = (PI / 4.0) * bit_d_in * bit_d_in;
        let axial_term = wob_lbs / area_in2;
        let rotary_term =
            (120.0 * PI * rpm * surface_torque_ft_lbs) / (area_in2 * rop_ft_hr);
        (axial_term + rotary_term).max(0.0)
    } else {
        0.0
    };
    let mse_mpa = mse_psi * 0.00689476;

    DrillingResult {
        rop_m_hr,
        rop_ft_hr,
        buoyancy_factor,
        string_weight_air_tons,
        string_weight_air_klbs,
        hookload_tons,
        hookload_klbs,
        surface_torque_kn_m,
        surface_torque_ft_lbs,
        mse_mpa,
        mse_psi,
        overbalance_bar,
        formation_hardness: formation.hardness,
        formation_name_en: formation.name_en,
        formation_name_ar: formation.name_ar,
    }
}

#[tauri::command]
pub fn calculate_drilling_mechanics(input: DrillingInput) -> DrillingResult {
    compute_drilling_mechanics(&input)
}
