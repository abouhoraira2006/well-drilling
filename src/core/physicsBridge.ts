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
import type {
  CompletionEvent,
  CompletionScenarioId,
  CompletionState,
  CompletionStepOutput,
  CompletionWellProfile,
} from "../types/completion";
import type { PvtFluidModel, PvtPoint, PvtTable } from "../types/pvt";

export interface PickedWdrFile {
  path: string;
  content: string;
}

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
  initCompletionState(
    scenario: CompletionScenarioId,
    optionalDrilledProfile?: CompletionWellProfile | null
  ): Promise<CompletionState> {
    return invoke("init_completion_state", {
      scenario,
      optionalDrilledProfile: optionalDrilledProfile ?? null,
    });
  },
  validateCompletionString(state: CompletionState): Promise<string[]> {
    return invoke("validate_completion_string", { state });
  },
  triggerCompletionEvent(
    state: CompletionState,
    event: CompletionEvent
  ): Promise<CompletionState> {
    return invoke("trigger_completion_event", { state, event });
  },
  stepCompletionTick(
    state: CompletionState,
    dtSec: number
  ): Promise<CompletionStepOutput> {
    return invoke("step_completion_tick", { state, dtSec });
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
  checkWdrExists(projectId: string, filePath?: string | null): Promise<boolean> {
    return invoke("check_wdr_exists", { projectId, filePath: filePath ?? null });
  },
  pickAndSaveWdrAs(
    defaultFileName: string | undefined,
    content: string
  ): Promise<string | null> {
    return invoke("pick_and_save_wdr_as", {
      defaultFileName: defaultFileName ?? null,
      content,
    });
  },
  pickAndOpenWdr(): Promise<PickedWdrFile | null> {
    return invoke("pick_and_open_wdr");
  },
  takeStartupWdrPath(): Promise<string | null> {
    return invoke("take_startup_wdr_path");
  },
  evaluatePvtPoint(
    model: PvtFluidModel,
    pressureBar: number,
    tempC: number
  ): Promise<PvtPoint> {
    return invoke("evaluate_pvt_point", { model, pressureBar, tempC });
  },
  generatePvtTable(
    model: PvtFluidModel,
    minPressureBar: number,
    maxPressureBar: number,
    steps: number
  ): Promise<PvtTable> {
    return invoke("generate_pvt_table", {
      model,
      minPressureBar,
      maxPressureBar,
      steps,
    });
  },
  getPvtPresets(): Promise<PvtFluidModel[]> {
    return invoke("get_pvt_presets");
  },
};
