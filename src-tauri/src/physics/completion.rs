use serde::{Deserialize, Serialize};

/// Guided or free-workbench completion scenario identifiers.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CompletionScenarioId {
    NaturalFlow,
    GasLift,
    SandControl,
    FreeWorkbench,
}

/// Strictly sequential operational phases for Well Completion.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CompletionPhase {
    Designing,
    RunningInHole,
    PackerSet,
    PressureTested,
    Perforated,
    Producing,
    ShutIn,
    Failed,
}

/// Functional slot categories in the completion string assembly.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CompletionSlotType {
    LowerCompletion,
    Packer,
    DownholeAccessory,
    SafetyValve,
    Tubing,
    WellheadTree,
}

/// Discrete events driving sequential transitions in the completion state machine.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CompletionEvent {
    RunInHole,
    SetPacker,
    PressureTest,
    Perforate,
    OpenWell,
    ShutIn,
}

/// Individual equipment item placed in the completion string.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CompletionStringItem {
    #[serde(default)]
    pub id: String,
    pub slot: CompletionSlotType,
    pub model_key: String,
    pub variant: Option<String>,
    pub depth_m: f64,
    pub od_mm: f64,
}

/// Reservoir, wellbore geometry, and completion risk parameters.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CompletionWellProfile {
    pub target_depth_m: f64,
    pub reservoir_pressure_bar: f64,
    pub productivity_index_m3_d_bar: f64,
    pub casing_id_mm: f64,
    pub formation_sand_risk: bool,
    pub requires_gas_lift: bool,
    pub open_hole: bool,
}

/// Complete serializable state for the Well Completion simulator.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CompletionState {
    pub scenario: CompletionScenarioId,
    pub phase: CompletionPhase,
    pub well_profile: CompletionWellProfile,
    pub string_items: Vec<CompletionStringItem>,
    #[serde(default)]
    pub selected_tubing_size: Option<String>,
    pub choke_opening_pct: f64,
    pub gas_lift_rate_setpoint_m3_d: f64,
    pub scssv_open: bool,
    pub tree_wing_open: bool,
    pub packer_set: bool,
    pub pressure_test_passed: bool,
    pub perforated: bool,
    pub isolation_verified: bool,
    pub packer_integrity_ok: bool,
    pub elapsed_time_sec: f64,
    pub cumulative_oil_m3: f64,
    pub failure_reason: Option<String>,
}

/// Synchronized output returned by each completion physics tick.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CompletionStepOutput {
    pub state: CompletionState,
    pub oil_rate_m3_d: f64,
    pub whp_bar: f64,
    pub bhp_bar: f64,
    pub drawdown_bar: f64,
    pub annulus_pressure_bar: f64,
    pub gas_lift_rate_m3_d: f64,
    pub sand_production_active: bool,
    pub isolation_verified: bool,
    pub validation_errors: Vec<String>,
}

const VALID_COMPLETION_MODEL_KEYS: &[&str] = &[
    "wellhead_spool",
    "xmas_tree",
    "prod_choke",
    "permanent_packer",
    "retrievable_packer",
    "slotted_liner",
    "wire_wrapped_screen",
    "swellable_packer",
    "spm_gas_lift",
    "scssv_valve",
    "ssd_sleeve",
    "landing_nipple",
    "mule_shoe",
    "perforating_gun",
    "production_tubing",
    "storm_choke_sscsv",
    "bpv_wellhead_plug",
];

fn default_profile_for_scenario(scenario: CompletionScenarioId) -> CompletionWellProfile {
    match scenario {
        CompletionScenarioId::NaturalFlow => CompletionWellProfile {
            target_depth_m: 3500.0,
            reservoir_pressure_bar: 470.0,
            productivity_index_m3_d_bar: 3.5,
            casing_id_mm: 154.8,
            formation_sand_risk: false,
            requires_gas_lift: false,
            open_hole: false,
        },
        CompletionScenarioId::GasLift => CompletionWellProfile {
            target_depth_m: 3200.0,
            reservoir_pressure_bar: 245.0,
            productivity_index_m3_d_bar: 2.8,
            casing_id_mm: 154.8,
            formation_sand_risk: false,
            requires_gas_lift: true,
            open_hole: false,
        },
        CompletionScenarioId::SandControl => CompletionWellProfile {
            target_depth_m: 2200.0,
            reservoir_pressure_bar: 265.0,
            productivity_index_m3_d_bar: 4.0,
            casing_id_mm: 177.8,
            formation_sand_risk: true,
            requires_gas_lift: false,
            open_hole: true,
        },
        CompletionScenarioId::FreeWorkbench => CompletionWellProfile {
            target_depth_m: 3500.0,
            reservoir_pressure_bar: 420.0,
            productivity_index_m3_d_bar: 3.0,
            casing_id_mm: 154.8,
            formation_sand_risk: false,
            requires_gas_lift: false,
            open_hole: false,
        },
    }
}

