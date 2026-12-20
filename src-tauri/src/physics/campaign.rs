use serde::{Deserialize, Serialize};

use super::drilling::{compute_drilling_mechanics, BitType, DrillingInput, DrillingResult};
use super::geology::{
    evaluate_well_control, formation_at_depth, formation_pressures_emw, hydrostatic_pressure_bar,
    Formation, WellControlCheck,
};
use super::hydraulics::{compute_hydraulics, HydraulicsInput, HydraulicsResult};
use super::psi_to_bar;

/// Operational state machine for the Full-Well Campaign (0m to 3,500m TVD).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CampaignOperationalState {
    Drilling,
    Connection,
    TrippingOut,
    TrippingIn,
    CasingAndCementing,
    LeakOffTest,
    KickShutIn,
    Blowout,
}

/// Interactive events / overrides triggered by the user from CampaignControls.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CampaignEvent {
    StartDrilling,
    StartPooh,
    StartRih,
    RunCasingAndCement,
    StartLot,
    TestPipeWashout,
    TriggerGasKick,
    SimulateBlowout,
    ShutInBop,
    OpenBop,
    ToggleChoke,
    PumpKillMud,
    MakeConnection,
}

/// Complete state of an active Full-Well Drilling Campaign.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CampaignState {
    pub op_state: CampaignOperationalState,
    pub tvd_m: f64,
    pub bit_depth_m: f64,
    pub next_casing_depth_m: f64,
    pub last_casing_shoe_m: f64,
    pub lot_completed_for_shoe_m: f64,
    pub stands_in_hole: u32,
    pub rig_time_hrs: f64,
    pub bit_hours: f64,

    // Asset Health
    pub bit_health_pct: f64,
    pub pipe_fatigue_pct: f64,
    pub pipe_washout_active: bool,

    // Drilling & Fluid Parameters
    pub mud_weight_sg: f64,
    pub flow_in_lpm: f64,
    pub flow_out_lpm: f64,
    pub flow_out_pct: f64,
    pub wob_tons: f64,
    pub rpm: f64,
    pub pv_cp: f64,
    pub yp_lb_100ft2: f64,
    pub hole_diameter_in: f64,
    pub pipe_od_in: f64,
    pub pipe_id_in: f64,
    pub bit_type: BitType,
    pub tripping_speed_m_min: f64,

    // Swab/Surge, LOT/MAASP & Well Control
    pub swab_surge_bar: f64,
    pub bhp_bar: f64,
    pub lot_emw_sg: f64,
    pub maasp_bar: f64,
    pub lot_volume_pumped_l: f64,
    pub bop_closed: bool,
    pub choke_open: bool,
    pub kick_active: bool,
    pub pumping_kill_mud: bool,
    pub influx_volume_m3: f64,
    pub gas_top_depth_m: f64,
    pub pit_gain_m3: f64,
    pub gas_units_ppm: f64,
    pub sidpp_bar: f64,
    pub sicp_bar: f64,
    pub next_connection_at_m: f64,
    pub connection_timer_sec: f64,

    // Organic Failure Flags & Guided Hints
    pub salt_creep_active: bool,
    pub lost_circulation_active: bool,
    pub pack_off_active: bool,
    pub stuck_pipe_active: bool,
    pub kick_open_seconds: f64,
    pub guided_hint_en: Option<String>,
    pub guided_hint_ar: Option<String>,

    pub blowout_reason_en: Option<String>,
    pub blowout_reason_ar: Option<String>,
}

impl Default for CampaignState {
    fn default() -> Self {
        Self {
            op_state: CampaignOperationalState::Drilling,
            tvd_m: 50.0,
            bit_depth_m: 50.0,
            next_casing_depth_m: 100.0,
            last_casing_shoe_m: 0.0,
            lot_completed_for_shoe_m: -1.0,
            stands_in_hole: 1,
            rig_time_hrs: 0.0,
            bit_hours: 0.0,

            bit_health_pct: 100.0,
            pipe_fatigue_pct: 0.0,
            pipe_washout_active: false,

            mud_weight_sg: 1.08,
            flow_in_lpm: 2600.0,
            flow_out_lpm: 2600.0,
            flow_out_pct: 100.0,
            wob_tons: 10.0,
            rpm: 110.0,
            pv_cp: 18.0,
            yp_lb_100ft2: 14.0,
            hole_diameter_in: 26.0,
            pipe_od_in: 5.0,
            pipe_id_in: 4.276,
            bit_type: BitType::TriCone,
            tripping_speed_m_min: 18.0,

            swab_surge_bar: 0.0,
            bhp_bar: hydrostatic_pressure_bar(1.08, 50.0),
            lot_emw_sg: 1.45,
            maasp_bar: 45.0,
            lot_volume_pumped_l: 0.0,
            bop_closed: false,
            choke_open: false,
            kick_active: false,
            pumping_kill_mud: false,
            influx_volume_m3: 0.0,
            gas_top_depth_m: 50.0,
            pit_gain_m3: 0.0,
            gas_units_ppm: 120.0,
            sidpp_bar: 0.0,
            sicp_bar: 0.0,
            next_connection_at_m: 59.5,
            connection_timer_sec: 0.0,

            salt_creep_active: false,
            lost_circulation_active: false,
            pack_off_active: false,
            stuck_pipe_active: false,
            kick_open_seconds: 0.0,
            guided_hint_en: None,
            guided_hint_ar: None,

            blowout_reason_en: None,
            blowout_reason_ar: None,
        }
    }
}

/// Output returned on each campaign tick, combining state + synchronized engineering telemetry.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CampaignStepOutput {
    pub state: CampaignState,
    pub hydraulics: HydraulicsResult,
    pub drilling: DrillingResult,
    pub well_control: WellControlCheck,
    pub formation: Formation,
}

