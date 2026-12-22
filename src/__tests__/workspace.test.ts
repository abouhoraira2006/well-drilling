import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  MAX_WDR_FILE_BYTES,
  RECENT_PROJECTS_KEY,
  SEEDED_PROJECT_ID,
  WDR_STORAGE_PREFIX,
  computeWorkspaceFingerprint,
  createSeededExampleProject,
  listRecentProjects,
  loadWdrProjectById,
  parseAndValidateWdr,
  readWdrFromFile,
  removeRecentProject,
  sanitizeProjectId,
  saveWdrProject,
  serializeWdrProject,
} from "../core/workspaceStorage";
import { CURRENT_WDR_SCHEMA_VERSION, WDR_FORMAT } from "../types/workspace";

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) as string) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe("workspace .wdr persistence & validation (schema v1)", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const storage = createMemoryStorage();
    Object.defineProperty(globalThis, "window", {
      value: { localStorage: storage },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "window", {
      value: originalWindow,
      configurable: true,
      writable: true,
    });
  });

  it("serializes and round-trips the seeded example project with exact depth and log", () => {
    const seeded = createSeededExampleProject();
    expect(seeded.format).toBe(WDR_FORMAT);
    expect(seeded.schemaVersion).toBe(CURRENT_WDR_SCHEMA_VERSION);
    expect(seeded.modules["well-drilling"]?.campaignState.tvd_m).toBe(2350);
    expect(seeded.modules["well-completion"]).toBeNull();
    expect(seeded.modules["well-testing"]).toBeNull();
    expect(seeded.modules["reservoir-sim"]).toBeNull();

    const json = serializeWdrProject(seeded);
    const parsed = parseAndValidateWdr(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.project.projectId).toBe(SEEDED_PROJECT_ID);
    expect(parsed.project.modules["well-drilling"]?.campaignState.bit_health_pct).toBe(74);
    expect(parsed.project.modules["well-drilling"]?.campaignState.op_state).toBe("drilling");
    expect(parsed.project.modules["well-drilling"]?.campaignLog.length).toBe(4);
  });

  it("rejects corrupted JSON, wrong format, invalid metadata, and malformed CampaignState fields", () => {
    expect(parseAndValidateWdr("{not json").ok).toBe(false);

    const badFormat = parseAndValidateWdr(
      JSON.stringify({ ...createSeededExampleProject(), format: "xyz" })
    );
    expect(badFormat.ok).toBe(false);
    if (!badFormat.ok) expect(badFormat.code).toBe("invalid_format");

    const badVersion = parseAndValidateWdr(
      JSON.stringify({ ...createSeededExampleProject(), schemaVersion: 0 })
    );
    expect(badVersion.ok).toBe(false);
    if (!badVersion.ok) expect(badVersion.code).toBe("invalid_schema_version");

    const badId = parseAndValidateWdr(
      JSON.stringify({ ...createSeededExampleProject(), projectId: "../escape" })
    );
    expect(badId.ok).toBe(false);
    if (!badId.ok) expect(badId.code).toBe("missing_metadata");

    const badTimestamp = parseAndValidateWdr(
      JSON.stringify({ ...createSeededExampleProject(), createdAt: "2026-12-20 12:00:00" })
    );
    expect(badTimestamp.ok).toBe(false);
    if (!badTimestamp.ok) expect(badTimestamp.code).toBe("missing_metadata");

    const missingModules = parseAndValidateWdr(
      JSON.stringify({ ...createSeededExampleProject(), modules: {} })
    );
    expect(missingModules.ok).toBe(false);
    if (!missingModules.ok) expect(missingModules.code).toBe("missing_modules");

    const badDrilling = createSeededExampleProject();
    if (badDrilling.modules["well-drilling"]) {
      badDrilling.modules["well-drilling"].campaignState.op_state =
        "invalid_state" as never;
    }
    const badOp = parseAndValidateWdr(JSON.stringify(badDrilling));
    expect(badOp.ok).toBe(false);
    if (!badOp.ok) expect(badOp.code).toBe("invalid_module_payload");

    const badRange = createSeededExampleProject();
    if (badRange.modules["well-drilling"]) {
      badRange.modules["well-drilling"].campaignState.mud_weight_sg = -0.5;
    }
    const badMw = parseAndValidateWdr(JSON.stringify(badRange));
    expect(badMw.ok).toBe(false);
    if (!badMw.ok) expect(badMw.code).toBe("invalid_module_payload");
  });

  it("rejects oversized files (> 5 MB) before parsing", async () => {
    const hugeFile = {
      size: MAX_WDR_FILE_BYTES + 1,
      text: async () => {
        throw new Error("should not read oversized file");
      },
    } as unknown as File;
    const fileRes = await readWdrFromFile(hugeFile);
    expect(fileRes.ok).toBe(false);
    if (!fileRes.ok) {
      expect(fileRes.code).toBe("file_too_large");
    }

    const hugeRaw = " ".repeat(MAX_WDR_FILE_BYTES + 10);
    const rawRes = parseAndValidateWdr(hugeRaw);
    expect(rawRes.ok).toBe(false);
    if (!rawRes.ok) {
      expect(rawRes.code).toBe("file_too_large");
    }
  });

  it("rejects future schema versions and refuses to overwrite them", async () => {
    const futureObj = {
      ...createSeededExampleProject(),
      projectId: "future-proj-01",
      schemaVersion: CURRENT_WDR_SCHEMA_VERSION + 1,
    };
    const futureRaw = JSON.stringify(futureObj);

    const parsed = parseAndValidateWdr(futureRaw);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.code).toBe("unsupported_future_version");
      expect(parsed.foundVersion).toBe(2);
    }

    // Put future-version record in storage and verify saveWdrProject refuses overwrite
    globalThis.window.localStorage.setItem(
      `${WDR_STORAGE_PREFIX}future-proj-01`,
      futureRaw
    );
    const v1Attempt = {
      ...createSeededExampleProject(),
      projectId: "future-proj-01",
      schemaVersion: CURRENT_WDR_SCHEMA_VERSION,
    };
    await expect(saveWdrProject(v1Attempt)).rejects.toThrow(/future schema/i);
    expect(
      globalThis.window.localStorage.getItem(`${WDR_STORAGE_PREFIX}future-proj-01`)
    ).toBe(futureRaw);
  });

  it("seeds one example project on first boot and supports overwriting twice, load, and remove", async () => {
    const initial = listRecentProjects();
    expect(initial.length).toBe(1);
    expect(initial[0].projectId).toBe(SEEDED_PROJECT_ID);
    expect(initial[0].isSeeded).toBe(true);

    const custom = createSeededExampleProject();
    custom.projectId = sanitizeProjectId("hassi-test-well-2");
    custom.name = "Hassi Messaoud — Test #2";
    custom.updatedAt = "2026-12-20T18:00:00.000Z";
    if (custom.modules["well-drilling"]) {
      custom.modules["well-drilling"].campaignState.tvd_m = 2810;
    }

    await saveWdrProject(custom);
    if (custom.modules["well-drilling"]) {
      custom.modules["well-drilling"].campaignState.tvd_m = 2945;
    }
    const { recent } = await saveWdrProject(custom);
    expect(recent[0].projectId).toBe("hassi-test-well-2");
    expect(recent[0].currentDepthM).toBe(2945);

    const loaded = await loadWdrProjectById("hassi-test-well-2");
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.project.modules["well-drilling"]?.campaignState.tvd_m).toBe(2945);
      expect(loaded.project.name).toBe("Hassi Messaoud — Test #2");
    }

    removeRecentProject("hassi-test-well-2");
    removeRecentProject(SEEDED_PROJECT_ID);
    expect(listRecentProjects()).toEqual([]);
    expect(globalThis.window.localStorage.getItem(RECENT_PROJECTS_KEY)).toBe("[]");
  });

  it("computes canonical dirty-state fingerprints including previously omitted fields", () => {
    const seeded = createSeededExampleProject();
    const clone = createSeededExampleProject();

    const base = computeWorkspaceFingerprint({
      name: seeded.name,
      workspace: seeded.workspace,
      well: seeded.well,
      modules: seeded.modules,
    });
    const same = computeWorkspaceFingerprint({
      name: clone.name,
      workspace: clone.workspace,
      well: clone.well,
      modules: clone.modules,
    });
    expect(base).toBe(same);

    // Mutate previously omitted fields (pv_cp, targetMwSg, campaignLog detail)
    const changedPv = createSeededExampleProject();
    changedPv.modules["well-drilling"]!.campaignState.pv_cp = 28;
    expect(
      computeWorkspaceFingerprint({
        name: changedPv.name,
        workspace: changedPv.workspace,
        well: changedPv.well,
        modules: changedPv.modules,
      })
    ).not.toBe(base);

    const changedTargetMw = createSeededExampleProject();
    changedTargetMw.modules["well-drilling"]!.targetMwSg = 1.95;
    expect(
      computeWorkspaceFingerprint({
        name: changedTargetMw.name,
        workspace: changedTargetMw.workspace,
        well: changedTargetMw.well,
        modules: changedTargetMw.modules,
      })
    ).not.toBe(base);

    const changedLog = createSeededExampleProject();
    changedLog.modules["well-drilling"]!.campaignLog[0].detail = "Updated log detail";
    expect(
      computeWorkspaceFingerprint({
        name: changedLog.name,
        workspace: changedLog.workspace,
        well: changedLog.well,
        modules: changedLog.modules,
      })
    ).not.toBe(base);
  });

  it("opens the seeded example as an unsaved Copy-on-Open without overwriting the built-in sample", async () => {
    const { useSim3dStore } = await import("../stores/sim3dStore");
    const store = useSim3dStore();

    const opened = await store.openProjectFromRecent(SEEDED_PROJECT_ID);
    expect(opened).toBe(true);
    expect(store.s3d.currentProjectId).toBeNull();
    expect(store.s3d.currentProjectName).toContain("Pre-Trias Salt");
    expect(store.s3d.campaignState?.tvd_m).toBe(2350);

    const saved = await store.saveCurrentProject("My Pre-Trias Run");
    expect(saved).toBe(true);
    expect(store.s3d.currentProjectId).not.toBeNull();
    expect(store.s3d.currentProjectId).not.toBe(SEEDED_PROJECT_ID);
  });

  it("round-trips .wdr schema v1 with populated well-completion payload and rejects invalid completion payload", () => {
    const project = createSeededExampleProject();
    project.modules["well-completion"] = {
      completionState: {
        scenario: "natural_flow",
        phase: "producing",
        well_profile: {
          target_depth_m: 3500,
          reservoir_pressure_bar: 470,
          productivity_index_m3_d_bar: 3.5,
          casing_id_mm: 154.8,
          formation_sand_risk: false,
          requires_gas_lift: false,
          open_hole: false,
        },
        string_items: [
          {
            slot: "wellhead_tree",
            model_key: "xmas_tree",
            variant: null,
            depth_m: 0,
            od_mm: 346,
          },
          {
            slot: "packer",
            model_key: "permanent_packer",
            variant: null,
            depth_m: 3300,
            od_mm: 142,
          },
        ],
        choke_opening_pct: 55,
        gas_lift_rate_setpoint_m3_d: 0,
        scssv_open: true,
        tree_wing_open: true,
        packer_set: true,
        pressure_test_passed: true,
        perforated: true,
        isolation_verified: true,
        packer_integrity_ok: true,
        elapsed_time_sec: 120,
        cumulative_oil_m3: 0.27,
        failure_reason: null,
      },
      lastOutput: null,
      importedFromDrilling: true,
    };

    const json = serializeWdrProject(project);
    const parsed = parseAndValidateWdr(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.project.modules["well-completion"]?.completionState.phase).toBe("producing");
    expect(parsed.project.modules["well-completion"]?.completionState.string_items.length).toBe(2);
    expect(parsed.project.modules["well-completion"]?.importedFromDrilling).toBe(true);

    // Invalid choke_opening_pct (> 100) must be rejected
    const bad = JSON.parse(json);
    bad.modules["well-completion"].completionState.choke_opening_pct = 150;
    const badRes = parseAndValidateWdr(JSON.stringify(bad));
    expect(badRes.ok).toBe(false);
    if (!badRes.ok) {
      expect(badRes.code).toBe("invalid_module_payload");
      expect(badRes.detail).toBe("well-completion");
    }
  });

  it("round-trips .wdr schema v1 with activeModule=well-completion, tubing size, and multi-SPM + X/XN nipples", () => {
    const project = createSeededExampleProject();
    project.workspace.activeModule = "well-completion";
    project.modules["well-drilling"] = null;
    project.modules["well-completion"] = {
      completionState: {
        scenario: "gas_lift",
        phase: "packer_set",
        well_profile: {
          target_depth_m: 3200,
          reservoir_pressure_bar: 245,
          productivity_index_m3_d_bar: 2.8,
          casing_id_mm: 154.8,
          formation_sand_risk: false,
          requires_gas_lift: true,
          open_hole: false,
        },
        selected_tubing_size: '3-1/2"',
        string_items: [
          { id: "wh-1", slot: "wellhead_tree", model_key: "xmas_tree", variant: null, depth_m: 0, od_mm: 346 },
          { id: "scssv-1", slot: "safety_valve", model_key: "scssv_valve", variant: null, depth_m: 120, od_mm: 114.3 },
          { id: "spm-1", slot: "downhole_accessory", model_key: "spm_gas_lift", variant: null, depth_m: 1100, od_mm: 114.3 },
          { id: "spm-2", slot: "downhole_accessory", model_key: "spm_gas_lift", variant: null, depth_m: 1850, od_mm: 114.3 },
          { id: "nipple-x", slot: "downhole_accessory", model_key: "landing_nipple", variant: "X", depth_m: 2600, od_mm: 105 },
          { id: "pkr-1", slot: "packer", model_key: "permanent_packer", variant: null, depth_m: 2950, od_mm: 142 },
          { id: "nipple-xn", slot: "downhole_accessory", model_key: "landing_nipple", variant: "XN", depth_m: 3020, od_mm: 105 },
          { id: "shoe-1", slot: "lower_completion", model_key: "mule_shoe", variant: null, depth_m: 3150, od_mm: 102 },
        ],
        choke_opening_pct: 50,
        gas_lift_rate_setpoint_m3_d: 18000,
        scssv_open: true,
        tree_wing_open: true,
        packer_set: true,
        pressure_test_passed: false,
        perforated: false,
        isolation_verified: false,
        packer_integrity_ok: true,
        elapsed_time_sec: 0,
        cumulative_oil_m3: 0,
        failure_reason: null,
      },
      lastOutput: null,
      importedFromDrilling: false,
    };

    const json = serializeWdrProject(project);
    const parsed = parseAndValidateWdr(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.project.workspace.activeModule).toBe("well-completion");
    const restored = parsed.project.modules["well-completion"]?.completionState;
    expect(restored?.selected_tubing_size).toBe('3-1/2"');
    expect(restored?.string_items.length).toBe(8);
    expect(restored?.string_items[2].id).toBe("spm-1");
    expect(restored?.string_items[3].id).toBe("spm-2");
    expect(restored?.string_items[4].variant).toBe("X");
    expect(restored?.string_items[6].variant).toBe("XN");
  });
});
