use super::{PvtCorrelation, PvtFluidModel};

pub fn saharan_blend_preset() -> PvtFluidModel {
    PvtFluidModel {
        id: "saharan_blend".to_string(),
        name: "Saharan Blend (Hassi Messaoud ~45° API)".to_string(),
        api_gravity: 45.0,
        gas_sg: 0.72,
        initial_gor_sm3_sm3: 220.0,
        reservoir_temp_c: 118.0,
        water_salinity_ppm: 250_000.0,
        water_cut_pct: 5.0,
        correlation: PvtCorrelation::Standing,
    }
}

pub fn medium_black_oil_preset() -> PvtFluidModel {
    PvtFluidModel {
        id: "medium_black_oil".to_string(),
        name: "Medium Black Oil (32° API)".to_string(),
        api_gravity: 32.0,
        gas_sg: 0.68,
        initial_gor_sm3_sm3: 110.0,
        reservoir_temp_c: 85.0,
        water_salinity_ppm: 60_000.0,
        water_cut_pct: 15.0,
        correlation: PvtCorrelation::Standing,
    }
}

pub fn heavy_oil_preset() -> PvtFluidModel {
    PvtFluidModel {
        id: "heavy_oil".to_string(),
        name: "Heavy Oil (18° API)".to_string(),
        api_gravity: 18.0,
        gas_sg: 0.62,
        initial_gor_sm3_sm3: 35.0,
        reservoir_temp_c: 62.0,
        water_salinity_ppm: 35_000.0,
        water_cut_pct: 25.0,
        correlation: PvtCorrelation::VasquezBeggs,
    }
}

pub fn custom_pvt_preset() -> PvtFluidModel {
    PvtFluidModel {
        id: "custom".to_string(),
        name: "Custom Black-Oil Fluid".to_string(),
        api_gravity: 35.0,
        gas_sg: 0.70,
        initial_gor_sm3_sm3: 140.0,
        reservoir_temp_c: 95.0,
        water_salinity_ppm: 80_000.0,
        water_cut_pct: 10.0,
        correlation: PvtCorrelation::Standing,
    }
}

/// Returns all built-in Black-Oil PVT field presets.
pub fn builtin_pvt_presets() -> Vec<PvtFluidModel> {
    vec![
        saharan_blend_preset(),
        medium_black_oil_preset(),
        heavy_oil_preset(),
        custom_pvt_preset(),
    ]
}