/// Output of a single Leak-Off Test (LOT) pumping step.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LotStepResult {
    pub state: CampaignState,
    pub volume_pumped_l: f64,
    pub surface_pressure_bar: f64,
    pub lop_bar: f64,
    pub lot_emw_sg: f64,
    pub maasp_bar: f64,
    pub leaked_off: bool,
}

/// Computes Swab (negative) or Surge (positive) pressure differential in bar
/// from tripping speed (m/min), PV, YP, annular clearance, and bit depth (m).
pub fn compute_swab_surge_bar(
    tripping_speed_m_min: f64,
    pv_cp: f64,
    yp_lb_100ft2: f64,
    hole_diameter_in: f64,
    pipe_od_in: f64,
    bit_depth_m: f64,
    is_pulling_out: bool,
) -> f64 {
    let v_trip = tripping_speed_m_min.clamp(0.0, 45.0);
    if v_trip < 0.1 || bit_depth_m < 1.0 {
        return 0.0;
    }
    let gap = (hole_diameter_in - pipe_od_in).max(0.5);
    // Clinging constant (~1.5 for closed-end / bit nozzle restriction)
    let v_ft_min = v_trip * 3.28084 * 1.45;
    let length_ft = bit_depth_m * 3.28084;
    let dp_psi = (pv_cp * (v_ft_min / 60.0) * length_ft) / (1000.0 * gap * gap)
        + (yp_lb_100ft2 * length_ft) / (220.0 * gap);
    let dp_bar = psi_to_bar(dp_psi).clamp(0.0, 120.0);
    if is_pulling_out {
        -dp_bar
    } else {
        dp_bar
    }
}

/// Updates next casing depth & hole size based on current TVD.
fn update_casing_schedule(s: &mut CampaignState) {
    if s.tvd_m < 100.0 {
        s.next_casing_depth_m = 100.0;
        s.hole_diameter_in = 26.0;
    } else if s.tvd_m < 1650.0 {
        s.next_casing_depth_m = 1650.0;
        s.hole_diameter_in = 17.5;
    } else if s.tvd_m < 3200.0 {
        s.next_casing_depth_m = 3200.0;
        s.hole_diameter_in = 12.25;
    } else {
        s.next_casing_depth_m = 3500.0;
        s.hole_diameter_in = 8.5;
    }
}

pub const MAX_PHYSICS_SUBSTEP_SEC: f64 = 30.0;

/// Advances the campaign simulation by `dt_sec` seconds (e.g. 1.0s at 1x, or scaled by 5x/20x/50x).
/// Subdivides large intervals into deterministic substeps (<= `MAX_PHYSICS_SUBSTEP_SEC`) and
/// stops early if a terminal or blocking transition occurs.
pub fn step_campaign(mut s: CampaignState, dt_sec: f64) -> CampaignStepOutput {
    let total_dt = dt_sec.clamp(0.05, 36000.0);
    if total_dt <= MAX_PHYSICS_SUBSTEP_SEC {
        return step_campaign_substep(s, total_dt);
    }

    let mut remaining = total_dt;
    let mut last_out: Option<CampaignStepOutput> = None;

    while remaining > 1e-6 {
        let step_dt = remaining.min(MAX_PHYSICS_SUBSTEP_SEC);
        let prev_state = s.op_state;
        let prev_stuck = s.stuck_pipe_active;
        let prev_kick = s.kick_active;

        let out = step_campaign_substep(s, step_dt);
        remaining -= step_dt;

        let entered_blocking = out.state.op_state == CampaignOperationalState::Blowout
            || (out.state.op_state == CampaignOperationalState::KickShutIn
                && prev_state != CampaignOperationalState::KickShutIn)
            || (out.state.op_state == CampaignOperationalState::CasingAndCementing
                && prev_state != CampaignOperationalState::CasingAndCementing)
            || (out.state.op_state == CampaignOperationalState::Connection
                && prev_state != CampaignOperationalState::Connection)
            || (out.state.stuck_pipe_active && !prev_stuck)
            || (out.state.kick_active && !prev_kick);

        s = out.state.clone();
        last_out = Some(out);

        if entered_blocking {
            break;
        }
    }

    last_out.expect("total_dt >= 0.05 guarantees at least one substep")
}

