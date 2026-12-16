export type EquipmentCategory =
  | "hoisting"
  | "rotating"
  | "well_control"
  | "circulation"
  | "solids_control";

export interface EquipmentSpec {
  id: string;
  name_en: string;
  name_ar: string;
  category: EquipmentCategory;
  category_label_en: string;
  category_label_ar: string;
  model_type: string;
  pressure_rating: string;
  dimensions_capacity: string;
  power_rating: string;
  api_standard: string;
  function_en: string;
  function_ar: string;
  safety_checks_en: string;
  safety_checks_ar: string;
  separation_microns: string | null;
  telemetry_keys: string[];
}

export interface Formation {
  id: string;
  name_en: string;
  name_ar: string;
  top_m: number;
  bottom_m: number;
  lithology_en: string;
  lithology_ar: string;
  hazards_en: string;
  hazards_ar: string;
  hardness: number;
  pore_pressure_emw_top: number;
  pore_pressure_emw_bottom: number;
  fracture_emw_top: number;
  fracture_emw_bottom: number;
  overburden_emw: number;
  recommended_mw_sg: number;
  recommended_mud_type: string;
  color_hex: string;
}

export interface CasingStage {
  stage: number;
  name_en: string;
  name_ar: string;
  hole_size_in: number;
  hole_size_label: string;
  casing_od_in: number;
  casing_label: string;
  top_m: number;
  bottom_m: number;
  purpose_en: string;
  purpose_ar: string;
}

export type WellControlStatus =
  | "safe"
  | "kick_alert"
  | "lost_circulation_alert"
  | "narrow_margin_warning";

export interface WellControlCheck {
  tvd_m: number;
  formation_name_en: string;
  formation_name_ar: string;
  status: WellControlStatus;
  hydrostatic_pressure_bar: number;
  hydrostatic_pressure_psi: number;
  ecd_pressure_bar: number;
  ecd_pressure_psi: number;
  pore_pressure_bar: number;
  pore_pressure_psi: number;
  fracture_pressure_bar: number;
  fracture_pressure_psi: number;
  overburden_pressure_bar: number;
  temperature_c: number;
  overbalance_bar: number;
  fracture_margin_bar: number;
  influx_rate_lpm: number;
  pit_gain_m3_per_min: number;
  kill_mud_weight_sg: number;
  kill_mud_weight_ppg: number;
  message_en: string;
  message_ar: string;
}

export interface PressureWindowPoint {
  depth_m: number;
  pore_pressure_bar: number;
  hydrostatic_pressure_bar: number;
  ecd_pressure_bar: number;
  fracture_pressure_bar: number;
  overburden_pressure_bar: number;
  pore_pressure_emw_sg: number;
  fracture_emw_sg: number;
}

export interface HydraulicsResult {
  hydrostatic_pressure_bar: number;
  hydrostatic_pressure_psi: number;
  annular_pressure_loss_bar: number;
  annular_pressure_loss_psi: number;
  drillstring_pressure_loss_bar: number;
  drillstring_pressure_loss_psi: number;
  surface_pressure_loss_bar: number;
  bit_pressure_drop_bar: number;
  bit_pressure_drop_psi: number;
  standpipe_pressure_bar: number;
  standpipe_pressure_psi: number;
  ecd_sg: number;
  ecd_ppg: number;
  tfa_in2: number;
  nozzle_velocity_ft_s: number;
  nozzle_velocity_m_s: number;
  bit_hhp: number;
  total_pump_hhp: number;
  jet_impact_force_lbf: number;
  jet_impact_force_n: number;
  annular_velocity_ft_min: number;
  annular_velocity_m_s: number;
  cuttings_slip_velocity_ft_min: number;
  cuttings_slip_velocity_m_s: number;
  cuttings_transport_ratio: number;
  hole_cleaning_status_en: string;
  hole_cleaning_status_ar: string;
}

export interface RheologyCurvePoint {
  shear_rate_s_inv: number;
  bingham_stress_lb_100ft2: number;
  bingham_stress_pa: number;
  power_law_stress_lb_100ft2: number;
  power_law_stress_pa: number;
}

export interface RheologyResult {
  pv_cp: number;
  yp_lb_100ft2: number;
  apparent_viscosity_cp: number;
  power_law_n: number;
  power_law_k_oilfield: number;
  power_law_k_pa_sn: number;
  theta_600: number;
  theta_300: number;
  theta_200: number;
  theta_100: number;
  theta_6: number;
  theta_3: number;
  fluid_behavior_en: string;
  fluid_behavior_ar: string;
  curve: RheologyCurvePoint[];
}

