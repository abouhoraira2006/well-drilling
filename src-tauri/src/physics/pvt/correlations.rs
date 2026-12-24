use super::{PvtCorrelation, PvtFluidModel, PvtPoint, PvtTable};
use crate::physics::{bar_to_psi, psi_to_bar};

const SM3_TO_SCF_PER_STB: f64 = 5.614_583_3;
const STD_PRESSURE_PSIA: f64 = 14.696;
const STD_PRESSURE_BAR: f64 = 1.013_25;
const STD_TEMP_K: f64 = 288.15;

#[inline]
fn c_to_f(temp_c: f64) -> f64 {
    temp_c * 1.8 + 32.0
}

#[inline]
fn f_to_r(temp_f: f64) -> f64 {
    temp_f + 459.67
}

#[inline]
fn oil_specific_gravity(api: f64) -> f64 {
    141.5 / (131.5 + api.max(5.0))
}

fn bubble_point_psia(model: &PvtFluidModel, temp_f: f64) -> f64 {
    let rsi_scf = (model.initial_gor_sm3_sm3 * SM3_TO_SCF_PER_STB).max(0.0);
    if rsi_scf <= 1e-6 {
        return STD_PRESSURE_PSIA;
    }
    let gamma_g = model.gas_sg.max(0.5);
    let api = model.api_gravity;
    let temp_r = f_to_r(temp_f);

    let pb = match model.correlation {
        PvtCorrelation::Standing => {
            let a = 0.000_91 * temp_f - 0.0125 * api;
            18.2 * ((rsi_scf / gamma_g).powf(0.83) * 10.0_f64.powf(a) - 1.4)
        }
        PvtCorrelation::VasquezBeggs => {
            let (c1, c2, c3) = if api <= 30.0 {
                (0.0362, 1.0937, 25.7240)
            } else {
                (0.0178, 1.1870, 23.9310)
            };
            let denom = c1 * gamma_g * ((c3 * api) / temp_r).exp();
            (rsi_scf / denom.max(1e-12)).powf(1.0 / c2)
        }
    };
    pb.max(STD_PRESSURE_PSIA)
}

fn solution_gor_scf(
    model: &PvtFluidModel,
    p_psia: f64,
    pb_psia: f64,
    temp_f: f64,
) -> f64 {
    let rsi_scf = (model.initial_gor_sm3_sm3 * SM3_TO_SCF_PER_STB).max(0.0);
    if rsi_scf <= 1e-6 || p_psia >= pb_psia {
        return rsi_scf;
    }
    let gamma_g = model.gas_sg.max(0.5);
    let api = model.api_gravity;
    let temp_r = f_to_r(temp_f);

    let rs = match model.correlation {
        PvtCorrelation::Standing => {
            let inner = (p_psia / 18.2 + 1.4) * 10.0_f64.powf(0.0125 * api - 0.000_91 * temp_f);
            gamma_g * inner.max(0.0).powf(1.2048)
        }
        PvtCorrelation::VasquezBeggs => {
            let (c1, c2, c3) = if api <= 30.0 {
                (0.0362, 1.0937, 25.7240)
            } else {
                (0.0178, 1.1870, 23.9310)
            };
            c1 * gamma_g * p_psia.powf(c2) * ((c3 * api) / temp_r).exp()
        }
    };
    rs.clamp(0.0, rsi_scf)
}

fn saturated_bo(model: &PvtFluidModel, rs_scf: f64, temp_f: f64) -> f64 {
    let gamma_g = model.gas_sg.max(0.5);
    let gamma_o = oil_specific_gravity(model.api_gravity);
    let api = model.api_gravity;

    let bo = match model.correlation {
        PvtCorrelation::Standing => {
            let f = rs_scf * (gamma_g / gamma_o).sqrt() + 1.25 * temp_f;
            0.9759 + 0.000_12 * f.max(0.0).powf(1.2)
        }
        PvtCorrelation::VasquezBeggs => {
            let (a1, a2, a3) = if api <= 30.0 {
                (4.677e-4, 1.751e-5, -1.811e-8)
            } else {
                (4.670e-4, 1.100e-5, 1.337e-9)
            };
            let t_term = (temp_f - 60.0) * (api / gamma_g);
            1.0 + a1 * rs_scf + a2 * t_term + a3 * rs_scf * t_term
        }
    };
    bo.max(1.0)
}

fn oil_fvf(
    model: &PvtFluidModel,
    p_psia: f64,
    pb_psia: f64,
    rs_scf: f64,
    temp_f: f64,
) -> f64 {
    if p_psia <= pb_psia {
        return saturated_bo(model, rs_scf, temp_f);
    }
    let rsi_scf = (model.initial_gor_sm3_sm3 * SM3_TO_SCF_PER_STB).max(0.0);
    let bob = saturated_bo(model, rsi_scf, temp_f);
    let co_raw = (-1433.0
        + 5.0 * rsi_scf
        + 17.2 * temp_f
        - 1180.0 * model.gas_sg
        + 12.61 * model.api_gravity)
        / (1.0e5 * p_psia.max(STD_PRESSURE_PSIA));
    let co = co_raw.clamp(1.0e-6, 5.0e-5);
    (bob * (-co * (p_psia - pb_psia)).exp()).max(1.0)
}

