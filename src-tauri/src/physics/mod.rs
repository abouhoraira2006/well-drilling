pub mod campaign;
pub mod completion;
pub mod drilling;
pub mod equipment;
pub mod geology;
pub mod hydraulics;
pub mod pvt;
pub mod rheology;

use serde::{Deserialize, Serialize};

use drilling::{compute_drilling_mechanics, BitType, DrillingInput, DrillingResult};
use geology::{evaluate_well_control, WellControlCheck};
use hydraulics::{compute_hydraulics, HydraulicsInput, HydraulicsResult};
use rheology::{compute_rheology, RheologyInput, RheologyResult};

pub const GRAVITY: f64 = 9.80665;
pub const METRIC_TON_TO_KLBS: f64 = 2.20462262;
pub const KN_M_TO_FT_LBS: f64 = 737.562149;

pub fn m_to_ft(m: f64) -> f64 {
    m * 3.280839895
}

pub fn ft_to_m(ft: f64) -> f64 {
    ft / 3.280839895
}

pub fn sg_to_ppg(sg: f64) -> f64 {
    sg * 8.34540445
}

pub fn ppg_to_sg(ppg: f64) -> f64 {
    ppg / 8.34540445
}

pub fn psi_to_bar(psi: f64) -> f64 {
    psi * 0.06894757
}

pub fn bar_to_psi(bar: f64) -> f64 {
    bar / 0.06894757
}

pub fn lpm_to_gpm(lpm: f64) -> f64 {
    lpm * 0.264172052
}

pub fn gpm_to_lpm(gpm: f64) -> f64 {
    gpm / 0.264172052
}

pub fn ft_per_min_to_m_per_s(ft_min: f64) -> f64 {
    ft_min * 0.00508
}

/// Unified input for the Engineering Lab & Live Telemetry Dashboard.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SimulationInput {
    pub tvd_m: f64,
    pub mud_weight_sg: f64,
    pub flow_rate_lpm: f64,
    pub wob_tons: f64,
    pub rpm: f64,
    pub pv_cp: f64,
    pub yp_lb_100ft2: f64,
    pub hole_diameter_in: f64,
    pub pipe_od_in: f64,
    pub pipe_id_in: f64,
    pub nozzle_count: u32,
    pub nozzle_size_32nd: f64,
    pub bit_type: BitType,
    pub simulate_kick_offset_bar: Option<f64>,
}

/// Unified output combining Hydraulics, Rheology, Drilling Mechanics, and Well Control.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SimulationTelemetry {
    pub hydraulics: HydraulicsResult,
    pub rheology: RheologyResult,
    pub drilling: DrillingResult,
    pub well_control: WellControlCheck,
}

/// Computes a full synchronized telemetry snapshot in a single IPC call.
#[tauri::command]
pub fn simulate_drilling_telemetry(input: SimulationInput) -> SimulationTelemetry {
    let hyd = compute_hydraulics(&HydraulicsInput {
        tvd_m: input.tvd_m,
        md_m: input.tvd_m,
        mud_weight_sg: input.mud_weight_sg,
        flow_rate_lpm: input.flow_rate_lpm,
        pv_cp: input.pv_cp,
        yp_lb_100ft2: input.yp_lb_100ft2,
        hole_diameter_in: input.hole_diameter_in,
        pipe_od_in: input.pipe_od_in,
        pipe_id_in: input.pipe_id_in,
        nozzle_count: input.nozzle_count,
        nozzle_size_32nd: input.nozzle_size_32nd,
    });

    let rheo = compute_rheology(&RheologyInput {
        pv_cp: Some(input.pv_cp),
        yp_lb_100ft2: Some(input.yp_lb_100ft2),
        theta_600: None,
        theta_300: None,
    });

    // Scale hydraulic cleaning factor from transport ratio
    let cleaning_factor = (0.55 + 0.5 * hyd.cuttings_transport_ratio).clamp(0.45, 1.15);

    let drill = compute_drilling_mechanics(&DrillingInput {
        tvd_m: input.tvd_m,
        wob_tons: input.wob_tons,
        rpm: input.rpm,
        mud_weight_sg: input.mud_weight_sg,
        bit_diameter_in: input.hole_diameter_in,
        bit_type: input.bit_type,
        hydraulic_cleaning_factor: Some(cleaning_factor),
    });

    let well_control = evaluate_well_control(
        input.tvd_m,
        input.mud_weight_sg,
        hyd.ecd_sg,
        input.simulate_kick_offset_bar.unwrap_or(0.0),
    );

    SimulationTelemetry {
        hydraulics: hyd,
        rheology: rheo,
        drilling: drill,
        well_control,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use equipment::all_equipment_specs;
    use geology::{hassi_messaoud_casing_program, hassi_messaoud_formations, WellControlStatus};

    #[test]
    fn test_formations_and_casing_complete() {
        let formations = hassi_messaoud_formations();
        assert_eq!(formations.len(), 7);
        assert_eq!(formations.first().unwrap().top_m, 0.0);
        assert_eq!(formations.last().unwrap().bottom_m, 3500.0);

        let casings = hassi_messaoud_casing_program();
        assert_eq!(casings.len(), 4);
    }

    #[test]
    fn test_equipment_inventory_populated() {
        let eq_list = all_equipment_specs();
        assert!(eq_list.len() >= 25);
        assert!(eq_list.iter().any(|e| e.id == "shale_shaker"));
        assert!(eq_list.iter().any(|e| e.id == "top_drive"));
        assert!(eq_list.iter().any(|e| e.id == "annular_preventer"));
    }

    #[test]
    fn test_well_control_kick_and_safe() {
        // In Cambrian (3400 m), pore pressure ~1.40 g/cm³. MW 1.10 should trigger KickAlert.
        let kick = evaluate_well_control(3400.0, 1.10, 1.14, 0.0);
        assert!(matches!(kick.status, WellControlStatus::KickAlert));
        assert!(kick.influx_rate_lpm > 0.0);

        // MW 1.48, ECD 1.52 at 3400 m should be Safe
        let safe = evaluate_well_control(3400.0, 1.48, 1.52, 0.0);
        assert!(matches!(safe.status, WellControlStatus::Safe));
    }

    #[test]
    fn test_hydraulics_and_rheology() {
        let hyd = compute_hydraulics(&HydraulicsInput::default());
        assert!(hyd.ecd_sg > 1.98);
        assert!(hyd.standpipe_pressure_bar > hyd.bit_pressure_drop_bar);
        assert!(hyd.cuttings_transport_ratio > 0.0 && hyd.cuttings_transport_ratio < 1.0);

        let rheo = compute_rheology(&RheologyInput {
            pv_cp: None,
            yp_lb_100ft2: None,
            theta_600: Some(68.0),
            theta_300: Some(42.0),
        });
        assert!((rheo.pv_cp - 26.0).abs() < 1e-6);
        assert!((rheo.yp_lb_100ft2 - 16.0).abs() < 1e-6);
        assert_eq!(rheo.curve.len(), 21);
    }
}
