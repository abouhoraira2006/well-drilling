import { s3d } from "./state";
import type { CampaignLogKind } from "../../types/workspace";

export const campaignRuntime = {
  logSeq: 0,
  lastFormationId: "",
  prevKick: false,
  prevSalt: false,
  prevLost: false,
  prevPack: false,
  prevBlowout: false,
  prevCompleted: false,
  autoMitigateTimerSec: 0,
  sampleCounter: 0,
};

export function pushCampaignLog(kind: CampaignLogKind, title: string, detail: string) {
  const depthM = Math.round(s3d.campaignState?.tvd_m ?? 50);
  const last = s3d.campaignLog[s3d.campaignLog.length - 1];
  if (last && last.kind === kind && last.title === title && Math.abs(last.depthM - depthM) < 5) {
    return;
  }
  s3d.campaignLog.push({
    id: ++campaignRuntime.logSeq,
    timeSec: Math.round(s3d.autoBuildElapsedSec),
    depthM,
    kind,
    title,
    detail,
  });
}

export function resetCampaignTracking() {
  s3d.campaignLog = [];
  s3d.hazardCount = 0;
  s3d.mitigatedCount = 0;
  s3d.bitSwapCount = 0;
  s3d.reportModalOpen = false;
  campaignRuntime.lastFormationId = "";
  campaignRuntime.prevKick = false;
  campaignRuntime.prevSalt = false;
  campaignRuntime.prevLost = false;
  campaignRuntime.prevPack = false;
  campaignRuntime.prevBlowout = false;
  campaignRuntime.prevCompleted = false;
  campaignRuntime.autoMitigateTimerSec = 0;
}