fn oil_viscosity_cp(
    model: &PvtFluidModel,
    p_psia: f64,
    pb_psia: f64,
    rs_scf: f64,
    temp_f: f64,
) -> f64 {
    // Beggs-Robinson (1975) dead & saturated live oil viscosity
    let z = 3.0324 - 0.02023 * model.api_gravity;
    let y = 10.0_f64.powf(z);
    let x = y * temp_f.max(35.0).powf(-1.163);
    let mu_od = (10.0_f64.powf(x) - 1.0).max(0.1);

    let live_visc = |rs: f64| -> f64 {
        let a = 10.715 * (rs + 100.0).powf(-0.515);
        let b = 5.44 * (rs + 150.0).powf(-0.338);
        (a * mu_od.powf(b)).max(0.05)
    };

    if p_psia <= pb_psia {
        return live_visc(rs_scf);
    }

    // Vasquez-Beggs undersaturated oil viscosity above bubble point
    let rsi_scf = (model.initial_gor_sm3_sm3 * SM3_TO_SCF_PER_STB).max(0.0);
    let mu_ob = live_visc(rsi_scf);
    let m = 2.6 * p_psia.powf(1.187) * (-11.513 - 8.98e-5 * p_psia).exp();
    (mu_ob * (p_psia / pb_psia.max(STD_PRESSURE_PSIA)).powf(m)).max(mu_ob)
}

fn gas_z_factor(gas_sg: f64, p_psia: f64, temp_f: f64) -> f64 {
    let g = gas_sg.clamp(0.5, 1.8);
    let p_pc = 756.8 - 131.0 * g - 3.6 * g * g;
    let t_pc = 169.2 + 349.5 * g - 74.0 * g * g;
    let p_pr = (p_psia / p_pc.max(100.0)).max(0.01);
    let t_pr = (f_to_r(temp_f) / t_pc.max(100.0)).max(1.05);

    // Papay explicit Z-factor correlation
    let z = 1.0 - (3.52 * p_pr) / 10.0_f64.powf(0.9813 * t_pr)
        + (0.274 * p_pr * p_pr) / 10.0_f64.powf(0.8157 * t_pr);
    z.clamp(0.25, 2.0)
}

/// Evaluates all Black-Oil PVT properties at the given pressure (bar) and temperature (C).
pub fn evaluate_pvt(model: &PvtFluidModel, pressure_bar: f64, temp_c: f64) -> PvtPoint {
    let p_bar = pressure_bar.max(0.5);
    let p_psia = bar_to_psi(p_bar).max(STD_PRESSURE_PSIA);
    let temp_f = c_to_f(temp_c);

    let pb_psia = bubble_point_psia(model, temp_f);
    let pb_bar = psi_to_bar(pb_psia);

    let rs_scf = solution_gor_scf(model, p_psia, pb_psia, temp_f);
    let rs_sm3_sm3 = rs_scf / SM3_TO_SCF_PER_STB;

    let bo_m3_m3 = oil_fvf(model, p_psia, pb_psia, rs_scf, temp_f);
    let mu_o_cp = oil_viscosity_cp(model, p_psia, pb_psia, rs_scf, temp_f);

    let z_factor = gas_z_factor(model.gas_sg, p_psia, temp_f);
    let bg_m3_sm3 = (STD_PRESSURE_BAR / STD_TEMP_K) * (z_factor * (temp_c + 273.15)) / p_bar;

    let gamma_o = oil_specific_gravity(model.api_gravity);
    let rho_o_sc = gamma_o * 999.0;
    let rho_g_sc = model.gas_sg * 1.225;
    let rho_o_kg_m3 = (rho_o_sc + rs_sm3_sm3 * rho_g_sc) / bo_m3_m3;

    let rho_w_sc = 1000.0 + 0.72 * (model.water_salinity_ppm / 1000.0);
    let rho_w_kg_m3 = (rho_w_sc
        * (1.0 - 4.5e-4 * (temp_c - 15.0) + 4.5e-5 * (p_bar - STD_PRESSURE_BAR)))
        .max(850.0);

    let fw = (model.water_cut_pct / 100.0).clamp(0.0, 1.0);
    let rho_mix_kg_m3 = (1.0 - fw) * rho_o_kg_m3 + fw * rho_w_kg_m3;

    PvtPoint {
        pressure_bar: p_bar,
        temp_c,
        bubble_point_bar: pb_bar,
        rs_sm3_sm3,
        bo_m3_m3,
        mu_o_cp,
        z_factor,
        bg_m3_sm3,
        rho_o_kg_m3,
        rho_w_kg_m3,
        rho_mix_kg_m3,
        is_saturated: p_psia < pb_psia - 1e-3,
    }
}

/// Generates a sorted PVT curve from `min_pressure_bar` to `max_pressure_bar`,
/// inserting the exact bubble-point pressure when it falls within the range.
pub fn generate_pvt_curve(
    model: &PvtFluidModel,
    min_pressure_bar: f64,
    max_pressure_bar: f64,
    steps: usize,
) -> PvtTable {
    let temp_c = model.reservoir_temp_c;
    let pb_bar = psi_to_bar(bubble_point_psia(model, c_to_f(temp_c)));
    let n = steps.max(2);

    let mut pressures = Vec::with_capacity(n + 1);
    let span = max_pressure_bar - min_pressure_bar;
    for i in 0..n {
        let frac = i as f64 / (n - 1) as f64;
        pressures.push(min_pressure_bar + frac * span);
    }

    if pb_bar > min_pressure_bar + 0.5 && pb_bar < max_pressure_bar - 0.5 {
        let already_close = pressures.iter().any(|p| (*p - pb_bar).abs() < 0.25);
        if !already_close {
            pressures.push(pb_bar);
        }
    }

    pressures.sort_by(|a, b| a.total_cmp(b));

    let points = pressures
        .into_iter()
        .map(|p| evaluate_pvt(model, p, temp_c))
        .collect();

    PvtTable {
        bubble_point_bar: pb_bar,
        points,
    }
}
