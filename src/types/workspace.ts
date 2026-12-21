import type {
  CampaignOperationalState,
  CampaignState,
  KillSheetResult,
} from "./physics";
import type { UnitSystem } from "../utils/units";

export const WDR_FORMAT = "wdr" as const;
export const CURRENT_WDR_SCHEMA_VERSION = 1 as const;
export const DEFAULT_WELL_PROFILE_ID = "hassi-messaoud-vertical" as const;
export const DEFAULT_TARGET_DEPTH_M = 3500 as const;

export type WellControlScenario =
  | "guided_driller"
  | "guided_swab"
  | "guided_lot"
  | "free_wc";

export type CampaignLogKind =
  | "milestone"
  | "hazard"
  | "mitigation"
  | "blowout"
  | "complete";

export interface CampaignLogEntry {
  id: number;
  timeSec: number;
  depthM: number;
  kind: CampaignLogKind;
  title: string;
  detail: string;
}

export type ActiveWorkspaceModule = "well-drilling" | "well-control";

export type WorkspaceModuleKey =
  | ActiveWorkspaceModule
  | "well-completion"
  | "well-testing"
  | "reservoir-sim";

export const VALID_CAMPAIGN_OP_STATES: readonly CampaignOperationalState[] = [
  "drilling",
  "connection",
  "tripping_out",
  "tripping_in",
  "casing_and_cementing",
  "leak_off_test",
  "kick_shut_in",
  "blowout",
];

export const VALID_WC_SCENARIOS: readonly WellControlScenario[] = [
  "guided_driller",
  "guided_swab",
  "guided_lot",
  "free_wc",
];

export const VALID_LOG_KINDS: readonly CampaignLogKind[] = [
  "milestone",
  "hazard",
  "mitigation",
  "blowout",
  "complete",
];

export interface WellDrillingPayload {
  campaignState: CampaignState;
  campaignLog: CampaignLogEntry[];
  hazardCount: number;
  mitigatedCount: number;
  bitSwapCount: number;
  targetMwSg: number;
  totalStrokes: number;
  autoBuildElapsedSec: number;
}

export interface WellControlPayload {
  scenario: WellControlScenario;
  campaignState: CampaignState;
  campaignLog: CampaignLogEntry[];
  killSheet: KillSheetResult | null;
  targetMwSg: number;
  chokeOpeningPct: number;
  totalStrokes: number;
  responsePenalty: number;
  shoeFractured: boolean;
  properShutInDone: boolean;
  wellSecured: boolean;
}

export interface WorkspaceModules {
  "well-drilling": WellDrillingPayload | null;
  "well-control": WellControlPayload | null;
  "well-completion": Record<string, unknown> | null;
  "well-testing": Record<string, unknown> | null;
  "reservoir-sim": Record<string, unknown> | null;
}

export interface WdrProjectFile {
  format: typeof WDR_FORMAT;
  schemaVersion: number;
  projectId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  workspace: {
    activeModule: ActiveWorkspaceModule;
    unitSystem: UnitSystem;
  };
  well: {
    profileId: string;
    targetDepthM: number;
  };
  modules: WorkspaceModules;
}

export interface RecentProjectEntry {
  projectId: string;
  name: string;
  activeModule: ActiveWorkspaceModule;
  targetDepthM: number;
  currentDepthM: number;
  updatedAt: string;
  isSeeded?: boolean;
  fileName?: string;
  filePath?: string;
}

export type WdrValidationErrorCode =
  | "file_too_large"
  | "invalid_json"
  | "invalid_root"
  | "invalid_format"
  | "invalid_schema_version"
  | "unsupported_future_version"
  | "missing_metadata"
  | "missing_workspace"
  | "missing_well"
  | "missing_modules"
  | "invalid_module_payload"
  | "unauthorized_path";

export type WdrParseResult =
  | { ok: true; project: WdrProjectFile }
  | {
      ok: false;
      code: WdrValidationErrorCode;
      foundVersion?: number;
      detail?: string;
    };

export function createEmptyWorkspaceModules(): WorkspaceModules {
  return {
    "well-drilling": null,
    "well-control": null,
    "well-completion": null,
    "well-testing": null,
    "reservoir-sim": null,
  };
}
