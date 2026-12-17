import { computed, reactive } from "vue";
import { physicsBridge as physicsApi } from "../core/physicsBridge";
import type {
  CampaignEvent,
  CampaignState,
  CampaignStepOutput,
} from "../types/physics";

export interface CampaignLogEntry {
  rigTimeHrs: number;
  tvdM: number;
  opState: string;
  ropMhr: number;
  sppBar: number;
  ecdSg: number;
  bitHealthPct: number;
  pipeFatiguePct: number;
  pitGainM3: number;
  gasPpm: number;
}

export interface LotPoint {
  volumeL: number;
  pressureBar: number;
  lopBar: number;
  leakedOff: boolean;
}

interface CampaignStoreState {
  initialized: boolean;
  isRunning: boolean;
  speedMultiplier: 1 | 5 | 20 | 50;
  campaignState: CampaignState | null;
  lastOutput: CampaignStepOutput | null;
  checkpoint: CampaignState | null;
  drillingLog: CampaignLogEntry[];
  lotModalOpen: boolean;
  lotPoints: LotPoint[];
  lagTimeEnabled: boolean;
  targetMwSg: number;
  error: string | null;
}

const cState = reactive<CampaignStoreState>({
  initialized: false,
  isRunning: false,
  speedMultiplier: 5,
  campaignState: null,
  lastOutput: null,
  checkpoint: null,
  drillingLog: [],
  lotModalOpen: false,
  lotPoints: [],
  lagTimeEnabled: false,
  targetMwSg: 1.08,
  error: null,
});

let tickInterval: number | null = null;
let ticking = false;

