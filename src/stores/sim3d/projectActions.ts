import { physicsBridge as physicsApi } from "../../core/physicsBridge";
import type { SuiteModuleId } from "../../modules/registry";
import { s3d } from "./state";
import type { PrimaryModule } from "./types";
import {
  CURRENT_WDR_SCHEMA_VERSION,
  DEFAULT_TARGET_DEPTH_M,
  DEFAULT_WELL_PROFILE_ID,
  WDR_FORMAT,
  createEmptyWorkspaceModules,
  type ActiveWorkspaceModule,
  type RecentProjectEntry,
  type WdrProjectFile,
  type WellControlPayload,
  type WellDrillingPayload,
} from "../../types/workspace";
import {
  SEEDED_PROJECT_ID,
  cloneValue,
  createSeededExampleProject,
  deleteWdrProjectStorage,
  exportWdrToDownload,
  generateProjectId,
  isTauriRuntime,
  listRecentProjects,
  loadWdrFromPath,
  loadWdrProjectById,
  parseAndValidateWdr,
  projectToRecentEntry,
  readWdrFromFile,
  removeRecentProject,
  sanitizeFileName,
  saveWdrProject,
  serializeWdrProject,
  upsertRecentProject,
} from "../../core/workspaceStorage";
import {
  applyCompletionWorkspacePayload,
  resetCompletionWorkspace,
} from "../completionStore";
import { campaignRuntime, resetCampaignTracking } from "./campaignRuntime";
import {
  activeWorkspaceModuleKey,
  defaultProjectName,
  mapWdrErrorNotice,
  markWorkspaceClean,
  refreshDirtyFlag,
  showWorkspaceNotice,
  syncActiveModulePayloadIntoEnvelope,
} from "./workspaceHelpers";