fn sanitize_profile(mut p: CompletionWellProfile) -> CompletionWellProfile {
    p.target_depth_m = p.target_depth_m.clamp(200.0, 10_000.0);
    p.reservoir_pressure_bar = p.reservoir_pressure_bar.clamp(20.0, 1_500.0);
    p.productivity_index_m3_d_bar = p.productivity_index_m3_d_bar.clamp(0.1, 50.0);
    p.casing_id_mm = p.casing_id_mm.clamp(80.0, 600.0);
    p
}

/// Initializes a deterministic completion state for a guided scenario or Free Workbench.
#[tauri::command]
pub fn init_completion_state(
    scenario: CompletionScenarioId,
    optional_drilled_profile: Option<CompletionWellProfile>,
) -> CompletionState {
    let well_profile = sanitize_profile(
        optional_drilled_profile.unwrap_or_else(|| default_profile_for_scenario(scenario)),
    );

    CompletionState {
        scenario,
        phase: CompletionPhase::Designing,
        well_profile,
        string_items: Vec::new(),
        selected_tubing_size: Some("3-1/2\"".to_string()),
        choke_opening_pct: 50.0,
        gas_lift_rate_setpoint_m3_d: 0.0,
        scssv_open: true,
        tree_wing_open: true,
        packer_set: false,
        pressure_test_passed: false,
        perforated: false,
        isolation_verified: false,
        packer_integrity_ok: true,
        elapsed_time_sec: 0.0,
        cumulative_oil_m3: 0.0,
        failure_reason: None,
    }
}

fn tubing_od_mm_for_size(size: &str) -> Option<f64> {
    match size.trim() {
        "2-3/8\"" | "2-3/8" => Some(60.3),
        "2-7/8\"" | "2-7/8" => Some(73.0),
        "3-1/2\"" | "3-1/2" => Some(88.9),
        "4-1/2\"" | "4-1/2" => Some(114.3),
        _ => None,
    }
}

