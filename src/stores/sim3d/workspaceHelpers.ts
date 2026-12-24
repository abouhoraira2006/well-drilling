import { s3d } from "./state";
import type { WorkspaceNotice } from "./types";
import { getCompletionWorkspacePayload } from "../completionStore";
import { cloneValue, computeWorkspaceFingerprint } from "../../core/workspaceStorage";
import {
  DEFAULT_TARGET_DEPTH_M,
  DEFAULT_WELL_PROFILE_ID,
  type ActiveWorkspaceModule,
  type WdrParseResult,
} from "../../types/workspace";

let savedFingerprint: string | null = null;
let noticeTimer: ReturnType<typeof setTimeout> | null = null;

export function activeWorkspaceModuleKey(): ActiveWorkspaceModule {
  if (s3d.activeModuleId === "well-completion") return "well-completion";
  return s3d.primaryModule === "well_control" ? "well-control" : "well-drilling";
}

export function defaultProjectName(mod: ActiveWorkspaceModule): string {
  if (mod === "well-control") return "Hassi Messaoud — IWCF Control";
  if (mod === "well-completion") return "Hassi Messaoud — Well Completion";
  return "Hassi Messaoud — Well #1";
}

export function currentFingerprint(): string {
  syncActiveModulePayloadIntoEnvelope();
  return computeWorkspaceFingerprint({
    name: s3d.currentProjectName,
    workspace: {
      activeModule: activeWorkspaceModuleKey(),
      unitSystem: s3d.unitSystem,
    },
    well: {
      profileId: DEFAULT_WELL_PROFILE_ID,
      targetDepthM: DEFAULT_TARGET_DEPTH_M,
    },
    pvtFluid: s3d.currentPvtFluid,
    modules: s3d.currentProjectModules,
  });
}

export function markWorkspaceClean() {
  savedFingerprint = currentFingerprint();
  s3d.isWorkspaceDirty = false;
}

export function refreshDirtyFlag() {
  if (savedFingerprint === null) {
    s3d.isWorkspaceDirty = false;
    return;
  }
  s3d.isWorkspaceDirty = currentFingerprint() !== savedFingerprint;
}

export function showWorkspaceNotice(
  kind: WorkspaceNotice["kind"],
  messageKey: string,
  params?: Record<string, string | number>
) {
  s3d.workspaceNotice = { kind, messageKey, params };
  if (noticeTimer) clearTimeout(noticeTimer);
  const timeoutMs = kind === "error" ? 7000 : 3500;
  noticeTimer = setTimeout(() => {
    s3d.workspaceNotice = null;
    noticeTimer = null;
  }, timeoutMs);
}

export function mapWdrErrorNotice(res: Extract<WdrParseResult, { ok: false }>): WorkspaceNotice {
  if (res.code === "file_too_large") {
    return { kind: "error", messageKey: "workspace.errors.fileTooLarge" };
  }
  if (res.code === "unsupported_future_version") {
    return {
      kind: "error",
      messageKey: "workspace.errors.futureVersion",
      params: { version: res.foundVersion ?? "?" },
    };
  }
  if (res.code === "invalid_json") {
    return { kind: "error", messageKey: "workspace.errors.invalidJson" };
  }
  if (res.code === "invalid_format") {
    return { kind: "error", messageKey: "workspace.errors.invalidFormat" };
  }
  if (res.code === "invalid_schema_version") {
    return { kind: "error", messageKey: "workspace.errors.invalidVersion" };
  }
  if (res.code === "unauthorized_path") {
    return { kind: "info", messageKey: "workspace.errors.reauthorizeRequired" };
  }
  return {
    kind: "error",
    messageKey: "workspace.errors.malformed",
    params: { detail: res.detail ?? res.code },
  };
}

export function syncActiveModulePayloadIntoEnvelope() {
  if (s3d.activeModuleId === "well-completion") {
    const payload = getCompletionWorkspacePayload();
    if (payload) {
      s3d.currentProjectModules["well-completion"] = cloneValue(payload);
    }
    return;
  }
  if (!s3d.campaignState) return;
  if (s3d.primaryModule === "drilling") {
    s3d.currentProjectModules["well-drilling"] = {
      campaignState: cloneValue(s3d.campaignState),
      campaignLog: cloneValue(s3d.campaignLog),
      hazardCount: s3d.hazardCount,
      mitigatedCount: s3d.mitigatedCount,
      bitSwapCount: s3d.bitSwapCount,
      targetMwSg: s3d.targetMwSg,
      totalStrokes: s3d.totalStrokes,
      autoBuildElapsedSec: s3d.autoBuildElapsedSec,
    };
  } else {
    s3d.currentProjectModules["well-control"] = {
      scenario: s3d.wcScenario,
      campaignState: cloneValue(s3d.campaignState),
      campaignLog: cloneValue(s3d.campaignLog),
      killSheet: s3d.killSheet ? cloneValue(s3d.killSheet) : null,
      targetMwSg: s3d.targetMwSg,
      chokeOpeningPct: s3d.chokeOpeningPct,
      totalStrokes: s3d.totalStrokes,
      responsePenalty: s3d.responsePenalty,
      shoeFractured: s3d.shoeFractured,
      properShutInDone: s3d.properShutInDone,
      wellSecured: s3d.wellSecured,
    };
  }
}
export function clearWorkspaceNotice() {
  s3d.workspaceNotice = null;
  if (noticeTimer) {
    clearTimeout(noticeTimer);
    noticeTimer = null;
  }
}