export function createProjectActions(
  switchPrimaryModule: (mod: PrimaryModule) => Promise<void>
) {
    async function openSuiteModule(id: SuiteModuleId) {
      s3d.showSettingsPage = false;
      s3d.activeModuleId = id;
      if (id === "well-drilling") {
        await createNewProject("well-drilling");
      } else if (id === "well-control") {
        await createNewProject("well-control");
      } else if (id === "well-completion") {
        s3d.simFullscreen = false;
        s3d.isRunning = false;
        s3d.autoBuildActive = false;
        s3d.primaryModule = "drilling";
        // Keep existing project envelope so completion saves can merge with other modules.
        if (!s3d.currentProjectId && !s3d.currentProjectCreatedAt) {
          s3d.currentProjectName = defaultProjectName("well-completion" as ActiveWorkspaceModule) || "Well Completion";
        }
      } else {
        s3d.simFullscreen = false;
        s3d.isRunning = false;
        s3d.autoBuildActive = false;
      }
    }

    function refreshRecentProjects() {
      s3d.recentProjects = listRecentProjects();
    }


    function renameCurrentProject(newName: string) {
      const trimmed = newName.trim();
      if (!trimmed) return;
      s3d.currentProjectName = trimmed;
      refreshDirtyFlag();
    }

    function buildCurrentWdrSnapshot(options?: {
      name?: string;
      newProjectId?: boolean;
    }): WdrProjectFile {
      syncActiveModulePayloadIntoEnvelope();
      const now = new Date().toISOString();
      const isNew = options?.newProjectId || !s3d.currentProjectId;
      const projectId = isNew ? generateProjectId() : (s3d.currentProjectId as string);
      const name = (options?.name ?? s3d.currentProjectName).trim() || defaultProjectName(activeWorkspaceModuleKey());

      return {
        format: WDR_FORMAT,
        schemaVersion: CURRENT_WDR_SCHEMA_VERSION,
        projectId,
        name,
        createdAt: isNew || !s3d.currentProjectCreatedAt ? now : s3d.currentProjectCreatedAt,
        updatedAt: now,
        workspace: {
          activeModule: activeWorkspaceModuleKey(),
          unitSystem: s3d.unitSystem,
        },
        well: {
          profileId: DEFAULT_WELL_PROFILE_ID,
          targetDepthM: DEFAULT_TARGET_DEPTH_M,
        },
        ...(s3d.currentPvtFluid ? { pvtFluid: cloneValue(s3d.currentPvtFluid) } : {}),
        modules: cloneValue(s3d.currentProjectModules),
      };
    }

    async function createNewProject(
      mod: ActiveWorkspaceModule,
      name?: string
    ): Promise<void> {
      s3d.showSettingsPage = false;
      s3d.activeModuleId = mod;
      s3d.currentProjectId = null;
      s3d.currentProjectName = name?.trim() || defaultProjectName(mod);
      s3d.currentProjectCreatedAt = null;
      s3d.currentProjectUpdatedAt = null;
      s3d.currentProjectFileName = null;
      s3d.currentProjectPath = null;
      s3d.currentPvtFluid = null;
      s3d.currentProjectModules = createEmptyWorkspaceModules();
      if (mod === "well-completion") {
        resetCompletionWorkspace();
      } else {
        await switchPrimaryModule(mod === "well-control" ? "well_control" : "drilling");
      }
      markWorkspaceClean();
    }

    async function saveCurrentProject(customName?: string): Promise<boolean> {
      if (!s3d.campaignState && s3d.activeModuleId !== "well-completion") return false;
      try {
        const snapshot = buildCurrentWdrSnapshot({ name: customName });
        const res = await saveWdrProject(snapshot, {
          fileName: s3d.currentProjectFileName ?? undefined,
          targetPath: s3d.currentProjectPath,
        });
        s3d.currentProjectId = snapshot.projectId;
        s3d.currentProjectName = snapshot.name;
        s3d.currentProjectCreatedAt = snapshot.createdAt;
        s3d.currentProjectUpdatedAt = snapshot.updatedAt;
        if (res.savedPath && s3d.currentProjectPath) {
          s3d.currentProjectPath = res.savedPath;
        }
        s3d.recentProjects = res.recent;
        markWorkspaceClean();
        showWorkspaceNotice("success", "workspace.notices.saved", { name: snapshot.name });
        return true;
      } catch (err) {
        console.error("[wdr] saveCurrentProject failed:", err);
        const msg = err instanceof Error ? err.message : "";
        if (msg.toLowerCase().includes("future schema")) {
          showWorkspaceNotice("error", "workspace.errors.futureVersionOverwrite");
        } else {
          showWorkspaceNotice("error", "workspace.errors.saveFailed");
        }
        return false;
      }
    }

    async function saveProjectAs(newName: string, downloadFile = true): Promise<boolean> {
      if (!s3d.campaignState && s3d.activeModuleId !== "well-completion") return false;
      const cleanName = newName.trim();
      if (!cleanName) return false;
      try {
        const snapshot = buildCurrentWdrSnapshot({ name: cleanName, newProjectId: true });
        let targetPath: string | null = null;
        let exportedName: string | undefined;

        if (downloadFile) {
          if (isTauriRuntime()) {
            const json = serializeWdrProject(snapshot);
            const chosenPath = await physicsApi.pickAndSaveWdrAs(
              sanitizeFileName(cleanName),
              json
            );
            if (!chosenPath) {
              return false;
            }
            exportedName = chosenPath.split(/[\\/]/).pop() ?? sanitizeFileName(cleanName);
            let recent: RecentProjectEntry[];
            try {
              recent = upsertRecentProject(
                projectToRecentEntry(snapshot, exportedName, chosenPath)
              );
            } catch {
              recent = listRecentProjects();
            }
            s3d.currentProjectId = snapshot.projectId;
            s3d.currentProjectName = snapshot.name;
            s3d.currentProjectCreatedAt = snapshot.createdAt;
            s3d.currentProjectUpdatedAt = snapshot.updatedAt;
            s3d.currentProjectFileName = exportedName;
            s3d.currentProjectPath = chosenPath;
            s3d.recentProjects = recent;
            s3d.saveAsModalOpen = false;
            markWorkspaceClean();
            showWorkspaceNotice("success", "workspace.notices.savedAs", { name: snapshot.name });
            return true;
          }
          exportedName = exportWdrToDownload(snapshot, cleanName);
        }

        const res = await saveWdrProject(snapshot, {
          fileName: exportedName,
          targetPath,
        });
        s3d.currentProjectId = snapshot.projectId;
        s3d.currentProjectName = snapshot.name;
        s3d.currentProjectCreatedAt = snapshot.createdAt;
        s3d.currentProjectUpdatedAt = snapshot.updatedAt;
        s3d.currentProjectFileName = exportedName ?? null;
        s3d.currentProjectPath = targetPath ? (res.savedPath ?? targetPath) : null;
        s3d.recentProjects = res.recent;
        s3d.saveAsModalOpen = false;
        markWorkspaceClean();
        showWorkspaceNotice("success", "workspace.notices.savedAs", { name: snapshot.name });
        return true;
      } catch (err) {
        console.error("[wdr] saveProjectAs failed:", err);
        const msg = err instanceof Error ? err.message : "";
        if (msg.toLowerCase().includes("future schema")) {
          showWorkspaceNotice("error", "workspace.errors.futureVersionOverwrite");
        } else {
          showWorkspaceNotice("error", "workspace.errors.saveFailed");
        }
        return false;
      }
    }

    async function hydrateFromWdrProject(
      project: WdrProjectFile,
      options?: {
        sourceFileName?: string;
        sourceFilePath?: string | null;
        asUnsavedCopy?: boolean;
      }
    ): Promise<boolean> {
      const activeMod = project.workspace.activeModule;
      const drillingPayload = project.modules["well-drilling"];
      const wcPayload = project.modules["well-control"];
      const completionPayload = project.modules["well-completion"];

      const targetPayload =
        activeMod === "well-control"
          ? wcPayload ?? drillingPayload ?? completionPayload
          : activeMod === "well-completion"
            ? completionPayload ?? drillingPayload ?? wcPayload
            : drillingPayload ?? wcPayload ?? completionPayload;
      if (!targetPayload) {
        showWorkspaceNotice("error", "workspace.errors.malformed", { detail: activeMod });
        return false;
      }

      const resolvedMod: ActiveWorkspaceModule =
        activeMod === "well-control" && wcPayload
          ? "well-control"
          : activeMod === "well-completion" && completionPayload
            ? "well-completion"
            : drillingPayload
              ? "well-drilling"
              : wcPayload
                ? "well-control"
                : "well-completion";

      s3d.showSettingsPage = false;
      s3d.isRunning = false;
      s3d.autoBuildActive = false;
      s3d.autoPhase = "none";
      s3d.cementProgress = 0;
      s3d.narrationAr = null;
      s3d.unitSystem = project.workspace.unitSystem;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("wd_units", project.workspace.unitSystem);
      }

      if (options?.asUnsavedCopy) {
        s3d.currentProjectId = null;
        s3d.currentProjectCreatedAt = null;
        s3d.currentProjectUpdatedAt = null;
        s3d.currentProjectFileName = null;
        s3d.currentProjectPath = null;
      } else {
        s3d.currentProjectId = project.projectId;
        s3d.currentProjectCreatedAt = project.createdAt;
        s3d.currentProjectUpdatedAt = project.updatedAt;
        s3d.currentProjectFileName = options?.sourceFileName ?? null;
        s3d.currentProjectPath = options?.sourceFilePath ?? null;
      }
      s3d.currentProjectName = project.name;
      s3d.currentPvtFluid = project.pvtFluid ? cloneValue(project.pvtFluid) : null;
      s3d.currentProjectModules = cloneValue(project.modules);

      resetCampaignTracking();
      s3d.activeModuleId = resolvedMod;
      s3d.activeSubTab = "rig_3d";
      s3d.currentProjectModules = cloneValue(project.modules);

      if (resolvedMod === "well-completion") {
        s3d.primaryModule = "drilling";
        s3d.campaignState = null;
        s3d.lastOutput = null;
        s3d.killSheet = null;
        s3d.pressureHistory = [];
        if (completionPayload) {
          applyCompletionWorkspacePayload(cloneValue(completionPayload));
        }
        markWorkspaceClean();
        return true;
      }

      s3d.primaryModule = resolvedMod === "well-control" ? "well_control" : "drilling";

      const exactState = cloneValue((targetPayload as WellDrillingPayload | WellControlPayload).campaignState);
      s3d.campaignState = exactState;
      s3d.checkpoint = cloneValue(exactState);
      s3d.campaignLog = cloneValue((targetPayload as WellDrillingPayload | WellControlPayload).campaignLog);
      campaignRuntime.logSeq = s3d.campaignLog.reduce((max, entry) => Math.max(max, entry.id), 0);
      s3d.targetMwSg = (targetPayload as WellDrillingPayload | WellControlPayload).targetMwSg;
      s3d.totalStrokes = (targetPayload as WellDrillingPayload | WellControlPayload).totalStrokes;
      s3d.pressureHistory = [];

      if (resolvedMod === "well-drilling" && drillingPayload) {
        s3d.hazardCount = drillingPayload.hazardCount;
        s3d.mitigatedCount = drillingPayload.mitigatedCount;
        s3d.bitSwapCount = drillingPayload.bitSwapCount;
        s3d.autoBuildElapsedSec = drillingPayload.autoBuildElapsedSec;
        s3d.killSheet = null;
      } else if (wcPayload) {
        s3d.wcScenario = wcPayload.scenario;
        s3d.killSheet = wcPayload.killSheet ? cloneValue(wcPayload.killSheet) : null;
        s3d.chokeOpeningPct = wcPayload.chokeOpeningPct;
        s3d.responsePenalty = wcPayload.responsePenalty;
        s3d.shoeFractured = wcPayload.shoeFractured;
        s3d.properShutInDone = wcPayload.properShutInDone;
        s3d.wellSecured = wcPayload.wellSecured;
      }

      // Recompute live telemetry once via Rust without altering saved depth/health
      try {
        const evalOut = await physicsApi.stepCampaignTick(cloneValue(exactState), 0.05);
        s3d.lastOutput = {
          ...evalOut,
          state: cloneValue(exactState),
        };
        campaignRuntime.lastFormationId = evalOut.formation.id;
      } catch {
        // Keep restored state intact even if telemetry refresh fails
      }

      campaignRuntime.prevKick = exactState.kick_active;
      campaignRuntime.prevSalt = exactState.salt_creep_active;
      campaignRuntime.prevLost = exactState.lost_circulation_active;
      campaignRuntime.prevPack = exactState.pack_off_active;
      campaignRuntime.prevBlowout = exactState.op_state === "blowout";
      campaignRuntime.prevCompleted = exactState.tvd_m >= 3500 && exactState.last_casing_shoe_m >= 3500;

      markWorkspaceClean();
      return true;
    }

    async function openSeededExample(): Promise<boolean> {
      const example = createSeededExampleProject();
      const ok = await hydrateFromWdrProject(example, { asUnsavedCopy: true });
      if (ok) {
        showWorkspaceNotice("info", "workspace.notices.opened", { name: example.name });
      }
      return ok;
    }

    async function openProjectFromRecent(projectId: string): Promise<boolean> {
      if (projectId === SEEDED_PROJECT_ID) {
        return openSeededExample();
      }
      const entry = s3d.recentProjects.find((p) => p.projectId === projectId);
      const res = await loadWdrProjectById(projectId, entry?.filePath ?? null);
      if (!res.ok) {
        if (res.code === "unauthorized_path" && isTauriRuntime()) {
          showWorkspaceNotice("info", "workspace.errors.reauthorizeRequired");
          return openProjectWithDialog();
        }
        const notice = mapWdrErrorNotice(res);
        showWorkspaceNotice(notice.kind, notice.messageKey, notice.params);
        return false;
      }
      const ok = await hydrateFromWdrProject(res.project, {
        sourceFileName: entry?.fileName,
        sourceFilePath: entry?.filePath ?? null,
      });
      if (ok) {
        refreshRecentProjects();
        showWorkspaceNotice("info", "workspace.notices.opened", { name: res.project.name });
      }
      return ok;
    }

    async function openProjectWithDialog(): Promise<boolean> {
      if (!isTauriRuntime()) return false;
      const picked = await physicsApi.pickAndOpenWdr();
      if (!picked) return false;
      const res = parseAndValidateWdr(picked.content);
      if (!res.ok) {
        const notice = mapWdrErrorNotice(res);
        showWorkspaceNotice(notice.kind, notice.messageKey, notice.params);
        return false;
      }
      const fileName = picked.path.split(/[\\/]/).pop() ?? sanitizeFileName(res.project.name);
      const ok = await hydrateFromWdrProject(res.project, {
        sourceFileName: fileName,
        sourceFilePath: picked.path,
      });
      if (!ok) return false;
      try {
        s3d.recentProjects = upsertRecentProject(
          projectToRecentEntry(res.project, fileName, picked.path)
        );
      } catch {
        // Isolate recent-index errors
      }
      showWorkspaceNotice("info", "workspace.notices.opened", { name: res.project.name });
      return true;
    }

    async function openProjectFromStartupPath(path: string): Promise<boolean> {
      const res = await loadWdrFromPath(path);
      if (!res.ok) {
        const notice = mapWdrErrorNotice(res);
        showWorkspaceNotice(notice.kind, notice.messageKey, notice.params);
        return false;
      }
      const fileName = path.split(/[\\/]/).pop() ?? sanitizeFileName(res.project.name);
      const ok = await hydrateFromWdrProject(res.project, {
        sourceFileName: fileName,
        sourceFilePath: path,
      });
      if (!ok) return false;
      try {
        s3d.recentProjects = upsertRecentProject(
          projectToRecentEntry(res.project, fileName, path)
        );
      } catch {
        // Isolate recent-index errors
      }
      showWorkspaceNotice("info", "workspace.notices.opened", { name: res.project.name });
      return true;
    }

    async function openProjectFromFile(file: File): Promise<boolean> {
      const res = await readWdrFromFile(file);
      if (!res.ok) {
        const notice = mapWdrErrorNotice(res);
        showWorkspaceNotice(notice.kind, notice.messageKey, notice.params);
        return false;
      }
      const ok = await hydrateFromWdrProject(res.project, { sourceFileName: file.name });
      if (!ok) return false;
      try {
        const saved = await saveWdrProject(res.project, { fileName: file.name });
        s3d.recentProjects = saved.recent;
      } catch {
        // Keep opened project loaded in memory even if mirroring to storage failed
      }
      showWorkspaceNotice("info", "workspace.notices.opened", { name: res.project.name });
      return true;
    }

    function removeRecentProjectEntry(projectId: string) {
      s3d.recentProjects = removeRecentProject(projectId);
    }

    async function deleteProjectFileEntry(entry: RecentProjectEntry): Promise<void> {
      if (entry.isSeeded || entry.filePath) {
        removeRecentProjectEntry(entry.projectId);
        return;
      }
      s3d.recentProjects = await deleteWdrProjectStorage(entry.projectId);
    }

    function goToHub() {
      s3d.showSettingsPage = false;
      s3d.simFullscreen = false;
      s3d.isRunning = false;
      s3d.autoBuildActive = false;
      s3d.activeModuleId = "hub";
    }

  return {
    openSuiteModule,
    refreshRecentProjects,
    renameCurrentProject,
    createNewProject,
    saveCurrentProject,
    saveProjectAs,
    openSeededExample,
    openProjectFromRecent,
    openProjectWithDialog,
    openProjectFromStartupPath,
    openProjectFromFile,
    removeRecentProjectEntry,
    deleteProjectFileEntry,
    goToHub,
  };
}
