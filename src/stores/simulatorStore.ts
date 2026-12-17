import { computed, reactive } from "vue";
import { physicsBridge as physicsApi } from "../core/physicsBridge";
import type {
  CasingStage,
  EquipmentSpec,
  Formation,
  SimulationInput,
  SimulationTelemetry,
} from "../types/physics";

export type AppTab = "inspector" | "movie" | "solids" | "lab" | "campaign";

export interface TelemetryDisplayItem {
  key: string;
  labelAr: string;
  labelEn: string;
  value: string;
  unit: string;
  accent?: "normal" | "gold" | "warn" | "danger";
}

export type DrawworksMode = "raise" | "hold" | "drill";

export interface BopControlState {
  annularClosed: boolean;
  upperPipeRamsClosed: boolean;
  blindShearRamsClosed: boolean;
  hcrChokeOpen: boolean;
  accumulatorPsi: number;
}

export interface ScadaControlState {
  drawworksMode: DrawworksMode;
  slipsSet: boolean;
  connectionStep: number; // 0 = idle, 1..6 = Make Connection steps
  pump1On: boolean;
  pump1Spm: number;
  pump2On: boolean;
  pump2Spm: number;
  bop: BopControlState;
  kickActive: boolean;
}

interface SimulatorState {
  activeTab: AppTab;
  initialized: boolean;
  loading: boolean;
  error: string | null;
  formations: Formation[];
  casingProgram: CasingStage[];
  equipmentList: EquipmentSpec[];
  selectedEquipmentId: string | null;
  hoveredEquipmentId: string | null;
  drawerOpen: boolean;
  params: SimulationInput;
  telemetry: SimulationTelemetry | null;
  scada: ScadaControlState;
}

const state = reactive<SimulatorState>({
  activeTab: "inspector",
  initialized: false,
  loading: false,
  error: null,
  formations: [],
  casingProgram: [],
  equipmentList: [],
  selectedEquipmentId: null,
  hoveredEquipmentId: null,
  drawerOpen: false,
  params: {
    tvd_m: 2800,
    mud_weight_sg: 1.98,
    flow_rate_lpm: 2200,
    wob_tons: 14,
    rpm: 110,
    pv_cp: 28,
    yp_lb_100ft2: 18,
    hole_diameter_in: 12.25,
    pipe_od_in: 5.0,
    pipe_id_in: 4.276,
    nozzle_count: 5,
    nozzle_size_32nd: 13,
    bit_type: "pdc",
    simulate_kick_offset_bar: null,
  },
  telemetry: null,
  scada: {
    drawworksMode: "drill",
    slipsSet: false,
    connectionStep: 0,
    pump1On: true,
    pump1Spm: 60,
    pump2On: true,
    pump2Spm: 58,
    bop: {
      annularClosed: false,
      upperPipeRamsClosed: false,
      blindShearRamsClosed: false,
      hcrChokeOpen: false,
      accumulatorPsi: 3000,
    },
    kickActive: false,
  },
});