/// Validates mechanical compatibility, required components, and depth ordering.
#[tauri::command]
pub fn validate_completion_string(state: CompletionState) -> Vec<String> {
    let mut errors = Vec::new();
    let profile = &state.well_profile;

    if state.string_items.is_empty() {
        errors.push("Completion string is empty.".to_string());
        return errors;
    }

    let mut has_wellhead = false;
    let mut has_tubing = false;
    let mut has_packer = false;
    let mut has_safety_valve = false;

    if let Some(ref size) = state.selected_tubing_size {
        if !size.trim().is_empty() {
            has_tubing = true;
            match tubing_od_mm_for_size(size) {
                Some(od_mm) => {
                    if od_mm >= profile.casing_id_mm {
                        errors.push(format!(
                            "Mechanical interference: 'production_tubing ({})' OD ({:.1} mm) >= casing ID ({:.1} mm).",
                            size, od_mm, profile.casing_id_mm
                        ));
                    }
                }
                None => {
                    errors.push(format!("Invalid production tubing size: '{}'.", size));
                }
            }
        }
    }

    let mut max_wellhead_depth = 0.0_f64;
    let mut min_safety_depth = f64::INFINITY;
    let mut max_safety_depth = 0.0_f64;
    let mut min_packer_depth = f64::INFINITY;
    let mut max_packer_depth = 0.0_f64;
    let mut min_lower_depth = f64::INFINITY;

    for item in &state.string_items {
        if !VALID_COMPLETION_MODEL_KEYS.contains(&item.model_key.as_str()) {
            errors.push(format!("Unknown completion model key: '{}'.", item.model_key));
        }

        if !item.depth_m.is_finite() || item.depth_m < 0.0 || item.depth_m > profile.target_depth_m {
            errors.push(format!(
                "Item '{}' depth ({:.1} m) is outside wellbore range [0, {:.1} m].",
                item.model_key, item.depth_m, profile.target_depth_m
            ));
        }

        if !item.od_mm.is_finite() || item.od_mm <= 0.0 {
            errors.push(format!("Item '{}' has invalid OD ({:.1} mm).", item.model_key, item.od_mm));
        } else if item.slot != CompletionSlotType::WellheadTree && item.od_mm >= profile.casing_id_mm {
            errors.push(format!(
                "Mechanical interference: '{}' OD ({:.1} mm) >= casing ID ({:.1} mm).",
                item.model_key, item.od_mm, profile.casing_id_mm
            ));
        }

        match item.slot {
            CompletionSlotType::WellheadTree => {
                has_wellhead = true;
                max_wellhead_depth = max_wellhead_depth.max(item.depth_m);
            }
            CompletionSlotType::Tubing => {
                has_tubing = true;
            }
            CompletionSlotType::SafetyValve => {
                has_safety_valve = true;
                min_safety_depth = min_safety_depth.min(item.depth_m);
                max_safety_depth = max_safety_depth.max(item.depth_m);
            }
            CompletionSlotType::Packer => {
                has_packer = true;
                min_packer_depth = min_packer_depth.min(item.depth_m);
                max_packer_depth = max_packer_depth.max(item.depth_m);
            }
            CompletionSlotType::LowerCompletion => {
                min_lower_depth = min_lower_depth.min(item.depth_m);
            }
            CompletionSlotType::DownholeAccessory => {}
        }
    }

    if !has_wellhead {
        errors.push("Missing required Wellhead / X-mas Tree component.".to_string());
    }
    if !has_tubing {
        errors.push("Missing required Production Tubing.".to_string());
    }
    if !has_packer {
        errors.push("Missing required Production Packer.".to_string());
    }
    if !has_safety_valve {
        errors.push("Missing required Subsurface Safety Valve (SCSSV/SSCSV).".to_string());
    }

    if has_wellhead && max_wellhead_depth > 15.0 {
        errors.push(format!(
            "Wellhead/Tree must be at surface (depth <= 15 m, got {:.1} m).",
            max_wellhead_depth
        ));
    }

    if has_safety_valve && has_packer && max_safety_depth >= min_packer_depth {
        errors.push(format!(
            "Invalid string order: Safety Valve ({:.1} m) must be installed above Packer ({:.1} m).",
            max_safety_depth, min_packer_depth
        ));
    }

    if has_packer && max_packer_depth >= profile.target_depth_m {
        errors.push(format!(
            "Packer depth ({:.1} m) must be above the production zone ({:.1} m).",
            max_packer_depth, profile.target_depth_m
        ));
    }

    if has_packer && min_lower_depth < max_packer_depth {
        errors.push(format!(
            "Invalid string order: Lower Completion ({:.1} m) must be below Packer ({:.1} m).",
            min_lower_depth, max_packer_depth
        ));
    }

    errors
}

