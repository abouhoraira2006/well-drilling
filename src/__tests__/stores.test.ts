import { describe, expect, it, vi } from "vitest";
import type { CampaignState, CampaignStepOutput } from "../types/physics";

const mockCampaignState: CampaignState = {
  op_state: "drilling",
  tvd_m: 50,
  bit_depth_m: 50,
  next_casing_depth_m: 100,
  last_casing_shoe_m: 0,
  lot_completed_for_shoe_m: 0,
  stands_in_hole: 2,
  rig_time_hrs: 0.5,
  bit_hours: 0.5,
  bit_health_pct: 100,
  pipe_fatigue_pct: 0,
  pipe_washout_active: false,
  mud_weight_sg: 1.08,
  flow_in_lpm: 2400,
  flow_out_lpm: 2400,
  flow_out_pct: 100,
  wob_tons: 10,
  rpm: 110,
  pv_cp: 18,
  yp_lb_100ft2: 14,
  hole_diameter_in: 17.5,
  pipe_od_in: 5.0,
  pipe_id_in: 4.276,
  bit_type: "pdc",
  tripping_speed_m_min: 18,
  swab_surge_bar: 0,
  bhp_bar: 5.3,
  lot_emw_sg: 1.45,
  maasp_bar: 45,
  lot_volume_pumped_l: 0,
  bop_closed: false,
  choke_open: false,
  kick_active: false,
  pumping_kill_mud: false,
  influx_volume_m3: 0,
  gas_top_depth_m: 50,
  pit_gain_m3: 0,
  gas_units_ppm: 120,
  sidpp_bar: 0,
  sicp_bar: 0,
  next_connection_at_m: 80,
  connection_timer_sec: 0,
  salt_creep_active: false,
  lost_circulation_active: false,
  pack_off_active: false,
  stuck_pipe_active: false,
  kick_open_seconds: 0,
  guided_hint_en: null,
  guided_hint_ar: null,
  blowout_reason_en: null,
  blowout_reason_ar: null,
};

const mockStepOutput = (state: CampaignState): CampaignStepOutput =>
  ({
    state,
    formation: {
      id: "mio",
      name_en: "Mio-Pliocene",
      name_ar: "الميو-بليوسين",
      top_m: 0,
      bottom_m: 250,
      lithology_en: "Sandstone",
      lithology_ar: "حجر رملي",
      hazards_en: "",
      hazards_ar: "",
      hardness: 2.5,
      pore_pressure_emw_top: 1.03,
      pore_pressure_emw_bottom: 1.05,
      fracture_emw_top: 1.35,
      fracture_emw_bottom: 1.42,
      overburden_emw: 2.0,
      recommended_mw_sg: 1.08,
      recommended_mud_type: "WBM",
      color_hex: "#b45309",
    },
    hydraulics: {
      hydrostatic_pressure_bar: 5.3,
      hydrostatic_pressure_psi: 76.9,
      ecd_sg: 1.09,
      ecd_ppg: 9.1,
      annular_pressure_loss_bar: 1.2,
      bit_pressure_drop_bar: 18,
      standpipe_pressure_bar: 45,
      standpipe_pressure_psi: 652,
      annular_velocity_m_s: 0.75,
      cuttings_slip_velocity_m_s: 0.18,
      cuttings_transport_ratio: 0.76,
      hole_cleaning_status_en: "good",
      hole_cleaning_status_ar: "جيد",
    },
    drilling: {
      rop_m_hr: 18.4,
      rop_ft_hr: 60.4,
      surface_torque_kn_m: 4.9,
      mse_mpa: 120,
      hookload_tons: 21.8,
    },
    well_control: {
      pore_pressure_bar: 5.1,
      fracture_pressure_bar: 6.8,
      hydrostatic_pressure_bar: 5.3,
      temperature_c: 28,
      overbalance_bar: 0.2,
      status: "safe",
      influx_rate_lpm: 0,
      message_en: "Safe",
      message_ar: "آمن",
    },
  }) as unknown as CampaignStepOutput;

vi.mock("../core/physicsBridge", () => ({
  physicsBridge: {
    initCampaignState: vi.fn(async () => ({ ...mockCampaignState })),
    stepCampaignTick: vi.fn(async (s: CampaignState) => mockStepOutput(s)),
    resetCampaignToSafe: vi.fn(async (s: CampaignState) => ({
      ...s,
      kick_active: false,
      salt_creep_active: false,
      mud_weight_sg: 1.08,
    })),
    triggerCampaignEvent: vi.fn(async (s: CampaignState) => ({ ...s })),
    calculateKillSheet: vi.fn(async () => ({
      kill_mud_weight_sg: 1.48,
      icp_bar: 72,
      fcp_bar: 38,
      slow_pump_pressure_bar: 32,
      surface_to_bit_strokes: 950,
      bit_to_surface_strokes: 1450,
      total_circulation_strokes: 2400,
      current_mw_sg: 1.32,
      sidpp_bar: 40,
      tvd_m: 3340,
    })),
  },
}));

import { useSim3dStore } from "../stores/sim3dStore";

describe("useSim3dStore", () => {
  it("starts cleanly at hub with paused simulation", () => {
    const { s3d } = useSim3dStore();
    expect(s3d.activeModuleId).toBe("hub");
    expect(s3d.isRunning).toBe(false);
    expect(s3d.autoBuildActive).toBe(false);
  });

  it("switches modules and returns to hub cleanly", async () => {
    const { s3d, openSuiteModule, goToHub } = useSim3dStore();
    await openSuiteModule("well-drilling");
    expect(s3d.activeModuleId).toBe("well-drilling");
    expect(s3d.primaryModule).toBe("drilling");
    expect(s3d.campaignState).not.toBeNull();

    goToHub();
    expect(s3d.activeModuleId).toBe("hub");
    expect(s3d.isRunning).toBe(false);
  });

  it("supports auto-build speed selection and safe reset", async () => {
    const { s3d, openSuiteModule, setAutoBuildSpeed, resetToSafe } = useSim3dStore();
    await openSuiteModule("well-drilling");
    setAutoBuildSpeed("medium");
    expect(s3d.autoBuildSpeed).toBe("medium");

    if (s3d.campaignState) {
      s3d.campaignState.kick_active = true;
    }
    await resetToSafe();
    expect(s3d.campaignState?.kick_active).toBe(false);
    expect(s3d.autoBuildActive).toBe(false);
  });
});
