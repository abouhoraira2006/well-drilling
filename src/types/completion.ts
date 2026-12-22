export type CompletionScenarioId =
  | "natural_flow"
  | "gas_lift"
  | "sand_control"
  | "free_workbench";

export type CompletionPhase =
  | "designing"
  | "running_in_hole"
  | "packer_set"
  | "pressure_tested"
  | "perforated"
  | "producing"
  | "shut_in"
  | "failed";

export type CompletionSlotType =
  | "lower_completion"
  | "packer"
  | "downhole_accessory"
  | "safety_valve"
  | "tubing"
  | "wellhead_tree";

export type CompletionEvent =
  | "run_in_hole"
  | "set_packer"
  | "pressure_test"
  | "perforate"
  | "open_well"
  | "shut_in";

export interface CompletionStringItem {
  id?: string;
  slot: CompletionSlotType;
  model_key: string;
  variant: string | null;
  depth_m: number;
  od_mm: number;
}

export interface CompletionWellProfile {
  target_depth_m: number;
  reservoir_pressure_bar: number;
  productivity_index_m3_d_bar: number;
  casing_id_mm: number;
  formation_sand_risk: boolean;
  requires_gas_lift: boolean;
  open_hole: boolean;
}

export interface CompletionState {
  scenario: CompletionScenarioId;
  phase: CompletionPhase;
  well_profile: CompletionWellProfile;
  string_items: CompletionStringItem[];
  selected_tubing_size?: string | null;
  choke_opening_pct: number;
  gas_lift_rate_setpoint_m3_d: number;
  scssv_open: boolean;
  tree_wing_open: boolean;
  packer_set: boolean;
  pressure_test_passed: boolean;
  perforated: boolean;
  isolation_verified: boolean;
  packer_integrity_ok: boolean;
  elapsed_time_sec: number;
  cumulative_oil_m3: number;
  failure_reason: string | null;
}

export interface CompletionStepOutput {
  state: CompletionState;
  oil_rate_m3_d: number;
  whp_bar: number;
  bhp_bar: number;
  drawdown_bar: number;
  annulus_pressure_bar: number;
  gas_lift_rate_m3_d: number;
  sand_production_active: boolean;
  isolation_verified: boolean;
  validation_errors: string[];
}