/// Triggers a strictly sequential state transition on the completion state machine.
#[tauri::command]
pub fn trigger_completion_event(
    mut state: CompletionState,
    event: CompletionEvent,
) -> Result<CompletionState, String> {
    if state.phase == CompletionPhase::Failed {
        return Err("Cannot transition from Failed phase; re-initialize completion state.".to_string());
    }

    match event {
        CompletionEvent::RunInHole => {
            if state.phase != CompletionPhase::Designing {
                return Err(format!(
                    "RunInHole is only valid in Designing phase (current: {:?}).",
                    state.phase
                ));
            }
            let errors = validate_completion_string(state.clone());
            if !errors.is_empty() {
                return Err(errors.join(" "));
            }
            state.phase = CompletionPhase::RunningInHole;
            Ok(state)
        }
        CompletionEvent::SetPacker => {
            if state.phase != CompletionPhase::RunningInHole {
                return Err(format!(
                    "SetPacker is only valid after RunningInHole (current: {:?}).",
                    state.phase
                ));
            }
            state.packer_set = true;
            state.phase = CompletionPhase::PackerSet;
            Ok(state)
        }
        CompletionEvent::PressureTest => {
            if state.phase != CompletionPhase::PackerSet {
                return Err(format!(
                    "PressureTest is only valid after PackerSet (current: {:?}).",
                    state.phase
                ));
            }
            if !state.packer_integrity_ok {
                state.pressure_test_passed = false;
                state.isolation_verified = false;
                state.phase = CompletionPhase::Failed;
                state.failure_reason = Some("Packer isolation pressure test failed.".to_string());
                return Ok(state);
            }
            state.pressure_test_passed = true;
            state.isolation_verified = true;
            state.phase = CompletionPhase::PressureTested;
            Ok(state)
        }
        CompletionEvent::Perforate => {
            if state.phase != CompletionPhase::PressureTested {
                return Err(format!(
                    "Perforate is only valid after PressureTested (current: {:?}).",
                    state.phase
                ));
            }
            if state.well_profile.open_hole {
                return Err("Open-hole completion does not require perforation.".to_string());
            }
            state.perforated = true;
            state.phase = CompletionPhase::Perforated;
            Ok(state)
        }
        CompletionEvent::OpenWell => {
            let can_open = state.phase == CompletionPhase::Perforated
                || state.phase == CompletionPhase::ShutIn
                || (state.phase == CompletionPhase::PressureTested && state.well_profile.open_hole);
            if !can_open {
                return Err(format!(
                    "OpenWell requires Perforated (or PressureTested for open-hole) or ShutIn (current: {:?}).",
                    state.phase
                ));
            }
            state.scssv_open = true;
            state.tree_wing_open = true;
            state.phase = CompletionPhase::Producing;
            Ok(state)
        }
        CompletionEvent::ShutIn => {
            if state.phase != CompletionPhase::Producing {
                return Err(format!(
                    "ShutIn is only valid while Producing (current: {:?}).",
                    state.phase
                ));
            }
            state.tree_wing_open = false;
            state.phase = CompletionPhase::ShutIn;
            Ok(state)
        }
    }
}

fn has_model_key(state: &CompletionState, key: &str) -> bool {
    state.string_items.iter().any(|item| item.model_key == key)
}

