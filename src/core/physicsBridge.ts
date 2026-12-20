import { invoke } from "@tauri-apps/api/core";
import type {
  CampaignEvent,
  CampaignState,
  CampaignStepOutput,
  CasingStage,
  EquipmentCategory,
  EquipmentSpec,
  Formation,
  KillSheetResult,
  LotStepResult,
  PressureWindowPoint,
  SimulationInput,
  SimulationTelemetry,
  WellControlCheck,
} from "../types/physics";

/**
 * Centralized IPC bridge for all Rust physics & equipment commands.
 * Future Web/WASM builds or additional petroleum modules route through here.
 */
export const physicsBridge = {
  getFormations(): Promise<Formation[]> {
    return invoke("get_formations");
  },
  getCasingProgram(): Promise<CasingStage[]> {
    return invoke("get_casing_program");
  },
  getFormationAtDepth(tvdM: number): Promise<Formation> {
    return invoke("get_formation_at_depth", { tvdM });
  },
  checkWellControl(
    tvdM: number,
    mudWeightSg: number,
    ecdSg: number,
    simulateKickOffsetBar?: number
  ): Promise<WellControlCheck> {
    return invoke("check_well_control", {
      tvdM,
      mudWeightSg,
      ecdSg,
      simulateKickOffsetBar: simulateKickOffsetBar ?? null,
    });
  },
  getPressureWindowProfile(
    mudWeightSg: number,
    ecdSg: number,
    stepM = 100
  ): Promise<PressureWindowPoint[]> {
    return invoke("get_pressure_window_profile", {
      mudWeightSg,
      ecdSg,
      stepM,
    });
  },
  simulateDrillingTelemetry(
    input: SimulationInput
  ): Promise<SimulationTelemetry> {
    return invoke("simulate_drilling_telemetry", { input });
  },
  getAllEquipment(): Promise<EquipmentSpec[]> {
    return invoke("get_all_equipment");
  },
  getEquipmentById(id: string): Promise<EquipmentSpec | null> {
    return invoke("get_equipment_by_id", { id });
  },
  getEquipmentByCategory(
    category: EquipmentCategory
  ): Promise<EquipmentSpec[]> {
    return invoke("get_equipment_by_category", { category });
  },
  initCampaignState(): Promise<CampaignState> {
    return invoke("init_campaign_state");
  },
  stepCampaignTick(
    state: CampaignState,
    dtSec: number
  ): Promise<CampaignStepOutput> {
    return invoke("step_campaign_tick", { state, dtSec });
  },
  runLotStep(
    state: CampaignState,
    volumeStepL: number
  ): Promise<LotStepResult> {
    return invoke("run_lot_step", { state, volumeStepL });
  },
  triggerCampaignEvent(
    state: CampaignState,
    event: CampaignEvent
  ): Promise<CampaignState> {
    return invoke("trigger_campaign_event", { state, event });
  },
  replaceBitOrPipe(
    state: CampaignState,
    replaceBit: boolean,
    replacePipe: boolean
  ): Promise<CampaignState> {
    return invoke("replace_bit_or_pipe", {
      state,
      replaceBit,
      replacePipe,
    });
  },
  resetCampaignToSafe(state: CampaignState): Promise<CampaignState> {
    return invoke("reset_campaign_to_safe", { state });
  },
  calculateKillSheet(params: {
    tvdM: number;
    currentMwSg: number;
    sidppBar: number;
    slowPumpPressureBar: number;
    holeDiameterIn: number;
    pipeOdIn: number;
    pipeIdIn: number;
  }): Promise<KillSheetResult> {
    return invoke("calculate_kill_sheet", params);
  },
  saveWdrProject(projectId: string, content: string): Promise<string> {
    return invoke("save_wdr_project", { projectId, content });
  },
  loadWdrProject(projectId: string): Promise<string> {
    return invoke("load_wdr_project", { projectId });
  },
  deleteWdrProject(projectId: string): Promise<void> {
    return invoke("delete_wdr_project", { projectId });
  },
  saveWdrToPath(path: string, content: string): Promise<string> {
    return invoke("save_wdr_to_path", { path, content });
  },
  loadWdrFromPath(path: string): Promise<string> {
    return invoke("load_wdr_from_path", { path });
  },
  deleteWdrAtPath(path: string): Promise<void> {
    return invoke("delete_wdr_at_path", { path });
  },
  checkWdrExists(projectId: string, filePath?: string | null): Promise<boolean> {
    return invoke("check_wdr_exists", { projectId, filePath: filePath ?? null });
  },
  async pickSaveWdrPath(defaultPath?: string): Promise<string | null> {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const chosen = await save({
      defaultPath,
      filters: [{ name: "Well Drilling Project (.wdr)", extensions: ["wdr"] }],
    });
    return typeof chosen === "string" && chosen.trim().length > 0 ? chosen : null;
  },
  async pickOpenWdrPath(): Promise<string | null> {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const chosen = await open({
      multiple: false,
      directory: false,
      filters: [{ name: "Well Drilling Project (.wdr)", extensions: ["wdr", "json"] }],
    });
    return typeof chosen === "string" && chosen.trim().length > 0 ? chosen : null;
  },
};