fn step_campaign_substep(mut s: CampaignState, dt: f64) -> CampaignStepOutput {
    let dt_hrs = dt / 3600.0;
    let dt_min = dt / 60.0;

    s.rig_time_hrs += dt_hrs;
    update_casing_schedule(&mut s);

    let (pp_emw, pf_emw, _, formation) = formation_pressures_emw(s.tvd_m.max(1.0));
    let pp_bar = hydrostatic_pressure_bar(pp_emw, s.tvd_m.max(1.0));
    let pf_bar = hydrostatic_pressure_bar(pf_emw, s.tvd_m.max(1.0));

    // Base hydraulics
    let mut hyd = compute_hydraulics(&HydraulicsInput {
        tvd_m: s.tvd_m.max(1.0),
        md_m: s.tvd_m.max(1.0),
        mud_weight_sg: s.mud_weight_sg,
        flow_rate_lpm: if s.bop_closed && !s.choke_open {
            100.0
        } else {
            s.flow_in_lpm.max(100.0)
        },
        pv_cp: s.pv_cp,
        yp_lb_100ft2: s.yp_lb_100ft2,
        hole_diameter_in: s.hole_diameter_in,
        pipe_od_in: s.pipe_od_in,
        pipe_id_in: s.pipe_id_in,
        nozzle_count: 5,
        nozzle_size_32nd: 13.0,
    });

    // Apply Pipe Washout signature: SPP drops 22% at constant SPM, Bit HHP drops ~35%
    if s.pipe_washout_active {
        hyd.standpipe_pressure_bar *= 0.78;
        hyd.standpipe_pressure_psi *= 0.78;
        hyd.bit_hhp *= 0.65;
    }

    // Base drilling mechanics
    let mut drill = compute_drilling_mechanics(&DrillingInput {
        tvd_m: s.tvd_m.max(1.0),
        wob_tons: s.wob_tons,
        rpm: s.rpm,
        mud_weight_sg: s.mud_weight_sg,
        bit_diameter_in: s.hole_diameter_in,
        bit_type: s.bit_type,
        hydraulic_cleaning_factor: Some(
            (0.55 + 0.5 * hyd.cuttings_transport_ratio).clamp(0.45, 1.15),
        ),
    });

    // Degrade ROP & increase Torque/MSE as Bit Health drops
    let health_frac = (s.bit_health_pct / 100.0).clamp(0.0, 1.0);
    let rop_eff_factor = 0.20 + 0.80 * health_frac;
    let dull_torque_factor = 1.0 + 0.45 * (1.0 - health_frac);
    drill.rop_m_hr *= rop_eff_factor;
    drill.rop_ft_hr *= rop_eff_factor;
    drill.surface_torque_kn_m *= dull_torque_factor;
    drill.surface_torque_ft_lbs *= dull_torque_factor;
    drill.mse_mpa *= dull_torque_factor;
    drill.mse_psi *= dull_torque_factor;

    // Update MAASP whenever mud weight changes relative to last LOT
    if s.last_casing_shoe_m > 0.0 {
        s.maasp_bar = ((s.lot_emw_sg - s.mud_weight_sg) * 0.0981 * s.last_casing_shoe_m).max(0.0);
    }

    // State Machine Execution
    s.swab_surge_bar = 0.0;
    s.guided_hint_ar = None;
    s.guided_hint_en = None;

    // Organic Failure Checks: Salt Creep & Pack-off
    if s.tvd_m >= 2400.0 && s.tvd_m <= 3150.0 && s.mud_weight_sg < 1.85 {
        s.salt_creep_active = true;
        drill.surface_torque_kn_m *= 1.65;
        if s.mud_weight_sg < 1.78 {
            s.stuck_pipe_active = true;
            drill.rop_m_hr = 0.0;
            drill.rop_ft_hr = 0.0;
        }
        s.guided_hint_ar = Some(
            "زحف الملح الثلاثي (Salt Creep): الكثافة أقل من 1.85 جم/سم³ — ارفع الكثافة إلى 1.98 أو اضغط الضبط الآمن.".into(),
        );
        s.guided_hint_en = Some(
            "Trias Salt Creep! MW < 1.85 g/cm³ — raise MW to 1.98 or click Reset to Default.".into(),
        );
    } else {
        s.salt_creep_active = false;
    }

    if s.op_state == CampaignOperationalState::Drilling
        && s.wob_tons > 1.0
        && s.rpm > 10.0
        && s.flow_in_lpm < 650.0
    {
        s.pack_off_active = true;
        s.stuck_pipe_active = true;
        hyd.standpipe_pressure_bar *= 1.45;
        drill.rop_m_hr = 0.0;
        drill.rop_ft_hr = 0.0;
        s.guided_hint_ar = Some(
            "تراكم الفتات (Pack-off) بسبب ضعف الضخ — ارفع سرعة المضخات (SPM) أو اضغط الضبط الآمن.".into(),
        );
        s.guided_hint_en = Some(
            "Cuttings Pack-off due to low pump rate — increase SPM or click Reset to Default.".into(),
        );
    } else {
        s.pack_off_active = false;
        if !s.salt_creep_active {
            s.stuck_pipe_active = false;
        }
    }

    match s.op_state {
        CampaignOperationalState::Drilling => {
            s.bit_depth_m = s.tvd_m;
            if s.wob_tons > 0.5 && s.rpm > 5.0 && !s.bop_closed && s.tvd_m < 3500.0 {
                s.bit_hours += dt_hrs;

                // Rebalanced Bit Wear: PDC lasts ~500–900m depending on formation hardness & WOB/RPM
                let k_bit = match s.bit_type {
                    BitType::Pdc => 0.072,
                    BitType::TriCone => 0.125,
                };
                let wear_delta = k_bit
                    * formation.hardness.powf(1.4)
                    * (s.wob_tons / 15.0).powf(1.1)
                    * (s.rpm / 100.0).powf(0.9)
                    * dt_hrs;
                s.bit_health_pct = (s.bit_health_pct - wear_delta).max(5.0);

                // Pipe Fatigue accumulation
                let fatigue_delta =
                    (0.45 * (s.rpm / 100.0) + 0.35 * (drill.surface_torque_kn_m / 20.0)) * dt_hrs;
                s.pipe_fatigue_pct = (s.pipe_fatigue_pct + fatigue_delta).min(100.0);
                if s.pipe_fatigue_pct >= 95.0 {
                    s.pipe_washout_active = true;
                }

                // Advance TVD
                let advance_m = drill.rop_m_hr * dt_hrs;
                s.tvd_m = (s.tvd_m + advance_m).min(3500.0);
                s.bit_depth_m = s.tvd_m;

                // Pause for Casing & Cementing at casing setting depths
                if s.tvd_m >= s.next_casing_depth_m && s.next_casing_depth_m < 3500.0 {
                    s.tvd_m = s.next_casing_depth_m;
                    s.bit_depth_m = s.tvd_m;
                    s.op_state = CampaignOperationalState::CasingAndCementing;
                } else if s.tvd_m >= s.next_connection_at_m && s.tvd_m < 3500.0 {
                    s.op_state = CampaignOperationalState::Connection;
                    s.connection_timer_sec = 4.0;
                    s.next_connection_at_m = s.tvd_m + 28.5; // Stand (28.5m)
                }
            }
            s.bhp_bar = hyd.ecd_pressure_bar_approx(s.tvd_m);
        }
        CampaignOperationalState::Connection => {
            s.connection_timer_sec -= dt;
            s.bhp_bar = hydrostatic_pressure_bar(s.mud_weight_sg, s.tvd_m.max(1.0));
            if s.connection_timer_sec <= 0.0 {
                s.op_state = CampaignOperationalState::Drilling;
            }
        }
        CampaignOperationalState::TrippingOut => {
            let swab = compute_swab_surge_bar(
                s.tripping_speed_m_min,
                s.pv_cp,
                s.yp_lb_100ft2,
                s.hole_diameter_in,
                s.pipe_od_in,
                s.bit_depth_m,
                true,
            );
            s.swab_surge_bar = swab;
            s.bit_depth_m = (s.bit_depth_m - s.tripping_speed_m_min * dt_min).max(0.0);
            let ph = hydrostatic_pressure_bar(s.mud_weight_sg, s.tvd_m.max(1.0));
            s.bhp_bar = (ph + swab).max(1.0);

            // Check Swab Kick!
            if s.bhp_bar < pp_bar && !s.kick_active {
                s.kick_active = true;
                s.influx_volume_m3 = 0.25;
                s.gas_top_depth_m = s.tvd_m;
            }
        }
        CampaignOperationalState::TrippingIn => {
            let surge = compute_swab_surge_bar(
                s.tripping_speed_m_min,
                s.pv_cp,
                s.yp_lb_100ft2,
                s.hole_diameter_in,
                s.pipe_od_in,
                s.bit_depth_m,
                false,
            );
            s.swab_surge_bar = surge;
            s.bit_depth_m = (s.bit_depth_m + s.tripping_speed_m_min * dt_min).min(s.tvd_m);
            let ph = hydrostatic_pressure_bar(s.mud_weight_sg, s.tvd_m.max(1.0));
            s.bhp_bar = ph + surge;
        }
        CampaignOperationalState::CasingAndCementing
        | CampaignOperationalState::LeakOffTest => {
            s.bhp_bar = hydrostatic_pressure_bar(s.mud_weight_sg, s.tvd_m.max(1.0));
        }
        CampaignOperationalState::KickShutIn => {
            s.bhp_bar = hydrostatic_pressure_bar(s.mud_weight_sg, s.tvd_m.max(1.0));
        }
        CampaignOperationalState::Blowout => {
            s.bhp_bar = pp_bar * 0.65;
        }
    }

    s.stands_in_hole = (s.bit_depth_m / 28.5).floor() as u32;

    // Lost Circulation Organic Check (ECD > Pf or SPP > 345 bar)
    if (s.bhp_bar > pf_bar || hyd.standpipe_pressure_bar > 345.0)
        && !s.bop_closed
        && s.op_state != CampaignOperationalState::Blowout
    {
        s.lost_circulation_active = true;
        s.flow_out_lpm = s.flow_in_lpm * 0.68;
        s.flow_out_pct = 68.0;
        s.guided_hint_ar = Some(
            "فقدان سائل الحفر (Lost Circulation): الضغط يتجاوز تحمل الطبقة — خفّض الضخ/الكثافة أو اضغط الضبط الآمن.".into(),
        );
        s.guided_hint_en = Some(
            "Lost Circulation! ECD/SPP exceeds formation limit — reduce SPM/MW or click Reset to Default.".into(),
        );
    } else {
        s.lost_circulation_active = false;
    }

    // Kick Escalation & Boyle's Law Gas Migration
    let ph_bottom = hydrostatic_pressure_bar(s.mud_weight_sg, s.tvd_m.max(1.0));
    if !s.kick_active && s.bhp_bar < pp_bar && s.op_state != CampaignOperationalState::Blowout {
        s.kick_active = true;
        s.influx_volume_m3 = 0.25;
        s.gas_top_depth_m = s.tvd_m;
        s.kick_open_seconds = 0.0;
    }

    if s.kick_active && s.op_state != CampaignOperationalState::Blowout {
        let underbalance = (pp_bar - ph_bottom).max(0.0);

        if s.pumping_kill_mud {
            // Ramp MW toward Kill Mud Weight & circulate kick out via choke
            let kmw_sg = pp_emw + 0.04;
            if s.mud_weight_sg < kmw_sg {
                s.mud_weight_sg = (s.mud_weight_sg + 0.02 * dt_min * 6.0).min(kmw_sg);
            }
            s.influx_volume_m3 = (s.influx_volume_m3 - 0.15 * dt).max(0.0);
            s.pit_gain_m3 = s.influx_volume_m3;
            if s.influx_volume_m3 <= 0.01 && s.mud_weight_sg >= kmw_sg - 0.01 {
                s.kick_active = false;
                s.pumping_kill_mud = false;
                s.bop_closed = false;
                s.choke_open = false;
                s.sidpp_bar = 0.0;
                s.sicp_bar = 0.0;
                s.gas_units_ppm = 180.0;
                s.op_state = CampaignOperationalState::Drilling;
            }
        } else if !s.bop_closed {
            // Uncontrolled open-well kick: gas migrates up & expands via Boyle's Law (P1*V1 = P2*V2)
            s.kick_open_seconds += dt;
            let p_prev = hydrostatic_pressure_bar(s.mud_weight_sg, s.gas_top_depth_m.max(5.0)).max(1.0);
            let migration_m = 45.0 * dt_min * 10.0; // accelerated for simulator visibility
            s.gas_top_depth_m = (s.gas_top_depth_m - migration_m).max(0.0);
            let p_new = hydrostatic_pressure_bar(s.mud_weight_sg, s.gas_top_depth_m.max(5.0)).max(1.0);

            let expansion_ratio = (p_prev / p_new).clamp(1.0, 1.35);
            let new_influx = (underbalance.max(12.0) * 0.018) * dt;
            s.influx_volume_m3 = (s.influx_volume_m3 * expansion_ratio + new_influx).min(45.0);
            s.pit_gain_m3 = s.influx_volume_m3;

            // Flow Out spikes above Flow In
            let surge_lpm = (s.influx_volume_m3 * 120.0).clamp(80.0, 1800.0);
            s.flow_out_lpm = s.flow_in_lpm + surge_lpm;
            s.flow_out_pct = (s.flow_out_lpm / s.flow_in_lpm.max(1.0)) * 100.0;
            s.gas_units_ppm = (4500.0 + s.influx_volume_m3 * 2500.0).min(95000.0);

            s.guided_hint_ar = Some(
                "تدفق غازي (Kick)! الكثافة منخفضة عن ضغط المكمن — أغلق الـ BOP فوراً ثم ارفع الكثافة أو اضغط الضبط الآمن.".into(),
            );
            s.guided_hint_en = Some(
                "Gas Kick detected! Close BOP immediately, then raise MW or click Reset to Default.".into(),
            );

            if s.gas_top_depth_m <= 0.0 || s.kick_open_seconds >= 18.0 {
                s.op_state = CampaignOperationalState::Blowout;
                s.blowout_reason_en = Some(
                    "SURFACE BLOWOUT: Gas kick was not shut in with the BOP and expanded to surface via Boyle's Law."
                        .into(),
                );
                s.blowout_reason_ar = Some(
                    "انفجار سطحي (Blowout): لم يتم إغلاق مانع الانفجار (BOP) في الوقت المناسب، مما سمح بتمدد الغاز حتى السطح وفق قانون بويل."
                        .into(),
                );
            }
        } else {
            // BOP is closed (Shut-In)
            s.op_state = CampaignOperationalState::KickShutIn;
            s.flow_out_lpm = if s.choke_open { 220.0 } else { 0.0 };
            s.flow_out_pct = if s.choke_open { 10.0 } else { 0.0 };
            s.sidpp_bar = (pp_bar - ph_bottom).max(0.0);
            // SICP rises slightly if choke is closed and gas migrates
            let gas_column_loss = (s.influx_volume_m3 * 4.5).min(35.0);
            s.sicp_bar = s.sidpp_bar + gas_column_loss + if s.choke_open { 0.0 } else { 3.5 * dt_min };

            if s.last_casing_shoe_m > 0.0 && s.sicp_bar > s.maasp_bar {
                s.op_state = CampaignOperationalState::Blowout;
                s.blowout_reason_en = Some(format!(
                    "UNDERGROUND BLOWOUT: Shut-in Casing Pressure ({:.1} bar) exceeded MAASP ({:.1} bar), fracturing the {:.0}m casing shoe!",
                    s.sicp_bar, s.maasp_bar, s.last_casing_shoe_m
                ));
                s.blowout_reason_ar = Some(format!(
                    "انفجار جوفي (Underground Blowout): تجاوز ضغط التغليف ({:.1} بار) أقصى ضغط مسموح به MAASP ({:.1} بار)، مما أدى لتشقق حذاء التغليف عند {:.0} م!",
                    s.sicp_bar, s.maasp_bar, s.last_casing_shoe_m
                ));
            }
        }
    } else if !s.kick_active && !s.lost_circulation_active {
        s.flow_out_lpm = if s.bop_closed && !s.choke_open {
            0.0
        } else {
            s.flow_in_lpm
        };
        s.flow_out_pct = if s.flow_in_lpm > 0.0 {
            (s.flow_out_lpm / s.flow_in_lpm) * 100.0
        } else {
            100.0
        };
        s.gas_units_ppm = 120.0 + (formation.hardness * 15.0);
    }

    let kick_offset = if s.kick_active { 45.0 } else { 0.0 };
    let mut well_control = evaluate_well_control(
        s.tvd_m.max(1.0),
        s.mud_weight_sg,
        hyd.ecd_sg,
        kick_offset,
    );
    // Reflect Surge lost circulation if RIH exceeded Pf
    if s.op_state == CampaignOperationalState::TrippingIn && s.bhp_bar > pf_bar {
        well_control.fracture_margin_bar = pf_bar - s.bhp_bar;
    }

    CampaignStepOutput {
        state: s,
        hydraulics: hyd,
        drilling: drill,
        well_control,
        formation,
    }
}

