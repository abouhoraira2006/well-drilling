pub mod correlations;
pub mod presets;

#[cfg(test)]
mod tests;

use serde::{Deserialize, Serialize};

pub use correlations::{evaluate_pvt, generate_pvt_curve};
pub use presets::builtin_pvt_presets;

/// Supported industry black-oil PVT correlation families.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PvtCorrelation {
    Standing,
    VasquezBeggs,
}

impl Default for PvtCorrelation {
    fn default() -> Self {
        Self::Standing
    }
}

/// Unified Black-Oil PVT fluid definition persisted in `.wdr` projects
/// and shared across Drilling, Well Control, Completion, and Reservoir modules.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PvtFluidModel {
    pub id: String,
    pub name: String,
    pub api_gravity: f64,
    pub gas_sg: f64,
    pub initial_gor_sm3_sm3: f64,
    pub reservoir_temp_c: f64,
    pub water_salinity_ppm: f64,
    pub water_cut_pct: f64,
    #[serde(default)]
    pub correlation: PvtCorrelation,
}

impl Default for PvtFluidModel {
    fn default() -> Self {
        presets::saharan_blend_preset()
    }
}

/// Evaluated PVT properties at a given pressure and temperature.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PvtPoint {
    pub pressure_bar: f64,
    pub temp_c: f64,
    pub bubble_point_bar: f64,
    pub rs_sm3_sm3: f64,
    pub bo_m3_m3: f64,
    pub mu_o_cp: f64,
    pub z_factor: f64,
    pub bg_m3_sm3: f64,
    pub rho_o_kg_m3: f64,
    pub rho_w_kg_m3: f64,
    pub rho_mix_kg_m3: f64,
    pub is_saturated: bool,
}

/// Live PVT curve table from surface pressure to reservoir pressure.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PvtTable {
    pub bubble_point_bar: f64,
    pub points: Vec<PvtPoint>,
}

/// Validates physical bounds of a `PvtFluidModel`.
pub fn validate_pvt_model(model: &PvtFluidModel) -> Result<(), String> {
    if model.id.trim().is_empty() || model.id.len() > 80 {
        return Err("PVT fluid id must be 1..80 characters".to_string());
    }
    if model.name.trim().is_empty() || model.name.len() > 120 {
        return Err("PVT fluid name must be 1..120 characters".to_string());
    }
    let checks = [
        (model.api_gravity, 5.0, 80.0, "api_gravity"),
        (model.gas_sg, 0.5, 2.0, "gas_sg"),
        (model.initial_gor_sm3_sm3, 0.0, 2_000.0, "initial_gor_sm3_sm3"),
        (model.reservoir_temp_c, 0.0, 350.0, "reservoir_temp_c"),
        (model.water_salinity_ppm, 0.0, 400_000.0, "water_salinity_ppm"),
        (model.water_cut_pct, 0.0, 100.0, "water_cut_pct"),
    ];
    for (val, min, max, field) in checks {
        if !val.is_finite() || val < min || val > max {
            return Err(format!("PVT field '{field}' out of valid range ({min}..={max})"));
        }
    }
    Ok(())
}

#[tauri::command]
pub fn evaluate_pvt_point(
    model: PvtFluidModel,
    pressure_bar: f64,
    temp_c: f64,
) -> Result<PvtPoint, String> {
    validate_pvt_model(&model)?;
    if !pressure_bar.is_finite() || !(0.5..=2_500.0).contains(&pressure_bar) {
        return Err("pressure_bar must be between 0.5 and 2500 bar".to_string());
    }
    if !temp_c.is_finite() || !(0.0..=350.0).contains(&temp_c) {
        return Err("temp_c must be between 0 and 350 C".to_string());
    }
    Ok(evaluate_pvt(&model, pressure_bar, temp_c))
}

#[tauri::command]
pub fn generate_pvt_table(
    model: PvtFluidModel,
    min_pressure_bar: f64,
    max_pressure_bar: f64,
    steps: usize,
) -> Result<PvtTable, String> {
    validate_pvt_model(&model)?;
    if !min_pressure_bar.is_finite()
        || !max_pressure_bar.is_finite()
        || min_pressure_bar < 0.5
        || max_pressure_bar > 2_500.0
        || max_pressure_bar <= min_pressure_bar
    {
        return Err("Invalid pressure bounds for PVT table".to_string());
    }
    if !(2..=200).contains(&steps) {
        return Err("PVT table steps must be between 2 and 200".to_string());
    }
    Ok(generate_pvt_curve(&model, min_pressure_bar, max_pressure_bar, steps))
}

#[tauri::command]
pub fn get_pvt_presets() -> Vec<PvtFluidModel> {
    builtin_pvt_presets()
}