export function useCampaignStore() {
  const isBlowout = computed(
    () => cState.campaignState?.op_state === "blowout"
  );

  async function initCampaign() {
    if (cState.initialized && cState.campaignState) return;
    try {
      const initial = await physicsApi.initCampaignState();
      cState.campaignState = initial;
      cState.checkpoint = structuredClone(initial);
      const out = await physicsApi.stepCampaignTick(initial, 0.1);
      cState.campaignState = out.state;
      cState.lastOutput = out;
      cState.targetMwSg = out.state.mud_weight_sg;
      cState.initialized = true;
    } catch (err) {
      cState.error =
        err instanceof Error ? err.message : "Failed to initialize campaign";
    }
  }

  async function stepOnce(dtSec?: number) {
    if (!cState.campaignState || ticking) return;
    ticking = true;
    try {
      // Optional Lag Time: gradually ramp actual mud_weight_sg toward targetMwSg
      if (cState.lagTimeEnabled) {
        const diff = cState.targetMwSg - cState.campaignState.mud_weight_sg;
        if (Math.abs(diff) > 0.005) {
          cState.campaignState.mud_weight_sg += Math.sign(diff) * Math.min(Math.abs(diff), 0.03);
        }
      }
      const stepDt = dtSec ?? 0.5 * cState.speedMultiplier;
      const out = await physicsApi.stepCampaignTick(
        cState.campaignState,
        stepDt
      );
      cState.campaignState = out.state;
      cState.lastOutput = out;

      // Record log every tick (keep last 400 entries)
      cState.drillingLog.push({
        rigTimeHrs: Number(out.state.rig_time_hrs.toFixed(3)),
        tvdM: Number(out.state.tvd_m.toFixed(1)),
        opState: out.state.op_state,
        ropMhr: Number(out.drilling.rop_m_hr.toFixed(2)),
        sppBar: Number(out.hydraulics.standpipe_pressure_bar.toFixed(1)),
        ecdSg: Number(out.hydraulics.ecd_sg.toFixed(3)),
        bitHealthPct: Number(out.state.bit_health_pct.toFixed(1)),
        pipeFatiguePct: Number(out.state.pipe_fatigue_pct.toFixed(1)),
        pitGainM3: Number(out.state.pit_gain_m3.toFixed(2)),
        gasPpm: Number(out.state.gas_units_ppm.toFixed(0)),
      });
      if (cState.drillingLog.length > 400) {
        cState.drillingLog.shift();
      }

      if (out.state.op_state === "blowout") {
        stopCampaign();
      }
    } catch (err) {
      cState.error = err instanceof Error ? err.message : "Campaign tick error";
      stopCampaign();
    } finally {
      ticking = false;
    }
  }

  function startCampaign() {
    if (cState.isRunning) return;
    cState.isRunning = true;
    if (tickInterval !== null) window.clearInterval(tickInterval);
    tickInterval = window.setInterval(() => {
      stepOnce();
    }, 350);
  }

  function stopCampaign() {
    cState.isRunning = false;
    if (tickInterval !== null) {
      window.clearInterval(tickInterval);
      tickInterval = null;
    }
  }

  function togglePlayPause() {
    if (cState.isRunning) {
      stopCampaign();
    } else {
      startCampaign();
    }
  }

  function saveCheckpoint() {
    if (!cState.campaignState) return;
    cState.checkpoint = JSON.parse(JSON.stringify(cState.campaignState));
  }

  async function restoreCheckpoint() {
    if (!cState.checkpoint) return;
    stopCampaign();
    const restored: CampaignState = JSON.parse(
      JSON.stringify(cState.checkpoint)
    );
    const out = await physicsApi.stepCampaignTick(restored, 0.1);
    cState.campaignState = out.state;
    cState.lastOutput = out;
  }

  async function sendEvent(event: CampaignEvent) {
    if (!cState.campaignState) return;
    const updated = await physicsApi.triggerCampaignEvent(
      cState.campaignState,
      event
    );
    const out = await physicsApi.stepCampaignTick(updated, 0.1);
    cState.campaignState = out.state;
    cState.lastOutput = out;
    if (event === "start_lot") {
      cState.lotPoints = [{ volumeL: 0, pressureBar: 0, lopBar: 40, leakedOff: false }];
      cState.lotModalOpen = true;
    }
  }

  async function pumpLotStep(volumeStepL = 40) {
    if (!cState.campaignState) return;
    const res = await physicsApi.runLotStep(cState.campaignState, volumeStepL);
    cState.campaignState = res.state;
    cState.lotPoints.push({
      volumeL: res.state.lot_volume_pumped_l,
      pressureBar: res.surface_pressure_bar,
      lopBar: res.lop_bar,
      leakedOff: res.leaked_off,
    });
    const out = await physicsApi.stepCampaignTick(res.state, 0.1);
    cState.campaignState = out.state;
    cState.lastOutput = out;
  }

  async function replaceAssets(replaceBit: boolean, replacePipe: boolean) {
    if (!cState.campaignState) return;
    const updated = await physicsApi.replaceBitOrPipe(
      cState.campaignState,
      replaceBit,
      replacePipe
    );
    const out = await physicsApi.stepCampaignTick(updated, 0.1);
    cState.campaignState = out.state;
    cState.lastOutput = out;
  }

  function exportLog(format: "csv" | "json") {
    const rows = cState.drillingLog;
    let content = "";
    let mime = "text/plain";
    let ext = format;

    if (format === "json") {
      content = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          currentState: cState.campaignState,
          log: rows,
        },
        null,
        2
      );
      mime = "application/json";
    } else {
      const header =
        "rig_time_hrs,tvd_m,op_state,rop_m_hr,spp_bar,ecd_sg,bit_health_pct,pipe_fatigue_pct,pit_gain_m3,gas_ppm";
      const lines = rows.map(
        (r) =>
          `${r.rigTimeHrs},${r.tvdM},${r.opState},${r.ropMhr},${r.sppBar},${r.ecdSg},${r.bitHealthPct},${r.pipeFatiguePct},${r.pitGainM3},${r.gasPpm}`
      );
      content = [header, ...lines].join("\n");
      mime = "text/csv";
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hassi_messaoud_drilling_log.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function resetToSafe() {
    if (!cState.campaignState) return;
    const safeState = await physicsApi.resetCampaignToSafe(cState.campaignState);
    cState.targetMwSg = safeState.mud_weight_sg;
    const out = await physicsApi.stepCampaignTick(safeState, 0.1);
    cState.campaignState = out.state;
    cState.lastOutput = out;
  }

  return {
    cState,
    isBlowout,
    initCampaign,
    stepOnce,
    startCampaign,
    stopCampaign,
    togglePlayPause,
    saveCheckpoint,
    restoreCheckpoint,
    sendEvent,
    pumpLotStep,
    replaceAssets,
    resetToSafe,
    exportLog,
  };
}