/// Helper trait to get ECD pressure in bar cleanly.
trait HydBarExt {
    fn ecd_pressure_bar_approx(&self, tvd_m: f64) -> f64;
}

impl HydBarExt for HydraulicsResult {
    fn ecd_pressure_bar_approx(&self, tvd_m: f64) -> f64 {
        hydrostatic_pressure_bar(self.ecd_sg, tvd_m.max(1.0))
    }
}

/// Performs one Leak-Off Test (LOT) pumping step against the current casing shoe.
pub fn execute_lot_step(mut s: CampaignState, volume_step_l: f64) -> LotStepResult {
    let shoe_tvd = s.last_casing_shoe_m.max(100.0);
    let (_, pf_emw, _, _) = formation_pressures_emw(shoe_tvd + 5.0);
    // True Leak-Off Pressure (LOP) at surface
    let lop_bar = ((pf_emw - s.mud_weight_sg) * 0.0981 * shoe_tvd).max(12.0);

    s.op_state = CampaignOperationalState::LeakOffTest;
    s.bop_closed = true;
    s.lot_volume_pumped_l += volume_step_l.clamp(5.0, 200.0);

    // Linear elastic pressure build-up (~0.18 bar per Liter pumped) up to LOP, then flattens/leaks off
    let raw_p = s.lot_volume_pumped_l * 0.18;
    let leaked_off = raw_p >= lop_bar;
    let surface_pressure_bar = if leaked_off {
        lop_bar - (raw_p - lop_bar) * 0.08
    } else {
        raw_p
    };

    if leaked_off {
        s.lot_emw_sg = s.mud_weight_sg + lop_bar / (0.0981 * shoe_tvd);
        s.maasp_bar = ((s.lot_emw_sg - s.mud_weight_sg) * 0.0981 * shoe_tvd).max(0.0);
        s.lot_completed_for_shoe_m = shoe_tvd;
    }

    LotStepResult {
        state: s,
        volume_pumped_l: surface_pressure_bar.max(0.0) / 0.18, // or actual pumped
        surface_pressure_bar: surface_pressure_bar.max(0.0),
        lop_bar,
        lot_emw_sg: pf_emw,
        maasp_bar: lop_bar,
        leaked_off,
    }
}

