export type PvtCorrelation = "standing" | "vasquez_beggs";

export interface PvtFluidModel {
  id: string;
  name: string;
  api_gravity: number;
  gas_sg: number;
  initial_gor_sm3_sm3: number;
  reservoir_temp_c: number;
  water_salinity_ppm: number;
  water_cut_pct: number;
  correlation: PvtCorrelation;
}

export interface PvtPoint {
  pressure_bar: number;
  temp_c: number;
  bubble_point_bar: number;
  rs_sm3_sm3: number;
  bo_m3_m3: number;
  mu_o_cp: number;
  z_factor: number;
  bg_m3_sm3: number;
  rho_o_kg_m3: number;
  rho_w_kg_m3: number;
  rho_mix_kg_m3: number;
  is_saturated: boolean;
}

export interface PvtTable {
  bubble_point_bar: number;
  points: PvtPoint[];
}
