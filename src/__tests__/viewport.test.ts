import { describe, expect, it, vi } from "vitest";
import type { CampaignState, CampaignStepOutput, CasingStage } from "../types/physics";
import {
  SCHEMATIC_VIEWBOX,
  buildDepthTicks,
  computeCasingVisuals,
  computeKickZoneVisual,
  depthMToSvgY,
  holeDiameterToHalfWidth,
} from "../utils/wellboreSchematic";

const baseState: CampaignState = {
  op_state: "drilling",
  tvd_m: 1850,
  bit_depth_m: 1850,
  next_casing_depth_m: 3200,
  last_casing_shoe_m: 1650,
  lot_completed_for_shoe_m: 1650,
  stands_in_hole: 64,
  rig_time_hrs: 18.5,
  bit_hours: 12.2,
  bit_health_pct: 74,
  pipe_fatigue_pct: 18,
  pipe_washout_active: false,
  mud_weight_sg: 1.32,
  flow_in_lpm: 2200,
  flow_out_lpm: 2200,
  flow_out_pct: 100,
  wob_tons: 14,
  rpm: 110,
  pv_cp: 22,
  yp_lb_100ft2: 16,
  hole_diameter_in: 12.25,
  pipe_od_in: 5.0,
  pipe_id_in: 4.276,
  bit_type: "pdc",
  tripping_speed_m_min: 18,
  swab_surge_bar: 0,
  bhp_bar: 245,
  lot_emw_sg: 1.68,
  maasp_bar: 58,
  lot_volume_pumped_l: 0,
  bop_closed: false,
  choke_open: false,
  kick_active: false,
  pumping_kill_mud: false,
  influx_volume_m3: 0,
  gas_top_depth_m: 1850,
  pit_gain_m3: 0,
  gas_units_ppm: 180,
  sidpp_bar: 0,
  sicp_bar: 0,
  next_connection_at_m: 1880,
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

const sampleCasings: CasingStage[] = [
  {
    stage: 1,
    name_en: "Conductor",
    name_ar: "توجيهي",
    hole_size_in: 26,
    hole_size_label: '26"',
    casing_od_in: 18.625,
    casing_label: '18-5/8"',
    top_m: 0,
    bottom_m: 100,
    purpose_en: "",
    purpose_ar: "",
  },
  {
    stage: 2,
    name_en: "Surface",
    name_ar: "سطحي",
    hole_size_in: 17.5,
    hole_size_label: '17-1/2"',
    casing_od_in: 13.375,
    casing_label: '13-3/8"',
    top_m: 0,
    bottom_m: 1650,
    purpose_en: "",
    purpose_ar: "",
  },
  {
    stage: 3,
    name_en: "Intermediate",
    name_ar: "متوسط",
    hole_size_in: 12.25,
    hole_size_label: '12-1/4"',
    casing_od_in: 9.625,
    casing_label: '9-5/8"',
    top_m: 0,
    bottom_m: 3200,
    purpose_en: "",
    purpose_ar: "",
  },
  {
    stage: 4,
    name_en: "Production Liner",
    name_ar: "بطانة إنتاج",
    hole_size_in: 8.5,
    hole_size_label: '8-1/2"',
    casing_od_in: 7,
    casing_label: '7"',
    top_m: 3150,
    bottom_m: 3500,
    purpose_en: "",
    purpose_ar: "",
  },
];

vi.mock("../core/physicsBridge", () => ({
  physicsBridge: {
    initCampaignState: vi.fn(async () => ({ ...baseState })),
    stepCampaignTick: vi.fn(
      async (state: CampaignState): Promise<CampaignStepOutput> =>
        ({
          state: { ...state },
          formation: {
            id: "jurassic_lias",
            name_en: "Jurassic / Lias",
            name_ar: "الجوراسي / اللياس",
            top_m: 1600,
            bottom_m: 2400,
            lithology_en: "Carbonates",
            lithology_ar: "كربونات",
            hazards_en: "",
            hazards_ar: "",
            hardness: 5.5,
            pore_pressure_emw_top: 1.12,
            pore_pressure_emw_bottom: 1.22,
            fracture_emw_top: 1.62,
            fracture_emw_bottom: 1.85,
            overburden_emw: 2.3,
            recommended_mw_sg: 1.32,
            recommended_mud_type: "OBM",
            color_hex: "#64748B",
          },
          hydraulics: {
            hydrostatic_pressure_bar: 240,
            hydrostatic_pressure_psi: 3480,
            ecd_sg: 1.36,
            ecd_ppg: 11.3,
            annular_pressure_loss_bar: 5,
            bit_pressure_drop_bar: 22,
            standpipe_pressure_bar: 118,
            standpipe_pressure_psi: 1711,
            annular_velocity_m_s: 0.72,
            cuttings_slip_velocity_m_s: 0.16,
            cuttings_transport_ratio: 0.78,
            hole_cleaning_status_en: "good",
            hole_cleaning_status_ar: "جيد",
          },
          drilling: {
            rop_m_hr: 14.2,
            rop_ft_hr: 46.6,
            surface_torque_kn_m: 9.8,
            mse_mpa: 165,
            hookload_tons: 84.5,
          },
          well_control: {
            pore_pressure_bar: 215,
            fracture_pressure_bar: 305,
            hydrostatic_pressure_bar: 240,
            temperature_c: 78,
            overbalance_bar: 25,
            status: "safe",
            influx_rate_lpm: 0,
            message_en: "Safe",
            message_ar: "آمن",
          },
        }) as unknown as CampaignStepOutput
    ),
    resetCampaignToSafe: vi.fn(async (s: CampaignState) => ({ ...s })),
    triggerCampaignEvent: vi.fn(async (s: CampaignState) => ({ ...s })),
    calculateKillSheet: vi.fn(async () => ({
      current_mw_sg: 1.32,
      kill_mud_weight_sg: 1.48,
      slow_pump_pressure_bar: 32,
      icp_bar: 72,
      fcp_bar: 38,
      surface_to_bit_strokes: 950,
      bit_to_surface_strokes: 1450,
      total_circulation_strokes: 2400,
    })),
  },
}));

import { useSim3dStore } from "../stores/sim3dStore";

describe("2D | 3D viewport switching", () => {
  it("remembers last view mode independently per module without altering simulation state", async () => {
    const store = useSim3dStore();
    await store.openSuiteModule("well-drilling");
    store.s3d.isRunning = true;
    store.s3d.autoBuildActive = true;
    const beforeState = JSON.stringify(store.s3d.campaignState);
    const beforeOut = JSON.stringify(store.s3d.lastOutput);

    expect(store.activeViewportMode.value).toBe("3d");
    store.setViewportMode("2d");
    expect(store.activeViewportMode.value).toBe("2d");
    expect(store.s3d.viewportModeByModule.drilling).toBe("2d");
    expect(store.s3d.viewportModeByModule.well_control).toBe("3d");

    // Exact simulation state preserved (no reset, no pause, no advance)
    expect(store.s3d.isRunning).toBe(true);
    expect(store.s3d.autoBuildActive).toBe(true);
    expect(JSON.stringify(store.s3d.campaignState)).toBe(beforeState);
    expect(JSON.stringify(store.s3d.lastOutput)).toBe(beforeOut);

    // Switch to well_control — keeps its own remembered mode (3d)
    await store.switchPrimaryModule("well_control");
    expect(store.activeViewportMode.value).toBe("3d");

    // Switch back to drilling — still remembers 2d
    await store.switchPrimaryModule("drilling");
    expect(store.activeViewportMode.value).toBe("2d");

    // Toggle back to 3d without changing running state
    store.s3d.isRunning = true;
    store.setViewportMode("3d");
    expect(store.activeViewportMode.value).toBe("3d");
    expect(store.s3d.isRunning).toBe(true);
  });
});

describe("wellboreSchematic geometry helpers", () => {
  it("maps 0..3500 m TVD linearly and clamps out-of-range depths", () => {
    expect(depthMToSvgY(0)).toBe(SCHEMATIC_VIEWBOX.plotTop);
    expect(depthMToSvgY(3500)).toBe(SCHEMATIC_VIEWBOX.plotBottom);
    expect(depthMToSvgY(-100)).toBe(SCHEMATIC_VIEWBOX.plotTop);
    expect(depthMToSvgY(5000)).toBe(SCHEMATIC_VIEWBOX.plotBottom);
    expect(depthMToSvgY(1750)).toBeCloseTo(
      (SCHEMATIC_VIEWBOX.plotTop + SCHEMATIC_VIEWBOX.plotBottom) / 2,
      4
    );
  });

  it("builds depth ticks with major ticks every 500 m", () => {
    const ticks = buildDepthTicks(3500);
    expect(ticks.length).toBe(36);
    expect(ticks.filter((t) => t.major).map((t) => t.depthM)).toEqual([
      0, 500, 1000, 1500, 2000, 2500, 3000, 3500,
    ]);
  });

  it("marks installed casing strings and active cementing sheath accurately", () => {
    const visuals = computeCasingVisuals(sampleCasings, baseState, 3200, 0.75);
    expect(visuals[0].installed).toBe(true);
    expect(visuals[1].installed).toBe(true);
    expect(visuals[2].installed).toBe(false);
    expect(visuals[2].activelyCementing).toBe(true);
    expect(visuals[2].cementTopY).toBeLessThan(visuals[2].cementBottomY);
    expect(visuals[3].installed).toBe(false);
    expect(visuals[3].isLiner).toBe(true);
  });

  it("shows kick zone and bubbles only when kick/blowout is active", () => {
    expect(computeKickZoneVisual(baseState).active).toBe(false);

    const kickVisual = computeKickZoneVisual({
      ...baseState,
      tvd_m: 3400,
      kick_active: true,
      influx_volume_m3: 2.4,
      gas_top_depth_m: 2950,
    });
    expect(kickVisual.active).toBe(true);
    expect(kickVisual.bubbles.length).toBeGreaterThanOrEqual(4);
    expect(kickVisual.yTop).toBeLessThan(kickVisual.yBottom);
  });

  it("maps active hole diameter to expected schematic widths", () => {
    expect(holeDiameterToHalfWidth(26)).toBe(44);
    expect(holeDiameterToHalfWidth(17.5)).toBe(34);
    expect(holeDiameterToHalfWidth(12.25)).toBe(24);
    expect(holeDiameterToHalfWidth(8.5)).toBe(16);
  });
});
