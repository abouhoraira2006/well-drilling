use serde::{Deserialize, Serialize};

/// Input for rheology calculation.
/// Provide either `(pv_cp, yp_lb_100ft2)` or `(theta_600, theta_300)`.
/// If `theta_600` and `theta_300` are Some, they take precedence.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RheologyInput {
    pub pv_cp: Option<f64>,
    pub yp_lb_100ft2: Option<f64>,
    pub theta_600: Option<f64>,
    pub theta_300: Option<f64>,
}

/// A single point on the Shear Stress vs. Shear Rate curve.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RheologyCurvePoint {
    /// Shear rate (1/s), 0 to 1022 s⁻¹ (Fann 0 to 600 RPM)
    pub shear_rate_s_inv: f64,
    /// Bingham Plastic shear stress (lb/100ft²)
    pub bingham_stress_lb_100ft2: f64,
    /// Bingham Plastic shear stress (Pa)
    pub bingham_stress_pa: f64,
    /// Power Law shear stress (lb/100ft²)
    pub power_law_stress_lb_100ft2: f64,
    /// Power Law shear stress (Pa)
    pub power_law_stress_pa: f64,
}

/// Complete rheology model output.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RheologyResult {
    /// Plastic Viscosity (cP)
    pub pv_cp: f64,
    /// Yield Point (lb/100ft²)
    pub yp_lb_100ft2: f64,
    /// Apparent Viscosity at 600 RPM (cP)
    pub apparent_viscosity_cp: f64,
    /// Power Law Flow Behavior Index (dimensionless, <1 = shear-thinning)
    pub power_law_n: f64,
    /// Power Law Consistency Index K (lb·sⁿ/100ft²)
    pub power_law_k_oilfield: f64,
    /// Power Law Consistency Index K (Pa·sⁿ)
    pub power_law_k_pa_sn: f64,
    /// Fann viscometer dial readings
    pub theta_600: f64,
    pub theta_300: f64,
    pub theta_200: f64,
    pub theta_100: f64,
    pub theta_6: f64,
    pub theta_3: f64,
    pub fluid_behavior_en: String,
    pub fluid_behavior_ar: String,
    pub curve: Vec<RheologyCurvePoint>,
}

/// Computes Bingham Plastic & Power Law rheology parameters and Shear Stress vs. Shear Rate curve.
pub fn compute_rheology(input: &RheologyInput) -> RheologyResult {
    let (pv_cp, yp, theta_600, theta_300) = match (input.theta_600, input.theta_300) {
        (Some(t600), Some(t300)) => {
            let t600 = t600.max(2.0);
            let t300 = t300.clamp(1.0, t600 - 0.5);
            let pv = t600 - t300;
            let yp = t300 - pv;
            (pv, yp.max(0.0), t600, t300)
        }
        _ => {
            let pv = input.pv_cp.unwrap_or(25.0).clamp(1.0, 150.0);
            let yp = input.yp_lb_100ft2.unwrap_or(15.0).clamp(0.0, 100.0);
            let t300 = pv + yp;
            let t600 = 2.0 * pv + yp;
            (pv, yp, t600, t300)
        }
    };

    let apparent_viscosity_cp = theta_600 / 2.0;

    // Power Law parameters (API RP 13D)
    let ratio = (theta_600 / theta_300.max(0.5)).max(1.01);
    let n = (3.32 * ratio.log10()).clamp(0.15, 1.0);
    // 300 RPM corresponds to 511 s^-1
    let k_oilfield = theta_300 / 511.0_f64.powf(n);
    // 1 lb/100ft² = 0.4788026 Pa
    let k_pa_sn = k_oilfield * 0.4788026;

    // Interpolate intermediate Fann readings using Power Law / Bingham blend
    let theta_at_rpm = |rpm: f64| -> f64 {
        let gamma = 1.703 * rpm;
        k_oilfield * gamma.powf(n)
    };
    let theta_200 = theta_at_rpm(200.0);
    let theta_100 = theta_at_rpm(100.0);
    let theta_6 = theta_at_rpm(6.0);
    let theta_3 = theta_at_rpm(3.0);

    let (fluid_behavior_en, fluid_behavior_ar) = if n < 0.45 {
        (
            "Strongly Shear-Thinning (High Suspension & Hole Cleaning)".into(),
            "سلوك ترققي قوي بالقص (تعليق ممتاز للفتات الصخري)".into(),
        )
    } else if n < 0.75 {
        (
            "Shear-Thinning Drilling Fluid (Optimal Hydraulic Profile)".into(),
            "سائل حفر ترققي بالقص (أداء هيدروليكي متوازن)".into(),
        )
    } else {
        (
            "Near-Newtonian (Low Gel / Weak Cuttings Suspension)".into(),
            "قريب من السلوك النيوتوني (قدرة تعليق ضعيفة للفتات)".into(),
        )
    };

    // Generate Shear Stress vs Shear Rate curve (0 to 1022 s^-1 in 20 steps)
    let mut curve = Vec::with_capacity(21);
    for i in 0..=20 {
        let gamma = (i as f64) * (1022.0 / 20.0);
        // Bingham Plastic: tau (Pa) = 0.4788 * YP + (PV / 1000) * gamma
        let bp_pa = 0.4788026 * yp + (pv_cp / 1000.0) * gamma;
        let bp_lb = bp_pa / 0.4788026;

        let pl_lb = if gamma <= 0.0 {
            0.0
        } else {
            k_oilfield * gamma.powf(n)
        };
        let pl_pa = pl_lb * 0.4788026;

        curve.push(RheologyCurvePoint {
            shear_rate_s_inv: gamma,
            bingham_stress_lb_100ft2: bp_lb,
            bingham_stress_pa: bp_pa,
            power_law_stress_lb_100ft2: pl_lb,
            power_law_stress_pa: pl_pa,
        });
    }

    RheologyResult {
        pv_cp,
        yp_lb_100ft2: yp,
        apparent_viscosity_cp,
        power_law_n: n,
        power_law_k_oilfield: k_oilfield,
        power_law_k_pa_sn: k_pa_sn,
        theta_600,
        theta_300,
        theta_200,
        theta_100,
        theta_6,
        theta_3,
        fluid_behavior_en,
        fluid_behavior_ar,
        curve,
    }
}

#[tauri::command]
pub fn calculate_rheology(input: RheologyInput) -> RheologyResult {
    compute_rheology(&input)
}