/// Applies a user-triggered operational or emergency event to CampaignState.
pub fn apply_campaign_event(mut s: CampaignState, event: CampaignEvent) -> CampaignState {
    match event {
        CampaignEvent::StartDrilling => {
            if s.op_state != CampaignOperationalState::Blowout {
                let f = formation_at_depth(s.tvd_m.max(1.0));
                s.op_state = CampaignOperationalState::Drilling;
                s.bop_closed = false;
                s.bit_depth_m = s.tvd_m;
                if s.wob_tons < 1.0 {
                    s.wob_tons = if f.hardness > 7.0 { 15.0 } else { 12.0 };
                }
                if s.rpm < 10.0 {
                    s.rpm = if f.hardness > 7.0 { 95.0 } else { 115.0 };
                }
                if s.flow_in_lpm < 1000.0 {
                    s.flow_in_lpm = 2400.0;
                }
            }
        }
        CampaignEvent::StartPooh => {
            s.op_state = CampaignOperationalState::TrippingOut;
            s.wob_tons = 0.0;
            s.rpm = 0.0;
        }
        CampaignEvent::StartRih => {
            s.op_state = CampaignOperationalState::TrippingIn;
            s.wob_tons = 0.0;
            s.rpm = 0.0;
        }
        CampaignEvent::RunCasingAndCement => {
            s.last_casing_shoe_m = s.tvd_m;
            s.lot_volume_pumped_l = 0.0;
            // Set recommended mud weight & bit for next section
            if s.tvd_m >= 3200.0 {
                s.mud_weight_sg = 1.48;
                s.hole_diameter_in = 8.5;
                s.bit_type = BitType::Pdc;
            } else if s.tvd_m >= 1650.0 {
                // Entering Jurassic / Lias (1,600–2,400m): safe MW is 1.32 g/cm³ before Trias Salt
                s.mud_weight_sg = 1.32;
                s.hole_diameter_in = 12.25;
                s.bit_type = BitType::Pdc;
            } else if s.tvd_m >= 100.0 {
                s.mud_weight_sg = 1.15;
                s.hole_diameter_in = 17.5;
                s.bit_type = BitType::TriCone;
            }
            update_casing_schedule(&mut s);
            s.op_state = CampaignOperationalState::Drilling;
        }
        CampaignEvent::StartLot => {
            s.op_state = CampaignOperationalState::LeakOffTest;
            s.bop_closed = true;
            s.lot_volume_pumped_l = 0.0;
        }
        CampaignEvent::TestPipeWashout => {
            s.pipe_washout_active = true;
            s.pipe_fatigue_pct = 96.0;
        }
        CampaignEvent::TriggerGasKick => {
            s.kick_active = true;
            s.influx_volume_m3 = 0.5;
            s.gas_top_depth_m = s.tvd_m;
            s.pit_gain_m3 = 0.5;
        }
        CampaignEvent::SimulateBlowout => {
            s.kick_active = true;
            s.gas_top_depth_m = 0.0;
            s.influx_volume_m3 = 28.0;
            s.pit_gain_m3 = 28.0;
            s.op_state = CampaignOperationalState::Blowout;
            s.blowout_reason_en = Some(
                "SIMULATED BLOWOUT: Uncontrolled high-pressure gas influx reached the rig floor."
                    .into(),
            );
            s.blowout_reason_ar = Some(
                "محاكاة انفجار بئر (Blowout): وصول تدفق غازي عالي الضغط غير مسيطر عليه إلى أرضية الحفر."
                    .into(),
            );
        }
        CampaignEvent::ShutInBop => {
            s.bop_closed = true;
            s.wob_tons = 0.0;
            s.rpm = 0.0;
            if s.kick_active {
                s.op_state = CampaignOperationalState::KickShutIn;
            }
        }
        CampaignEvent::OpenBop => {
            s.bop_closed = false;
            if s.op_state == CampaignOperationalState::KickShutIn && !s.kick_active {
                s.op_state = CampaignOperationalState::Drilling;
            }
        }
        CampaignEvent::ToggleChoke => {
            s.choke_open = !s.choke_open;
        }
        CampaignEvent::PumpKillMud => {
            if s.kick_active {
                s.bop_closed = true;
                s.choke_open = true;
                s.pumping_kill_mud = true;
            }
        }
        CampaignEvent::MakeConnection => {
            s.op_state = CampaignOperationalState::Connection;
            s.connection_timer_sec = 4.0;
        }
    }
    s
}