export type BitType = "pdc" | "tri_cone";

export interface DrillingResult {
  rop_m_hr: number;
  rop_ft_hr: number;
  buoyancy_factor: number;
  string_weight_air_tons: number;
  string_weight_air_klbs: number;
  hookload_tons: number;
  hookload_klbs: number;
  surface_torque_kn_m: number;
  surface_torque_ft_lbs: number;
  mse_mpa: number;
  mse_psi: number;
  overbalance_bar: number;
  formation_hardness: number;
  formation_name_en: string;
  formation_name_ar: string;
}

export interface SimulationInput {
  tvd_m: number;
  mud_weight_sg: number;
  flow_rate_lpm: number;
  wob_tons: number;
  rpm: number;
  pv_cp: number;
  yp_lb_100ft2: number;
  hole_diameter_in: number;
  pipe_od_in: number;
  pipe_id_in: number;
  nozzle_count: number;
  nozzle_size_32nd: number;
  bit_type: BitType;
  simulate_kick_offset_bar: number | null;
}

export interface SimulationTelemetry {
  hydraulics: HydraulicsResult;
  rheology: RheologyResult;
  drilling: DrillingResult;
  well_control: WellControlCheck;
}

export type CampaignOperationalState =
  | "drilling"
  | "connection"
  | "tripping_out"
  | "tripping_in"
  | "casing_and_cementing"
  | "leak_off_test"
  | "kick_shut_in"
  | "blowout";

export type CampaignEvent =
  | "start_drilling"
  | "start_pooh"
  | "start_rih"
  | "run_casing_and_cement"
  | "start_lot"
  | "test_pipe_washout"
  | "trigger_gas_kick"
  | "simulate_blowout"
  | "shut_in_bop"
  | "open_bop"
  | "toggle_choke"
  | "pump_kill_mud"
  | "make_connection";

export interface CampaignState {
  op_state: CampaignOperationalState;
  tvd_m: number;
  bit_depth_m: number;
  next_casing_depth_m: number;
  last_casing_shoe_m: number;
  lot_completed_for_shoe_m: number;
  stands_in_hole: number;
  rig_time_hrs: number;
  bit_hours: number;
  bit_health_pct: number;
  pipe_fatigue_pct: number;
  pipe_washout_active: boolean;
  mud_weight_sg: number;
  flow_in_lpm: number;
  flow_out_lpm: number;
  flow_out_pct: number;
  wob_tons: number;
  rpm: number;
  pv_cp: number;
  yp_lb_100ft2: number;
  hole_diameter_in: number;
  pipe_od_in: number;
  pipe_id_in: number;
  bit_type: BitType;
  tripping_speed_m_min: number;
  swab_surge_bar: number;
  bhp_bar: number;
  lot_emw_sg: number;
  maasp_bar: number;
  lot_volume_pumped_l: number;
  bop_closed: boolean;
  choke_open: boolean;
  kick_active: boolean;
  pumping_kill_mud: boolean;
  influx_volume_m3: number;
  gas_top_depth_m: number;
  pit_gain_m3: number;
  gas_units_ppm: number;
  sidpp_bar: number;
  sicp_bar: number;
  next_connection_at_m: number;
  connection_timer_sec: number;
  salt_creep_active: boolean;
  lost_circulation_active: boolean;
  pack_off_active: boolean;
  stuck_pipe_active: boolean;
  kick_open_seconds: number;
  guided_hint_en: string | null;
  guided_hint_ar: string | null;
  blowout_reason_en: string | null;
  blowout_reason_ar: string | null;
}

export interface CampaignStepOutput {
  state: CampaignState;
  hydraulics: HydraulicsResult;
  drilling: DrillingResult;
  well_control: WellControlCheck;
  formation: Formation;
}

export interface LotStepResult {
  state: CampaignState;
  volume_pumped_l: number;
  surface_pressure_bar: number;
  lop_bar: number;
  lot_emw_sg: number;
  maasp_bar: number;
  leaked_off: boolean;
}

export interface KillSheetResult {
  current_mw_sg: number;
  kill_mud_weight_sg: number;
  slow_pump_pressure_bar: number;
  icp_bar: number;
  fcp_bar: number;
  surface_to_bit_strokes: number;
  bit_to_surface_strokes: number;
  total_circulation_strokes: number;
}
