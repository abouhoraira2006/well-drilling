use super::*;

#[test]
fn presets_are_valid_and_populated() {
    let presets = builtin_pvt_presets();
    assert_eq!(presets.len(), 4);
    for preset in &presets {
        assert!(validate_pvt_model(preset).is_ok());
    }
    assert_eq!(presets[0].id, "saharan_blend");
    assert!((presets[0].api_gravity - 45.0).abs() < 1e-6);
}

#[test]
fn physical_monotonicity_standing_and_vasquez_beggs() {
    for corr in [PvtCorrelation::Standing, PvtCorrelation::VasquezBeggs] {
        let mut model = presets::medium_black_oil_preset();
        model.correlation = corr;

        let at_low = evaluate_pvt(&model, 30.0, model.reservoir_temp_c);
        let pb = at_low.bubble_point_bar;
        assert!(pb > 10.0, "Bubble point must be positive, got {pb}");

        let below_pb = evaluate_pvt(&model, pb * 0.5, model.reservoir_temp_c);
        let at_pb = evaluate_pvt(&model, pb, model.reservoir_temp_c);
        let above_pb = evaluate_pvt(&model, pb * 1.6, model.reservoir_temp_c);

        // Rs increases with pressure below Pb and caps at initial_gor at P >= Pb
        assert!(at_low.rs_sm3_sm3 < below_pb.rs_sm3_sm3);
        assert!(below_pb.rs_sm3_sm3 < at_pb.rs_sm3_sm3);
        assert!((at_pb.rs_sm3_sm3 - model.initial_gor_sm3_sm3).abs() < 1e-4);
        assert!((above_pb.rs_sm3_sm3 - model.initial_gor_sm3_sm3).abs() < 1e-4);

        // Bo peaks at Pb (rises below Pb, compresses above Pb)
        assert!(at_low.bo_m3_m3 < below_pb.bo_m3_m3);
        assert!(below_pb.bo_m3_m3 < at_pb.bo_m3_m3);
        assert!(above_pb.bo_m3_m3 < at_pb.bo_m3_m3);

        // Oil viscosity increases as pressure drops below Pb (gas evolves out of solution)
        assert!(at_low.mu_o_cp > below_pb.mu_o_cp);
        assert!(below_pb.mu_o_cp > at_pb.mu_o_cp);
        // Undersaturated oil viscosity increases with pressure above Pb
        assert!(above_pb.mu_o_cp > at_pb.mu_o_cp);

        // Z-factor and densities are finite and physically reasonable
        assert!(at_pb.z_factor > 0.25 && at_pb.z_factor < 1.5);
        assert!(at_pb.bg_m3_sm3 > 0.0);
        assert!(at_pb.rho_o_kg_m3 > 400.0 && at_pb.rho_o_kg_m3 < 1050.0);
        assert!(at_pb.rho_w_kg_m3 > 950.0 && at_pb.rho_w_kg_m3 < 1300.0);
    }
}

#[test]
fn generate_pvt_table_includes_pb_and_orders_pressures() {
    let model = presets::saharan_blend_preset();
    let table = generate_pvt_curve(&model, 1.0, 450.0, 25);
    assert!(table.bubble_point_bar > 1.0 && table.bubble_point_bar < 450.0);
    assert!(table.points.len() >= 25);

    for pair in table.points.windows(2) {
        assert!(pair[0].pressure_bar <= pair[1].pressure_bar);
    }

    let has_pb = table
        .points
        .iter()
        .any(|pt| (pt.pressure_bar - table.bubble_point_bar).abs() < 0.3);
    assert!(has_pb, "PVT table should include bubble point");
}