#[tauri::command]
pub fn init_campaign_state() -> CampaignState {
    CampaignState::default()
}

#[tauri::command]
pub fn step_campaign_tick(state: CampaignState, dt_sec: f64) -> CampaignStepOutput {
    step_campaign(state, dt_sec)
}

#[tauri::command]
pub fn run_lot_step(state: CampaignState, volume_step_l: f64) -> LotStepResult {
    execute_lot_step(state, volume_step_l)
}

#[tauri::command]
pub fn trigger_campaign_event(state: CampaignState, event: CampaignEvent) -> CampaignState {
    apply_campaign_event(state, event)
}

#[tauri::command]
pub fn replace_bit_or_pipe(
    mut state: CampaignState,
    replace_bit: bool,
    replace_pipe: bool,
) -> CampaignState {
    if replace_bit {
        state.bit_health_pct = 100.0;
        state.bit_hours = 0.0;
    }
    if replace_pipe {
        state.pipe_fatigue_pct = 0.0;
        state.pipe_washout_active = false;
    }
    state
}

/// IWCF Auto Kill Sheet output computed from current well state & SIDPP.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KillSheetResult {
    pub current_mw_sg: f64,
    pub kill_mud_weight_sg: f64,
    pub slow_pump_pressure_bar: f64,
    pub icp_bar: f64,
    pub fcp_bar: f64,
    pub surface_to_bit_strokes: u32,
    pub bit_to_surface_strokes: u32,
    pub total_circulation_strokes: u32,
}