export function useSimulatorStore() {
  const selectedEquipment = computed<EquipmentSpec | null>(() => {
    if (!state.selectedEquipmentId) return null;
    return (
      state.equipmentList.find((e) => e.id === state.selectedEquipmentId) ??
      null
    );
  });

  const hoveredEquipment = computed<EquipmentSpec | null>(() => {
    if (!state.hoveredEquipmentId) return null;
    return (
      state.equipmentList.find((e) => e.id === state.hoveredEquipmentId) ?? null
    );
  });

  const currentFormation = computed<Formation | null>(() => {
    const d = state.params.tvd_m;
    return (
      state.formations.find((f) => d >= f.top_m && d <= f.bottom_m) ??
      state.formations[state.formations.length - 1] ??
      null
    );
  });

  async function initStore() {
    if (state.initialized) return;
    state.loading = true;
    state.error = null;
    try {
      const [formations, casingProgram, equipmentList, telemetry] =
        await Promise.all([
          physicsApi.getFormations(),
          physicsApi.getCasingProgram(),
          physicsApi.getAllEquipment(),
          physicsApi.simulateDrillingTelemetry(state.params),
        ]);
      state.formations = formations;
      state.casingProgram = casingProgram;
      state.equipmentList = equipmentList;
      state.telemetry = telemetry;
      state.initialized = true;
    } catch (err) {
      state.error =
        err instanceof Error ? err.message : "Failed to connect to Rust backend";
    } finally {
      state.loading = false;
    }
  }

  async function refreshTelemetry() {
    try {
      state.telemetry = await physicsApi.simulateDrillingTelemetry(state.params);
    } catch (err) {
      state.error =
        err instanceof Error ? err.message : "Failed to simulate telemetry";
    }
  }

  function setTab(tab: AppTab) {
    state.activeTab = tab;
  }

  function openEquipmentDrawer(id: string) {
    state.selectedEquipmentId = id;
    state.drawerOpen = true;
  }

  function closeEquipmentDrawer() {
    state.drawerOpen = false;
  }

  function setHoveredEquipment(id: string | null) {
    state.hoveredEquipmentId = id;
  }

  function getTelemetryItemsForKeys(keys: string[]): TelemetryDisplayItem[] {
    const t = state.telemetry;
    if (!t) return [];

    const map: Record<string, TelemetryDisplayItem> = {
      tvd_m: {
        key: "tvd_m",
        labelAr: "العمق الرأسي (TVD)",
        labelEn: "True Vertical Depth",
        value: state.params.tvd_m.toFixed(0),
        unit: "m",
        accent: "gold",
      },
      hookload_tons: {
        key: "hookload_tons",
        labelAr: "حمل الخطاف (Hookload)",
        labelEn: "Hookload",
        value: t.drilling.hookload_tons.toFixed(1),
        unit: "tons",
      },
      wob_tons: {
        key: "wob_tons",
        labelAr: "الوزن على رأس الحفر (WOB)",
        labelEn: "Weight on Bit",
        value: state.params.wob_tons.toFixed(1),
        unit: "tons",
        accent: "gold",
      },
      rpm: {
        key: "rpm",
        labelAr: "سرعة الدوران (RPM)",
        labelEn: "Rotary Speed",
        value: state.params.rpm.toFixed(0),
        unit: "RPM",
      },
      surface_torque_kn_m: {
        key: "surface_torque_kn_m",
        labelAr: "عزم الدوران السطحي",
        labelEn: "Surface Torque",
        value: t.drilling.surface_torque_kn_m.toFixed(1),
        unit: "kN·m",
      },
      rop_m_hr: {
        key: "rop_m_hr",
        labelAr: "سرعة الحفر (ROP)",
        labelEn: "Rate of Penetration",
        value: t.drilling.rop_m_hr.toFixed(1),
        unit: "m/hr",
        accent: "gold",
      },
      buoyancy_factor: {
        key: "buoyancy_factor",
        labelAr: "معامل الطفو (BF)",
        labelEn: "Buoyancy Factor",
        value: t.drilling.buoyancy_factor.toFixed(3),
        unit: "",
      },
      standpipe_pressure_bar: {
        key: "standpipe_pressure_bar",
        labelAr: "ضغط أنبوب الضخ (SPP)",
        labelEn: "Standpipe Pressure",
        value: t.hydraulics.standpipe_pressure_bar.toFixed(1),
        unit: "bar",
        accent: "gold",
      },
      drillstring_pressure_loss_bar: {
        key: "drillstring_pressure_loss_bar",
        labelAr: "فاقد الضغط بالأنابيب",
        labelEn: "Drillstring ΔP",
        value: t.hydraulics.drillstring_pressure_loss_bar.toFixed(1),
        unit: "bar",
      },
      bit_pressure_drop_bar: {
        key: "bit_pressure_drop_bar",
        labelAr: "هبوط الضغط برأس الحفر",
        labelEn: "Bit Pressure Drop",
        value: t.hydraulics.bit_pressure_drop_bar.toFixed(1),
        unit: "bar",
      },
      nozzle_velocity_m_s: {
        key: "nozzle_velocity_m_s",
        labelAr: "سرعة النفث بالفوهات",
        labelEn: "Nozzle Velocity",
        value: t.hydraulics.nozzle_velocity_m_s.toFixed(1),
        unit: "m/s",
      },
      bit_hhp: {
        key: "bit_hhp",
        labelAr: "القدرة الهيدروليكية للرأس",
        labelEn: "Bit HHP",
        value: t.hydraulics.bit_hhp.toFixed(0),
        unit: "HHP",
      },
      total_pump_hhp: {
        key: "total_pump_hhp",
        labelAr: "إجمالي قدرة الضخ",
        labelEn: "Total Pump Power",
        value: t.hydraulics.total_pump_hhp.toFixed(0),
        unit: "HHP",
      },
      flow_rate_lpm: {
        key: "flow_rate_lpm",
        labelAr: "معدل الضخ (Flow Rate)",
        labelEn: "Pump Flow Rate",
        value: state.params.flow_rate_lpm.toFixed(0),
        unit: "L/min",
        accent: "gold",
      },
      mud_weight_sg: {
        key: "mud_weight_sg",
        labelAr: "كثافة الطين (MW)",
        labelEn: "Mud Weight",
        value: state.params.mud_weight_sg.toFixed(2),
        unit: "g/cm³",
      },
      pv_cp: {
        key: "pv_cp",
        labelAr: "اللزوجة البلاستيكية (PV)",
        labelEn: "Plastic Viscosity",
        value: t.rheology.pv_cp.toFixed(0),
        unit: "cP",
      },
      yp_lb_100ft2: {
        key: "yp_lb_100ft2",
        labelAr: "نقطة الخضوع (YP)",
        labelEn: "Yield Point",
        value: t.rheology.yp_lb_100ft2.toFixed(0),
        unit: "lb/100ft²",
      },
      cuttings_transport_ratio: {
        key: "cuttings_transport_ratio",
        labelAr: "كفاءة رفع الفتات",
        labelEn: "Transport Ratio",
        value: (t.hydraulics.cuttings_transport_ratio * 100).toFixed(0),
        unit: "%",
      },
      overbalance_bar: {
        key: "overbalance_bar",
        labelAr: "فائض الضغط (Overbalance)",
        labelEn: "Overbalance Margin",
        value: t.well_control.overbalance_bar.toFixed(1),
        unit: "bar",
        accent:
          t.well_control.overbalance_bar < 0
            ? "danger"
            : t.well_control.overbalance_bar < 10
              ? "warn"
              : "normal",
      },
      pore_pressure_bar: {
        key: "pore_pressure_bar",
        labelAr: "ضغط المسام (Pp)",
        labelEn: "Pore Pressure",
        value: t.well_control.pore_pressure_bar.toFixed(1),
        unit: "bar",
      },
      kill_mud_weight_sg: {
        key: "kill_mud_weight_sg",
        labelAr: "كثافة طين القتل (KMW)",
        labelEn: "Kill Mud Weight",
        value: t.well_control.kill_mud_weight_sg.toFixed(2),
        unit: "g/cm³",
      },
      influx_rate_lpm: {
        key: "influx_rate_lpm",
        labelAr: "معدل التدفق الغازي",
        labelEn: "Influx Rate",
        value: t.well_control.influx_rate_lpm.toFixed(1),
        unit: "L/min",
        accent: t.well_control.influx_rate_lpm > 0 ? "danger" : "normal",
      },
      pit_gain_m3_per_min: {
        key: "pit_gain_m3_per_min",
        labelAr: "زيادة حجم الخزانات",
        labelEn: "Pit Gain Rate",
        value: t.well_control.pit_gain_m3_per_min.toFixed(3),
        unit: "m³/min",
        accent: t.well_control.pit_gain_m3_per_min > 0 ? "danger" : "normal",
      },
    };

    return keys.map((k) => map[k]).filter(Boolean);
  }

  const totalSpm = computed(
    () =>
      (state.scada.pump1On ? state.scada.pump1Spm : 0) +
      (state.scada.pump2On ? state.scada.pump2Spm : 0)
  );

  const isAnyBopClosed = computed(
    () =>
      state.scada.bop.annularClosed ||
      state.scada.bop.upperPipeRamsClosed ||
      state.scada.bop.blindShearRamsClosed
  );

  function syncPumpsToFlowRate() {
    // 18.8 L/stroke for National 12-P-160 Triplex Mud Pump (min 100 L/min for Rust clamp)
    const lpm = Math.max(100, Math.round(totalSpm.value * 18.8));
    state.params.flow_rate_lpm = lpm;
    refreshTelemetry();
  }

  function setDrawworksMode(mode: DrawworksMode) {
    state.scada.drawworksMode = mode;
    if (mode === "raise" || mode === "hold") {
      state.params.wob_tons = 0;
    } else if (state.params.wob_tons < 2) {
      state.params.wob_tons = 14;
    }
    refreshTelemetry();
  }

  function setWob(wob: number) {
    state.params.wob_tons = Math.max(0, Math.min(35, wob));
    if (state.params.wob_tons > 0 && state.scada.drawworksMode !== "drill") {
      state.scada.drawworksMode = "drill";
    }
    refreshTelemetry();
  }

  function setRpm(rpm: number) {
    state.params.rpm = Math.max(0, Math.min(200, rpm));
    refreshTelemetry();
  }

  function toggleBopValve(
    valve: "annularClosed" | "upperPipeRamsClosed" | "blindShearRamsClosed" | "hcrChokeOpen"
  ) {
    state.scada.bop[valve] = !state.scada.bop[valve];
    // Momentary accumulator pressure drop when closing a ram/annular, then recharges
    state.scada.bop.accumulatorPsi = isAnyBopClosed.value ? 2650 : 2880;
    if (state.scada.bop.blindShearRamsClosed) {
      state.params.rpm = 0;
      state.params.wob_tons = 0;
      refreshTelemetry();
    }
  }

  function toggleGasKick() {
    state.scada.kickActive = !state.scada.kickActive;
    state.params.simulate_kick_offset_bar = state.scada.kickActive ? 45.0 : null;
    refreshTelemetry();
  }

  return {
    state,
    selectedEquipment,
    hoveredEquipment,
    currentFormation,
    totalSpm,
    isAnyBopClosed,
    initStore,
    refreshTelemetry,
    setTab,
    openEquipmentDrawer,
    closeEquipmentDrawer,
    setHoveredEquipment,
    getTelemetryItemsForKeys,
    syncPumpsToFlowRate,
    setDrawworksMode,
    setWob,
    setRpm,
    toggleBopValve,
    toggleGasKick,
  };
}