/// Advances the completion simulation by `dt_sec` and computes IPR, tubing drop, choke, gas lift, and hazards.
#[tauri::command]
pub fn step_completion_tick(mut state: CompletionState, dt_sec: f64) -> CompletionStepOutput {
    let dt = if dt_sec.is_finite() && dt_sec > 0.0 {
        dt_sec.min(300.0)
    } else {
        0.0
    };

    let validation_errors = validate_completion_string(state.clone());
    let profile = &state.well_profile;

    let rho_oil_sg = 0.83_f64;
    let has_spm = has_model_key(&state, "spm_gas_lift");
    let has_sand_screen =
        has_model_key(&state, "slotted_liner") || has_model_key(&state, "wire_wrapped_screen");

    let gas_lift_rate_m3_d = if state.phase == CompletionPhase::Producing
        && has_spm
        && state.gas_lift_rate_setpoint_m3_d.is_finite()
        && state.gas_lift_rate_setpoint_m3_d > 0.0
    {
        state.gas_lift_rate_setpoint_m3_d.clamp(0.0, 50_000.0)
    } else {
        0.0
    };

    let gas_fraction = (gas_lift_rate_m3_d / 25_000.0).clamp(0.0, 0.45);
    let effective_sg = rho_oil_sg * (1.0 - gas_fraction);
    let hydrostatic_bar = effective_sg * 0.0980665 * profile.target_depth_m;

    let mut oil_rate_m3_d = 0.0;
    let mut whp_bar = 0.0;
    let mut bhp_bar = profile.reservoir_pressure_bar;
    let mut drawdown_bar = 0.0;
    let mut annulus_pressure_bar = 0.0;
    let mut sand_production_active = false;

    let isolation_verified = state.packer_set && state.pressure_test_passed && state.packer_integrity_ok;
    state.isolation_verified = isolation_verified;

    if state.phase == CompletionPhase::Producing {
        // Check sand production hazard before computing steady-state flow
        if profile.formation_sand_risk && !has_sand_screen {
            sand_production_active = true;
            state.phase = CompletionPhase::Failed;
            state.failure_reason = Some(
                "Sand production plugged the wellbore: missing Slotted Liner or Wire-Wrapped Screen."
                    .to_string(),
            );
        } else if !state.scssv_open || !state.tree_wing_open || state.choke_opening_pct <= 0.0 {
            whp_bar = (profile.reservoir_pressure_bar - hydrostatic_bar).max(0.0);
        } else {
            let p_sep_bar = 10.0;
            let available_drive = profile.reservoir_pressure_bar - hydrostatic_bar - p_sep_bar;
            if available_drive > 0.0 {
                let choke_frac = (state.choke_opening_pct / 100.0).clamp(0.01, 1.0);
                let k_choke = 0.15 / (choke_frac * choke_frac);
                let k_fric = 0.0008 * (profile.target_depth_m / 1000.0);
                let total_resistance = (1.0 / profile.productivity_index_m3_d_bar) + k_fric + k_choke;

                oil_rate_m3_d = (available_drive / total_resistance).max(0.0);
                drawdown_bar = oil_rate_m3_d / profile.productivity_index_m3_d_bar;
                bhp_bar = (profile.reservoir_pressure_bar - drawdown_bar).max(0.0);
                whp_bar = p_sep_bar + k_choke * oil_rate_m3_d;
            } else {
                // Dead well: reservoir pressure cannot overcome hydrostatic column + separator backpressure
                oil_rate_m3_d = 0.0;
                bhp_bar = profile.reservoir_pressure_bar;
                drawdown_bar = 0.0;
                whp_bar = 0.0;
            }
        }

        if !isolation_verified {
            annulus_pressure_bar = (bhp_bar * 0.65).max(20.0);
        }

        if dt > 0.0 && state.phase == CompletionPhase::Producing {
            state.elapsed_time_sec += dt;
            state.cumulative_oil_m3 += oil_rate_m3_d * (dt / 86_400.0);
        }
    } else if state.phase == CompletionPhase::ShutIn {
        whp_bar = (profile.reservoir_pressure_bar - hydrostatic_bar).max(0.0);
        if !isolation_verified {
            annulus_pressure_bar = (bhp_bar * 0.65).max(20.0);
        }
    } else if state.phase == CompletionPhase::Failed && profile.formation_sand_risk && !has_sand_screen {
        sand_production_active = true;
    }

    CompletionStepOutput {
        state,
        oil_rate_m3_d,
        whp_bar,
        bhp_bar,
        drawdown_bar,
        annulus_pressure_bar,
        gas_lift_rate_m3_d,
        sand_production_active,
        isolation_verified,
        validation_errors,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn build_valid_natural_flow_string(depth_m: f64) -> Vec<CompletionStringItem> {
        vec![
            CompletionStringItem {
                id: "wh-1".to_string(),
                slot: CompletionSlotType::WellheadTree,
                model_key: "xmas_tree".to_string(),
                variant: None,
                depth_m: 0.0,
                od_mm: 346.0,
            },
            CompletionStringItem {
                id: "tbg-1".to_string(),
                slot: CompletionSlotType::Tubing,
                model_key: "production_tubing".to_string(),
                variant: Some("3-1/2".to_string()),
                depth_m: 1500.0,
                od_mm: 88.9,
            },
            CompletionStringItem {
                id: "sv-1".to_string(),
                slot: CompletionSlotType::SafetyValve,
                model_key: "scssv_valve".to_string(),
                variant: None,
                depth_m: 180.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "pkr-1".to_string(),
                slot: CompletionSlotType::Packer,
                model_key: "permanent_packer".to_string(),
                variant: None,
                depth_m: depth_m - 200.0,
                od_mm: 142.0,
            },
            CompletionStringItem {
                id: "lc-1".to_string(),
                slot: CompletionSlotType::LowerCompletion,
                model_key: "mule_shoe".to_string(),
                variant: None,
                depth_m: depth_m - 100.0,
                od_mm: 114.3,
            },
        ]
    }

    #[test]
    fn test_scenario_init_and_free_workbench_import() {
        let nf = init_completion_state(CompletionScenarioId::NaturalFlow, None);
        assert_eq!(nf.phase, CompletionPhase::Designing);
        assert_eq!(nf.well_profile.target_depth_m, 3500.0);
        assert!(!nf.well_profile.requires_gas_lift);

        let gl = init_completion_state(CompletionScenarioId::GasLift, None);
        assert!(gl.well_profile.requires_gas_lift);
        assert_eq!(gl.well_profile.reservoir_pressure_bar, 245.0);

        let sc = init_completion_state(CompletionScenarioId::SandControl, None);
        assert!(sc.well_profile.formation_sand_risk);
        assert!(sc.well_profile.open_hole);

        let imported = CompletionWellProfile {
            target_depth_m: 2850.0,
            reservoir_pressure_bar: 360.0,
            productivity_index_m3_d_bar: 2.5,
            casing_id_mm: 177.8,
            formation_sand_risk: false,
            requires_gas_lift: false,
            open_hole: false,
        };
        let fw = init_completion_state(CompletionScenarioId::FreeWorkbench, Some(imported));
        assert_eq!(fw.well_profile.target_depth_m, 2850.0);
        assert_eq!(fw.well_profile.casing_id_mm, 177.8);
    }

    #[test]
    fn test_mechanical_validation_rejects_oversized_od_and_bad_order() {
        let mut state = init_completion_state(CompletionScenarioId::NaturalFlow, None);
        state.string_items = build_valid_natural_flow_string(3500.0);
        assert!(validate_completion_string(state.clone()).is_empty());

        // Oversized packer OD >= casing_id_mm (154.8)
        state.string_items[3].od_mm = 160.0;
        let od_errors = validate_completion_string(state.clone());
        assert!(od_errors.iter().any(|e| e.contains("Mechanical interference")));

        // Fix OD, but place Safety Valve below Packer
        state.string_items[3].od_mm = 142.0;
        state.string_items[2].depth_m = 3400.0;
        let order_errors = validate_completion_string(state);
        assert!(order_errors.iter().any(|e| e.contains("Safety Valve")));
    }

    #[test]
    fn test_sequential_state_machine_enforcement() {
        let mut state = init_completion_state(CompletionScenarioId::NaturalFlow, None);
        state.string_items = build_valid_natural_flow_string(3500.0);

        // Cannot skip directly to SetPacker or OpenWell
        assert!(trigger_completion_event(state.clone(), CompletionEvent::SetPacker).is_err());
        assert!(trigger_completion_event(state.clone(), CompletionEvent::OpenWell).is_err());

        state = trigger_completion_event(state, CompletionEvent::RunInHole).unwrap();
        assert_eq!(state.phase, CompletionPhase::RunningInHole);

        // Cannot Perforate before SetPacker and PressureTest
        assert!(trigger_completion_event(state.clone(), CompletionEvent::Perforate).is_err());

        state = trigger_completion_event(state, CompletionEvent::SetPacker).unwrap();
        assert_eq!(state.phase, CompletionPhase::PackerSet);

        state = trigger_completion_event(state, CompletionEvent::PressureTest).unwrap();
        assert_eq!(state.phase, CompletionPhase::PressureTested);
        assert!(state.isolation_verified);

        state = trigger_completion_event(state, CompletionEvent::Perforate).unwrap();
        assert_eq!(state.phase, CompletionPhase::Perforated);

        state = trigger_completion_event(state, CompletionEvent::OpenWell).unwrap();
        assert_eq!(state.phase, CompletionPhase::Producing);

        state = trigger_completion_event(state, CompletionEvent::ShutIn).unwrap();
        assert_eq!(state.phase, CompletionPhase::ShutIn);
    }

    #[test]
    fn test_natural_flow_production_and_choke_response() {
        let mut state = init_completion_state(CompletionScenarioId::NaturalFlow, None);
        state.string_items = build_valid_natural_flow_string(3500.0);
        state = trigger_completion_event(state, CompletionEvent::RunInHole).unwrap();
        state = trigger_completion_event(state, CompletionEvent::SetPacker).unwrap();
        state = trigger_completion_event(state, CompletionEvent::PressureTest).unwrap();
        state = trigger_completion_event(state, CompletionEvent::Perforate).unwrap();
        state = trigger_completion_event(state, CompletionEvent::OpenWell).unwrap();

        state.choke_opening_pct = 50.0;
        let out_50 = step_completion_tick(state.clone(), 10.0);
        assert!(out_50.oil_rate_m3_d > 100.0);
        assert!(out_50.whp_bar > 50.0);
        assert!(out_50.drawdown_bar > 0.0);
        assert!(out_50.isolation_verified);
        assert_eq!(out_50.annulus_pressure_bar, 0.0);
        assert!(out_50.state.cumulative_oil_m3 > 0.0);

        // Wider choke increases oil rate and lowers WHP
        let mut wide_state = out_50.state;
        wide_state.choke_opening_pct = 85.0;
        let out_85 = step_completion_tick(wide_state, 10.0);
        assert!(out_85.oil_rate_m3_d > out_50.oil_rate_m3_d);
        assert!(out_85.whp_bar < out_50.whp_bar);
    }

    #[test]
    fn test_gas_lift_dead_without_spm_and_flowing_with_spm() {
        let mut state = init_completion_state(CompletionScenarioId::GasLift, None);
        state.string_items = build_valid_natural_flow_string(3200.0);
        state = trigger_completion_event(state, CompletionEvent::RunInHole).unwrap();
        state = trigger_completion_event(state, CompletionEvent::SetPacker).unwrap();
        state = trigger_completion_event(state, CompletionEvent::PressureTest).unwrap();
        state = trigger_completion_event(state, CompletionEvent::Perforate).unwrap();
        state = trigger_completion_event(state, CompletionEvent::OpenWell).unwrap();

        // Without SPM, well is dead
        let dead_out = step_completion_tick(state.clone(), 10.0);
        assert_eq!(dead_out.oil_rate_m3_d, 0.0);
        assert_eq!(dead_out.whp_bar, 0.0);

        // Add SPM Gas Lift mandrel and inject gas -> well flows
        let mut lift_state = dead_out.state;
        lift_state.string_items.push(CompletionStringItem {
            id: "spm-1".to_string(),
            slot: CompletionSlotType::DownholeAccessory,
            model_key: "spm_gas_lift".to_string(),
            variant: None,
            depth_m: 1800.0,
            od_mm: 114.3,
        });
        lift_state.gas_lift_rate_setpoint_m3_d = 18_000.0;
        let flow_out = step_completion_tick(lift_state, 10.0);
        assert!(flow_out.oil_rate_m3_d > 30.0);
        assert!(flow_out.gas_lift_rate_m3_d > 0.0);
        assert!(flow_out.whp_bar > 10.0);
    }

    #[test]
    fn test_sand_control_failure_and_success() {
        // Without sand screen -> fails with sand_production_active
        let mut fail_state = init_completion_state(CompletionScenarioId::SandControl, None);
        fail_state.string_items = build_valid_natural_flow_string(2200.0);
        fail_state = trigger_completion_event(fail_state, CompletionEvent::RunInHole).unwrap();
        fail_state = trigger_completion_event(fail_state, CompletionEvent::SetPacker).unwrap();
        fail_state = trigger_completion_event(fail_state, CompletionEvent::PressureTest).unwrap();
        // Open-hole transitions directly from PressureTested -> Producing
        fail_state = trigger_completion_event(fail_state, CompletionEvent::OpenWell).unwrap();

        let fail_out = step_completion_tick(fail_state, 5.0);
        assert!(fail_out.sand_production_active);
        assert_eq!(fail_out.oil_rate_m3_d, 0.0);
        assert_eq!(fail_out.state.phase, CompletionPhase::Failed);

        // With Wire-Wrapped Screen -> produces cleanly
        let mut ok_state = init_completion_state(CompletionScenarioId::SandControl, None);
        ok_state.string_items = build_valid_natural_flow_string(2200.0);
        ok_state.string_items[4] = CompletionStringItem {
            id: "lc-wws-1".to_string(),
            slot: CompletionSlotType::LowerCompletion,
            model_key: "wire_wrapped_screen".to_string(),
            variant: None,
            depth_m: 2100.0,
            od_mm: 127.0,
        };
        ok_state = trigger_completion_event(ok_state, CompletionEvent::RunInHole).unwrap();
        ok_state = trigger_completion_event(ok_state, CompletionEvent::SetPacker).unwrap();
        ok_state = trigger_completion_event(ok_state, CompletionEvent::PressureTest).unwrap();
        ok_state = trigger_completion_event(ok_state, CompletionEvent::OpenWell).unwrap();

        let ok_out = step_completion_tick(ok_state, 5.0);
        assert!(!ok_out.sand_production_active);
        assert!(ok_out.oil_rate_m3_d > 50.0);
        assert_eq!(ok_out.state.phase, CompletionPhase::Producing);
    }

    #[test]
    fn test_packer_isolation_failure_causes_annulus_leak() {
        let mut state = init_completion_state(CompletionScenarioId::NaturalFlow, None);
        state.string_items = build_valid_natural_flow_string(3500.0);
        state = trigger_completion_event(state, CompletionEvent::RunInHole).unwrap();
        state = trigger_completion_event(state, CompletionEvent::SetPacker).unwrap();
        state = trigger_completion_event(state, CompletionEvent::PressureTest).unwrap();
        state = trigger_completion_event(state, CompletionEvent::Perforate).unwrap();
        state = trigger_completion_event(state, CompletionEvent::OpenWell).unwrap();

        // Simulate packer seal failure while producing
        state.packer_integrity_ok = false;
        let out = step_completion_tick(state, 5.0);
        assert!(!out.isolation_verified);
        assert!(out.annulus_pressure_bar > 0.0);
    }

    #[test]
    fn test_multi_accessory_auto_tubing_and_legacy_wdr_compat() {
        let mut state = init_completion_state(CompletionScenarioId::GasLift, None);
        assert_eq!(state.selected_tubing_size.as_deref(), Some("3-1/2\""));

        // Build string WITHOUT manual Tubing item; rely on selected_tubing_size
        state.string_items = vec![
            CompletionStringItem {
                id: "lc-1".to_string(),
                slot: CompletionSlotType::LowerCompletion,
                model_key: "mule_shoe".to_string(),
                variant: None,
                depth_m: 3120.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "pkr-1".to_string(),
                slot: CompletionSlotType::Packer,
                model_key: "permanent_packer".to_string(),
                variant: None,
                depth_m: 3000.0,
                od_mm: 142.0,
            },
            CompletionStringItem {
                id: "nipple-xn".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "landing_nipple".to_string(),
                variant: Some("XN".to_string()),
                depth_m: 3050.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "nipple-x".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "landing_nipple".to_string(),
                variant: Some("X".to_string()),
                depth_m: 2950.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "spm-1".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "spm_gas_lift".to_string(),
                variant: None,
                depth_m: 1100.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "spm-2".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "spm_gas_lift".to_string(),
                variant: None,
                depth_m: 1750.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "spm-3".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "spm_gas_lift".to_string(),
                variant: None,
                depth_m: 2350.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "sv-1".to_string(),
                slot: CompletionSlotType::SafetyValve,
                model_key: "scssv_valve".to_string(),
                variant: None,
                depth_m: 180.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "wh-1".to_string(),
                slot: CompletionSlotType::WellheadTree,
                model_key: "xmas_tree".to_string(),
                variant: None,
                depth_m: 0.0,
                od_mm: 346.0,
            },
        ];

        assert!(validate_completion_string(state.clone()).is_empty());

        // Clearing selected_tubing_size without manual tubing must fail
        state.selected_tubing_size = None;
        let missing_tubing = validate_completion_string(state.clone());
        assert!(missing_tubing.iter().any(|e| e.contains("Production Tubing")));

        // Oversized selected_tubing_size against narrow casing must fail
        state.selected_tubing_size = Some("4-1/2\"".to_string());
        state.well_profile.casing_id_mm = 110.0;
        let bad_od = validate_completion_string(state.clone());
        assert!(bad_od.iter().any(|e| e.contains("Mechanical interference")));

        // Legacy JSON without `id` or `selected_tubing_size` must deserialize cleanly
        let legacy_json = serde_json::json!({
            "scenario": "natural_flow",
            "phase": "designing",
            "well_profile": {
                "target_depth_m": 3500.0,
                "reservoir_pressure_bar": 470.0,
                "productivity_index_m3_d_bar": 3.5,
                "casing_id_mm": 154.8,
                "formation_sand_risk": false,
                "requires_gas_lift": false,
                "open_hole": false
            },
            "string_items": [{
                "slot": "wellhead_tree",
                "model_key": "xmas_tree",
                "variant": null,
                "depth_m": 0.0,
                "od_mm": 346.0
            }],
            "choke_opening_pct": 50.0,
            "gas_lift_rate_setpoint_m3_d": 0.0,
            "scssv_open": true,
            "tree_wing_open": true,
            "packer_set": false,
            "pressure_test_passed": false,
            "perforated": false,
            "isolation_verified": false,
            "packer_integrity_ok": true,
            "elapsed_time_sec": 0.0,
            "cumulative_oil_m3": 0.0,
            "failure_reason": null
        });
        let parsed: CompletionState = serde_json::from_value(legacy_json).unwrap();
        assert_eq!(parsed.string_items[0].id, "");
        assert_eq!(parsed.selected_tubing_size, None);
    }
}