#[tauri::command]
pub fn calculate_kill_sheet(
    tvd_m: f64,
    current_mw_sg: f64,
    sidpp_bar: f64,
    slow_pump_pressure_bar: f64,
    hole_diameter_in: f64,
    pipe_od_in: f64,
    pipe_id_in: f64,
) -> KillSheetResult {
    let tvd = tvd_m.max(10.0);
    let mw = current_mw_sg.max(0.8);
    let sidpp = sidpp_bar.max(0.0);
    let scr = slow_pump_pressure_bar.max(15.0);

    let kmw_sg = mw + sidpp / (0.0981 * tvd);
    let icp_bar = scr + sidpp;
    let fcp_bar = scr * (kmw_sg / mw);

    let in_to_m = 0.0254;
    let id_m = pipe_id_in.max(1.5) * in_to_m;
    let od_m = pipe_od_in.max(2.0) * in_to_m;
    let dh_m = hole_diameter_in.max(pipe_od_in + 0.5) * in_to_m;

    let ds_vol_l = std::f64::consts::FRAC_PI_4 * id_m * id_m * tvd * 1000.0;
    let ann_vol_l = std::f64::consts::FRAC_PI_4 * (dh_m * dh_m - od_m * od_m) * tvd * 1000.0;

    let l_per_stk = 18.8;
    let s2b = (ds_vol_l / l_per_stk).round() as u32;
    let b2s = (ann_vol_l / l_per_stk).round() as u32;

    KillSheetResult {
        current_mw_sg: mw,
        kill_mud_weight_sg: kmw_sg,
        slow_pump_pressure_bar: scr,
        icp_bar,
        fcp_bar,
        surface_to_bit_strokes: s2b,
        bit_to_surface_strokes: b2s,
        total_circulation_strokes: s2b + b2s,
    }
}

