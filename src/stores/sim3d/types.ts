import type { CampaignState, CampaignStepOutput, KillSheetResult } from "../../types/physics";
import type { CameraPreset } from "../../three/RigScene";
import type { SuiteModuleId } from "../../modules/registry";
import type { UnitSystem } from "../../utils/units";
import type { PvtFluidModel } from "../../types/pvt";
import type {
  CampaignLogEntry,
  CampaignLogKind,
  RecentProjectEntry,
  WellControlScenario,
  WorkspaceModules,
} from "../../types/workspace";

export type { CampaignLogEntry, CampaignLogKind, WellControlScenario };

export type AppTheme = "dark" | "light";

export type PrimaryModule = "drilling" | "well_control";
export type ViewportMode = "2d" | "3d";
export type MainSubTab = "rig_3d" | "bop_choke" | "equipment" | "lab";
export type AutoBuildSpeed = "slow" | "medium" | "fast";
export type WellControlSpeed = "slow" | "normal";
export type SidePanelTab = "geology" | "telemetry" | "custom" | "playbook";
export type UiFontScale = "normal" | "large" | "xlarge";

export interface WorkspaceNotice {
  kind: "info" | "success" | "error";
  messageKey: string;
  params?: Record<string, string | number>;
}

export interface PressureHistoryPoint {
  t: number;
  spp: number;
  sicp: number;
  target: number;
}

export interface ChecklistItem {
  id: string;
  labelAr: string;
  done: boolean;
  failed?: boolean;
}

export interface Sim3DState {
  initialized: boolean;
  isRunning: boolean;
  autoBuildActive: boolean;
  autoBuildSpeed: AutoBuildSpeed;
  autoBuildElapsedSec: number;
  primaryModule: PrimaryModule;
  activeModuleId: "hub" | SuiteModuleId;
  wcScenario: WellControlScenario;
  speedMultiplier: 1 | 5 | 20 | 50;
  activeSubTab: MainSubTab;
  viewportModeByModule: Record<PrimaryModule, ViewportMode>;
  simFullscreen: boolean;
  theme: AppTheme;
  unitSystem: UnitSystem;
  showSettingsPage: boolean;
  randomGeohazards: boolean;
  realisticLagTime: boolean;
  autoMitigateHazards: boolean;
  showPlaybook: boolean;
  highlightGuidedControls: boolean;
  uiFontScale: UiFontScale;
  sidePanelWidthPx: number | null;
  wcSpeed: WellControlSpeed;
  sidePanelOpen: boolean;
  sidePanelTab: SidePanelTab;
  reportModalOpen: boolean;
  campaignLog: CampaignLogEntry[];
  hazardCount: number;
  mitigatedCount: number;
  bitSwapCount: number;
  targetMwSg: number;
  chokeOpeningPct: number;
  totalStrokes: number;
  cameraPreset: CameraPreset;
  autoRotate: boolean;
  autoCameraFollow: boolean;

  campaignState: CampaignState | null;
  lastOutput: CampaignStepOutput | null;
  killSheet: KillSheetResult | null;
  checkpoint: CampaignState | null;
  pressureHistory: PressureHistoryPoint[];

  // 3D Mechanical Animation States
  slipsSet: boolean;
  roughneckExtended: boolean;
  blockNormalizedY: number;
  standInTransitProgress: number;
  cementProgress: number;
  cementShoeM: number;
  autoPhase: "none" | "casing" | "cementing" | "lot" | "bit_pooh" | "bit_rih";
  autoPhaseTimer: number;
  autoSlowdownActive: boolean;
  narrationAr: string | null;
  connectionStatusText: string | null;

  // Scorecard tracking (Well Control)
  responsePenalty: number;
  shoeFractured: boolean;
  properShutInDone: boolean;
  wellSecured: boolean;
  error: string | null;

  // Workspace persistence (.wdr)
  currentProjectId: string | null;
  currentProjectName: string;
  currentProjectCreatedAt: string | null;
  currentProjectUpdatedAt: string | null;
  currentProjectFileName: string | null;
  currentProjectPath: string | null;
  currentPvtFluid: PvtFluidModel | null;
  currentProjectModules: WorkspaceModules;
  isWorkspaceDirty: boolean;
  recentProjects: RecentProjectEntry[];
  saveAsModalOpen: boolean;
  workspaceNotice: WorkspaceNotice | null;
}