/// Resets MW, Flow Rate (SPM), WOB, and RPM to safe optimal values for the current formation
/// and stabilizes active organic alerts.
#[tauri::command]
pub fn reset_campaign_to_safe(mut state: CampaignState) -> CampaignState {
    let f = formation_at_depth(state.tvd_m.max(1.0));
    state.mud_weight_sg = f.recommended_mw_sg;
    state.flow_in_lpm = 2400.0;
    state.flow_out_lpm = 2400.0;
    state.flow_out_pct = 100.0;
    state.wob_tons = if f.hardness > 7.0 { 15.0 } else { 12.0 };
    state.rpm = if f.hardness > 7.0 { 95.0 } else { 115.0 };
    state.salt_creep_active = false;
    state.lost_circulation_active = false;
    state.pack_off_active = false;
    state.stuck_pipe_active = false;
    state.pipe_washout_active = false;
    state.kick_active = false;
    state.pumping_kill_mud = false;
    state.bop_closed = false;
    state.choke_open = false;
    state.influx_volume_m3 = 0.0;
    state.pit_gain_m3 = 0.0;
    state.sidpp_bar = 0.0;
    state.sicp_bar = 0.0;
    state.kick_open_seconds = 0.0;
    state.guided_hint_ar = None;
    state.guided_hint_en = None;
    state.blowout_reason_ar = None;
    state.blowout_reason_en = None;
    state.op_state = CampaignOperationalState::Drilling;
    state.bit_depth_m = state.tvd_m;
    state
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_bit_wear_and_pipe_washout() {
        let mut s = CampaignState::default();
        s.tvd_m = 3350.0; // Cambrian hard quartzitic rock (hardness 9.2)
        s.wob_tons = 22.0;
        s.rpm = 130.0;
        let out = step_campaign(s, 120.0);
        assert!(out.state.bit_health_pct < 100.0);
        assert!(out.state.pipe_fatigue_pct > 0.0);

        // Washout reduces SPP by ~22%
        let s_clean = CampaignState::default();
        let out_clean = step_campaign(s_clean.clone(), 1.0);
        let s_wash = apply_campaign_event(s_clean, CampaignEvent::TestPipeWashout);
        let out_wash = step_campaign(s_wash, 1.0);
        assert!(out_wash.hydraulics.standpipe_pressure_bar < out_clean.hydraulics.standpipe_pressure_bar * 0.85);
    }

    #[test]
    fn test_swab_and_surge_pressures() {
        let swab = compute_swab_surge_bar(25.0, 28.0, 18.0, 12.25, 5.0, 2800.0, true);
        let surge = compute_swab_surge_bar(25.0, 28.0, 18.0, 12.25, 5.0, 2800.0, false);
        assert!(swab < 0.0);
        assert!(surge > 0.0);
        assert!((swab.abs() - surge).abs() < 1e-6);
    }

    #[test]
    fn test_lot_and_maasp() {
        let mut s = CampaignState::default();
        s.last_casing_shoe_m = 1650.0;
        s.mud_weight_sg = 1.15;
        let mut res = execute_lot_step(s, 100.0);
        assert!(!res.leaked_off);
        assert!(res.surface_pressure_bar > 0.0);

        // Pump enough volume to reach LOP
        for _ in 0..10 {
            res = execute_lot_step(res.state, 100.0);
        }
        assert!(res.leaked_off);
        assert!(res.state.maasp_bar > 0.0);
        assert!(res.state.lot_emw_sg > 1.15);
    }

    #[test]
    fn test_kick_to_blowout_escalation() {
        let mut s = CampaignState::default();
        s.tvd_m = 3400.0;
        s.mud_weight_sg = 1.48;
        s = apply_campaign_event(s, CampaignEvent::TriggerGasKick);
        assert!(s.kick_active);

        // Leaving BOP open lets gas migrate to surface and trigger Blowout
        for _ in 0..20 {
            let out = step_campaign(s, 60.0);
            s = out.state;
            if s.op_state == CampaignOperationalState::Blowout {
                break;
            }
        }
        assert_eq!(s.op_state, CampaignOperationalState::Blowout);
        assert!(s.blowout_reason_en.is_some());
    }

    #[test]
    fn test_organic_failures_and_reset() {
        let mut s = CampaignState::default();
        // Enter Trias Salifère with low MW (< 1.85) -> Salt Creep + Gas Kick
        s.tvd_m = 2800.0;
        s.mud_weight_sg = 1.60;
        let out = step_campaign(s, 1.0);
        assert!(out.state.salt_creep_active);
        assert!(out.state.guided_hint_ar.is_some());

        // Reset to safe clears alerts and sets recommended MW (1.98)
        let safe = reset_campaign_to_safe(out.state);
        assert!(!safe.salt_creep_active);
        assert!(!safe.kick_active);
        assert!((safe.mud_weight_sg - 1.98).abs() < 1e-6);
    }

    #[test]
    fn test_cambrian_underbalanced_triggers_organic_kick() {
        let mut s = CampaignState::default();
        s.tvd_m = 3400.0;
        s.bit_depth_m = 3400.0;
        s.last_casing_shoe_m = 3200.0;
        s.mud_weight_sg = 1.15; // Below Cambrian pore pressure (~1.40)
        let out = step_campaign(s, 1.0);
        assert!(out.state.kick_active, "Low MW in Cambrian must trigger organic kick");
    }

    #[test]
    fn test_realistic_bit_wear_100m_drilling() {
        let mut s = CampaignState::default();
        s.tvd_m = 500.0;
        s.bit_depth_m = 500.0;
        s.mud_weight_sg = 1.08;
        s.wob_tons = 12.0;
        s.rpm = 110.0;
        // Simulate ~100 m of drilling in Senonian
        while s.tvd_m < 600.0 {
            let out = step_campaign(s, 30.0);
            s = out.state;
        }
        assert!(
            s.bit_health_pct > 50.0,
            "PDC bit should retain >50% health after 100m normal drilling, got {}",
            s.bit_health_pct
        );
    }

    #[test]
    fn test_reset_to_safe_across_all_formations() {
        let depths = [50.0, 600.0, 1350.0, 2000.0, 2800.0, 3220.0, 3400.0];
        for d in depths {
            let mut s = CampaignState::default();
            s.tvd_m = d;
            s.bit_depth_m = d;
            let safe = reset_campaign_to_safe(s);
            let out = step_campaign(safe, 1.0);
            assert!(!out.state.kick_active, "Safe reset must not kick at {d}m");
            assert!(!out.state.salt_creep_active, "Safe reset must not salt-creep at {d}m");
            assert!(!out.state.lost_circulation_active, "Safe reset must not lose circulation at {d}m");
        }
    }

    #[test]
    fn test_substepping_fast_forward_equivalence() {
        let mut s_base = CampaignState::default();
        s_base.tvd_m = 300.0;
        s_base.bit_depth_m = 300.0;
        s_base.last_casing_shoe_m = 100.0;
        s_base.next_casing_depth_m = 1650.0;
        s_base.next_connection_at_m = 5000.0;
        s_base.mud_weight_sg = 1.25;
        s_base.wob_tons = 12.0;
        s_base.rpm = 110.0;

        let out_fast = step_campaign(s_base.clone(), 600.0);

        let mut s_step = s_base;
        let mut out_step = None;
        for _ in 0..20 {
            let out = step_campaign(s_step, 30.0);
            s_step = out.state.clone();
            out_step = Some(out);
        }
        let out_step = out_step.unwrap();

        assert!(
            (out_fast.state.tvd_m - out_step.state.tvd_m).abs() < 1e-9,
            "TVD mismatch: {} vs {}",
            out_fast.state.tvd_m,
            out_step.state.tvd_m
        );
        assert!(
            (out_fast.state.bit_health_pct - out_step.state.bit_health_pct).abs() < 1e-9,
            "Bit health mismatch"
        );
        assert!(
            (out_fast.state.pipe_fatigue_pct - out_step.state.pipe_fatigue_pct).abs() < 1e-9,
            "Pipe fatigue mismatch"
        );
        assert!(
            (out_fast.state.rig_time_hrs - out_step.state.rig_time_hrs).abs() < 1e-9,
            "Rig time mismatch"
        );
    }

    #[test]
    fn test_substepping_early_stop_on_casing_and_hazard() {
        // 1. Stops immediately when hitting casing shoe during large fast-forward
        let mut s_casing = CampaignState::default();
        s_casing.tvd_m = 1649.0;
        s_casing.bit_depth_m = 1649.0;
        s_casing.last_casing_shoe_m = 100.0;
        s_casing.next_casing_depth_m = 1650.0;
        s_casing.next_connection_at_m = 5000.0;
        s_casing.mud_weight_sg = 1.25;
        s_casing.wob_tons = 12.0;
        s_casing.rpm = 110.0;

        let out_casing = step_campaign(s_casing, 3600.0);
        assert_eq!(out_casing.state.op_state, CampaignOperationalState::CasingAndCementing);
        assert!((out_casing.state.tvd_m - 1650.0).abs() < 1e-6);
        assert!(out_casing.state.rig_time_hrs < 0.9, "Should stop early at casing shoe, got {} hrs", out_casing.state.rig_time_hrs);

        // 2. Stops immediately on stuck pipe / salt creep hazard onset
        let mut s_salt = CampaignState::default();
        s_salt.tvd_m = 2500.0;
        s_salt.bit_depth_m = 2500.0;
        s_salt.last_casing_shoe_m = 1650.0;
        s_salt.next_casing_depth_m = 3200.0;
        s_salt.next_connection_at_m = 5000.0;
        s_salt.mud_weight_sg = 1.60; // < 1.78 triggers stuck_pipe_active
        let out_salt = step_campaign(s_salt, 3600.0);
        assert!(out_salt.state.stuck_pipe_active);
        assert!(out_salt.state.rig_time_hrs < 0.05, "Should stop on first substep when stuck");
    }
}
