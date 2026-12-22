use crate::physics::campaign::{CampaignState, KillSheetResult};
use crate::physics::completion::{CompletionState, CompletionStepOutput};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashSet;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

pub const CURRENT_WDR_SCHEMA_VERSION: i64 = 1;
pub const MAX_WDR_FILE_BYTES: usize = 5 * 1024 * 1024; // 5 MB
const MAX_CAMPAIGN_LOG_ENTRIES: usize = 2000;
const PROJECTS_DIR_NAME: &str = "projects";

#[derive(Debug, Deserialize)]
#[serde(rename_all = "kebab-case")]
enum ActiveWorkspaceModule {
    WellDrilling,
    WellControl,
    WellCompletion,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
enum UnitSystem {
    Metric,
    UsOilfield,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
enum WellControlScenario {
    GuidedDriller,
    GuidedSwab,
    GuidedLot,
    FreeWc,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
enum CampaignLogKind {
    Milestone,
    Hazard,
    Mitigation,
    Blowout,
    Complete,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct CampaignLogEntry {
    #[allow(dead_code)]
    id: f64,
    time_sec: f64,
    depth_m: f64,
    #[allow(dead_code)]
    kind: CampaignLogKind,
    title: String,
    detail: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WellDrillingPayload {
    campaign_state: CampaignState,
    campaign_log: Vec<CampaignLogEntry>,
    hazard_count: f64,
    mitigated_count: f64,
    bit_swap_count: f64,
    target_mw_sg: f64,
    total_strokes: f64,
    auto_build_elapsed_sec: f64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WellControlPayload {
    #[allow(dead_code)]
    scenario: WellControlScenario,
    campaign_state: CampaignState,
    campaign_log: Vec<CampaignLogEntry>,
    kill_sheet: Option<KillSheetResult>,
    target_mw_sg: f64,
    choke_opening_pct: f64,
    total_strokes: f64,
    response_penalty: f64,
    #[allow(dead_code)]
    shoe_fractured: bool,
    #[allow(dead_code)]
    proper_shut_in_done: bool,
    #[allow(dead_code)]
    well_secured: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WellCompletionPayload {
    completion_state: CompletionState,
    #[allow(dead_code)]
    last_output: Option<CompletionStepOutput>,
    #[allow(dead_code)]
    imported_from_drilling: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WorkspaceMeta {
    #[allow(dead_code)]
    active_module: ActiveWorkspaceModule,
    #[allow(dead_code)]
    unit_system: UnitSystem,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WellMeta {
    profile_id: String,
    target_depth_m: f64,
}

#[derive(Debug, Deserialize)]
struct WorkspaceModules {
    #[serde(rename = "well-drilling")]
    well_drilling: Option<WellDrillingPayload>,
    #[serde(rename = "well-control")]
    well_control: Option<WellControlPayload>,
    #[serde(rename = "well-completion", default)]
    well_completion: Option<WellCompletionPayload>,
    #[serde(rename = "well-testing", default)]
    well_testing: Option<Value>,
    #[serde(rename = "reservoir-sim", default)]
    reservoir_sim: Option<Value>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WdrProjectFile {
    format: String,
    schema_version: i64,
    project_id: String,
    name: String,
    created_at: String,
    updated_at: String,
    #[allow(dead_code)]
    workspace: WorkspaceMeta,
    well: WellMeta,
    modules: WorkspaceModules,
}

/// Validates a project ID strictly without silently rewriting invalid characters.
pub fn validate_project_id(raw: &str) -> Result<String, String> {
    if raw.is_empty() || raw.len() > 80 {
        return Err("Invalid projectId length".to_string());
    }
    if !raw
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err("Invalid characters in projectId".to_string());
    }
    Ok(raw.to_string())
}

fn is_valid_utc_timestamp(raw: &str) -> bool {
    if raw.len() < 20 || raw.len() > 35 {
        return false;
    }
    let body = if let Some(stripped) = raw.strip_suffix('Z') {
        stripped
    } else if let Some(stripped) = raw.strip_suffix("+00:00") {
        stripped
    } else {
        return false;
    };
    let bytes = body.as_bytes();
    if bytes.len() < 19 {
        return false;
    }
    if bytes[4] != b'-' || bytes[7] != b'-' || bytes[10] != b'T' || bytes[13] != b':' || bytes[16] != b':' {
        return false;
    }
    let parse_u32 = |s: &str| s.parse::<u32>().ok();
    let Some(year) = parse_u32(&body[0..4]) else { return false; };
    let Some(month) = parse_u32(&body[5..7]) else { return false; };
    let Some(day) = parse_u32(&body[8..10]) else { return false; };
    let Some(hour) = parse_u32(&body[11..13]) else { return false; };
    let Some(min) = parse_u32(&body[14..16]) else { return false; };
    let Some(sec) = parse_u32(&body[17..19]) else { return false; };
    if !(1970..=2100).contains(&year)
        || !(1..=12).contains(&month)
        || !(1..=31).contains(&day)
        || hour > 23
        || min > 59
        || sec > 59
    {
        return false;
    }
    if body.len() > 19 {
        let frac = &body[19..];
        if !frac.starts_with('.') || frac.len() < 2 || frac.len() > 10 {
            return false;
        }
        if !frac[1..].bytes().all(|b| b.is_ascii_digit()) {
            return false;
        }
    }
    true
}

fn check_range(val: f64, min: f64, max: f64, field: &str) -> Result<(), String> {
    if !val.is_finite() || val < min || val > max {
        return Err(format!("Field '{field}' out of valid physical range"));
    }
    Ok(())
}

fn validate_opt_len(opt: &Option<String>, max_len: usize, field: &str) -> Result<(), String> {
    if let Some(s) = opt {
        if s.len() > max_len {
            return Err(format!("Field '{field}' exceeds max length ({max_len})"));
        }
    }
    Ok(())
}

fn validate_campaign_state(c: &CampaignState) -> Result<(), String> {
    check_range(c.tvd_m, 0.0, 10_000.0, "tvd_m")?;
    check_range(c.bit_depth_m, 0.0, c.tvd_m + 50.0, "bit_depth_m")?;
    check_range(c.next_casing_depth_m, 0.0, 10_000.0, "next_casing_depth_m")?;
    check_range(c.last_casing_shoe_m, 0.0, 10_000.0, "last_casing_shoe_m")?;
    check_range(c.lot_completed_for_shoe_m, -10.0, 10_000.0, "lot_completed_for_shoe_m")?;
    check_range(c.rig_time_hrs, 0.0, 100_000.0, "rig_time_hrs")?;
    check_range(c.bit_hours, 0.0, 100_000.0, "bit_hours")?;
    check_range(c.bit_health_pct, 0.0, 100.0, "bit_health_pct")?;
    check_range(c.pipe_fatigue_pct, 0.0, 100.0, "pipe_fatigue_pct")?;
    check_range(c.mud_weight_sg, 0.5, 3.5, "mud_weight_sg")?;
    check_range(c.flow_in_lpm, 0.0, 10_000.0, "flow_in_lpm")?;
    check_range(c.flow_out_lpm, 0.0, 20_000.0, "flow_out_lpm")?;
    check_range(c.flow_out_pct, 0.0, 500.0, "flow_out_pct")?;
    check_range(c.wob_tons, 0.0, 100.0, "wob_tons")?;
    check_range(c.rpm, 0.0, 500.0, "rpm")?;
    check_range(c.pv_cp, 0.0, 200.0, "pv_cp")?;
    check_range(c.yp_lb_100ft2, 0.0, 200.0, "yp_lb_100ft2")?;
    check_range(c.hole_diameter_in, 1.0, 48.0, "hole_diameter_in")?;
    check_range(c.pipe_od_in, 1.0, 20.0, "pipe_od_in")?;
    check_range(c.pipe_id_in, 0.5, c.pipe_od_in, "pipe_id_in")?;
    check_range(c.tripping_speed_m_min, 0.0, 200.0, "tripping_speed_m_min")?;
    check_range(c.swab_surge_bar, -500.0, 500.0, "swab_surge_bar")?;
    check_range(c.bhp_bar, 0.0, 3_000.0, "bhp_bar")?;
    check_range(c.lot_emw_sg, 0.5, 4.0, "lot_emw_sg")?;
    check_range(c.maasp_bar, 0.0, 2_000.0, "maasp_bar")?;
    check_range(c.lot_volume_pumped_l, 0.0, 100_000.0, "lot_volume_pumped_l")?;
    check_range(c.influx_volume_m3, 0.0, 500.0, "influx_volume_m3")?;
    check_range(c.gas_top_depth_m, 0.0, 10_000.0, "gas_top_depth_m")?;
    check_range(c.pit_gain_m3, 0.0, 500.0, "pit_gain_m3")?;
    check_range(c.gas_units_ppm, 0.0, 1_000_000.0, "gas_units_ppm")?;
    check_range(c.sidpp_bar, 0.0, 2_000.0, "sidpp_bar")?;
    check_range(c.sicp_bar, 0.0, 2_000.0, "sicp_bar")?;
    check_range(c.next_connection_at_m, 0.0, 10_000.0, "next_connection_at_m")?;
    check_range(c.connection_timer_sec, 0.0, 3_600.0, "connection_timer_sec")?;
    check_range(c.kick_open_seconds, 0.0, 86_400.0, "kick_open_seconds")?;

    validate_opt_len(&c.guided_hint_en, 512, "guided_hint_en")?;
    validate_opt_len(&c.guided_hint_ar, 512, "guided_hint_ar")?;
    validate_opt_len(&c.blowout_reason_en, 512, "blowout_reason_en")?;
    validate_opt_len(&c.blowout_reason_ar, 512, "blowout_reason_ar")?;
    Ok(())
}

fn validate_campaign_log(entries: &[CampaignLogEntry]) -> Result<(), String> {
    if entries.len() > MAX_CAMPAIGN_LOG_ENTRIES {
        return Err(format!(
            "campaignLog exceeds max entries ({MAX_CAMPAIGN_LOG_ENTRIES})"
        ));
    }
    for entry in entries {
        if !entry.id.is_finite() {
            return Err("Invalid campaignLog id".to_string());
        }
        check_range(entry.time_sec, 0.0, 1_000_000.0, "campaignLog.timeSec")?;
        check_range(entry.depth_m, 0.0, 10_000.0, "campaignLog.depthM")?;
        if entry.title.len() > 160 || entry.detail.len() > 512 {
            return Err("campaignLog entry string exceeds max length".to_string());
        }
    }
    Ok(())
}

fn validate_kill_sheet(ks: &KillSheetResult) -> Result<(), String> {
    check_range(ks.current_mw_sg, 0.5, 3.5, "killSheet.current_mw_sg")?;
    check_range(ks.kill_mud_weight_sg, 0.5, 4.0, "killSheet.kill_mud_weight_sg")?;
    check_range(ks.slow_pump_pressure_bar, 0.0, 1_000.0, "killSheet.slow_pump_pressure_bar")?;
    check_range(ks.icp_bar, 0.0, 2_000.0, "killSheet.icp_bar")?;
    check_range(ks.fcp_bar, 0.0, 2_000.0, "killSheet.fcp_bar")?;
    Ok(())
}

fn validate_completion_state(c: &CompletionState) -> Result<(), String> {
    check_range(c.well_profile.target_depth_m, 1.0, 20_000.0, "well_profile.target_depth_m")?;
    check_range(
        c.well_profile.reservoir_pressure_bar,
        0.0,
        3_000.0,
        "well_profile.reservoir_pressure_bar",
    )?;
    check_range(
        c.well_profile.productivity_index_m3_d_bar,
        0.0,
        500.0,
        "well_profile.productivity_index_m3_d_bar",
    )?;
    check_range(c.well_profile.casing_id_mm, 10.0, 1_000.0, "well_profile.casing_id_mm")?;
    if c.string_items.len() > 100 {
        return Err("completion string_items exceeds max count (100)".to_string());
    }
    for item in &c.string_items {
        if item.id.len() > 128 {
            return Err("Invalid completion string item id length".to_string());
        }
        if item.model_key.is_empty() || item.model_key.len() > 64 {
            return Err("Invalid completion string item model_key".to_string());
        }
        validate_opt_len(&item.variant, 32, "string_items.variant")?;
        check_range(item.depth_m, 0.0, 20_000.0, "string_items.depth_m")?;
        check_range(item.od_mm, 0.0, 2_000.0, "string_items.od_mm")?;
    }
    validate_opt_len(&c.selected_tubing_size, 32, "selected_tubing_size")?;
    check_range(c.choke_opening_pct, 0.0, 100.0, "choke_opening_pct")?;
    check_range(
        c.gas_lift_rate_setpoint_m3_d,
        0.0,
        100_000.0,
        "gas_lift_rate_setpoint_m3_d",
    )?;
    check_range(c.elapsed_time_sec, 0.0, 100_000_000.0, "elapsed_time_sec")?;
    check_range(c.cumulative_oil_m3, 0.0, 100_000_000.0, "cumulative_oil_m3")?;
    validate_opt_len(&c.failure_reason, 512, "failure_reason")?;
    Ok(())
}

/// Validates a full `.wdr` JSON string against schema v1, strict serde types,
/// physical ranges, bounded lengths, and UTC timestamps.
pub fn validate_wdr_payload(content: &str) -> Result<(), String> {
    if content.len() > MAX_WDR_FILE_BYTES {
        return Err(format!(
            "Payload exceeds maximum .wdr file size ({MAX_WDR_FILE_BYTES} bytes)"
        ));
    }

    // Pre-flight check on format & schemaVersion so future versions report a clear error
    let raw_val: Value =
        serde_json::from_str(content).map_err(|e| format!("Invalid JSON payload: {e}"))?;
    let obj = raw_val
        .as_object()
        .ok_or_else(|| "Root .wdr value must be a JSON object".to_string())?;
    if obj.get("format").and_then(Value::as_str) != Some("wdr") {
        return Err("Invalid .wdr format marker".to_string());
    }
    let version = obj
        .get("schemaVersion")
        .and_then(Value::as_i64)
        .ok_or_else(|| "Missing numeric schemaVersion".to_string())?;
    if version < 1 {
        return Err("Invalid schemaVersion (< 1)".to_string());
    }
    if version > CURRENT_WDR_SCHEMA_VERSION {
        return Err(format!(
            "Unsupported future schemaVersion ({version}); refusing to load or overwrite"
        ));
    }

    let parsed: WdrProjectFile = serde_json::from_value(raw_val)
        .map_err(|e| format!("Strict .wdr schema validation failed: {e}"))?;

    if parsed.format != "wdr" || parsed.schema_version != CURRENT_WDR_SCHEMA_VERSION {
        return Err("Invalid .wdr header".to_string());
    }
    validate_project_id(&parsed.project_id)?;

    let trimmed_name = parsed.name.trim();
    if trimmed_name.is_empty() || trimmed_name.len() > 120 {
        return Err("Invalid project name length".to_string());
    }
    if !is_valid_utc_timestamp(&parsed.created_at) || !is_valid_utc_timestamp(&parsed.updated_at) {
        return Err("Invalid UTC timestamp in .wdr metadata".to_string());
    }
    let trimmed_profile = parsed.well.profile_id.trim();
    if trimmed_profile.is_empty() || trimmed_profile.len() > 80 {
        return Err("Invalid well.profileId".to_string());
    }
    check_range(parsed.well.target_depth_m, 1.0, 20_000.0, "well.targetDepthM")?;

    if let Some(ref d) = parsed.modules.well_drilling {
        validate_campaign_state(&d.campaign_state)?;
        validate_campaign_log(&d.campaign_log)?;
        check_range(d.hazard_count, 0.0, 100_000.0, "hazardCount")?;
        check_range(d.mitigated_count, 0.0, 100_000.0, "mitigatedCount")?;
        check_range(d.bit_swap_count, 0.0, 100_000.0, "bitSwapCount")?;
        check_range(d.target_mw_sg, 0.5, 3.5, "targetMwSg")?;
        check_range(d.total_strokes, 0.0, 100_000_000.0, "totalStrokes")?;
        check_range(d.auto_build_elapsed_sec, 0.0, 10_000_000.0, "autoBuildElapsedSec")?;
    }

    if let Some(ref wc) = parsed.modules.well_control {
        validate_campaign_state(&wc.campaign_state)?;
        validate_campaign_log(&wc.campaign_log)?;
        if let Some(ref ks) = wc.kill_sheet {
            validate_kill_sheet(ks)?;
        }
        check_range(wc.target_mw_sg, 0.5, 3.5, "targetMwSg")?;
        check_range(wc.choke_opening_pct, 0.0, 100.0, "chokeOpeningPct")?;
        check_range(wc.total_strokes, 0.0, 100_000_000.0, "totalStrokes")?;
        check_range(wc.response_penalty, 0.0, 1_000.0, "responsePenalty")?;
    }

    for (key, opt_val) in [
        ("well-testing", &parsed.modules.well_testing),
        ("reservoir-sim", &parsed.modules.reservoir_sim),
    ] {
        if let Some(v) = opt_val {
            if !v.is_object() {
                return Err(format!("Placeholder module '{key}' must be an object or null"));
            }
        }
    }

    if let Some(ref wc_comp) = parsed.modules.well_completion {
        validate_completion_state(&wc_comp.completion_state)?;
    }

    Ok(())
}

fn read_schema_version_if_present(path: &Path) -> Option<i64> {
    let meta = fs::metadata(path).ok()?;
    if meta.len() > MAX_WDR_FILE_BYTES as u64 {
        return None;
    }
    let raw = fs::read_to_string(path).ok()?;
    let parsed: Value = serde_json::from_str(&raw).ok()?;
    parsed.get("schemaVersion").and_then(Value::as_i64)
}

fn unique_temp_path_in_same_dir(target: &Path) -> Result<PathBuf, String> {
    let parent = target
        .parent()
        .ok_or_else(|| "Target path has no parent directory".to_string())?;
    let file_name = target
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("project.wdr");
    let pid = std::process::id();
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    Ok(parent.join(format!(".{file_name}.{pid}.{nanos}.tmp")))
}

/// Windows- and POSIX-safe atomic file replacement in the same directory as `target`.
/// Refuses to overwrite any existing destination containing `schemaVersion > 1`.
pub fn atomic_write_wdr_file(target: &Path, content: &str) -> Result<(), String> {
    if target.exists() {
        if let Some(existing_version) = read_schema_version_if_present(target) {
            if existing_version > CURRENT_WDR_SCHEMA_VERSION {
                return Err(format!(
                    "Refusing to overwrite future schemaVersion ({existing_version}) file"
                ));
            }
        }
    }

    if let Some(parent) = target.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Unable to create target directory: {e}"))?;
        }
    }

    let tmp_path = unique_temp_path_in_same_dir(target)?;
    {
        let mut file = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&tmp_path)
            .map_err(|e| format!("Failed creating temporary .wdr file: {e}"))?;
        if let Err(e) = file.write_all(content.as_bytes()).and_then(|_| file.sync_all()) {
            let _ = fs::remove_file(&tmp_path);
            return Err(format!("Failed writing temporary .wdr file: {e}"));
        }
    }

    #[cfg(not(windows))]
    {
        if let Err(e) = fs::rename(&tmp_path, target) {
            let _ = fs::remove_file(&tmp_path);
            return Err(format!("Failed finalizing .wdr file: {e}"));
        }
    }

    #[cfg(windows)]
    {
        if target.exists() {
            let backup_path = unique_temp_path_in_same_dir(target)?;
            if let Err(e) = fs::rename(target, &backup_path) {
                let _ = fs::remove_file(&tmp_path);
                return Err(format!("Failed preparing existing .wdr replacement: {e}"));
            }
            if let Err(e) = fs::rename(&tmp_path, target) {
                let _ = fs::rename(&backup_path, target);
                let _ = fs::remove_file(&tmp_path);
                return Err(format!("Failed replacing .wdr file: {e}"));
            }
            let _ = fs::remove_file(&backup_path);
        } else if let Err(e) = fs::rename(&tmp_path, target) {
            let _ = fs::remove_file(&tmp_path);
            return Err(format!("Failed finalizing .wdr file: {e}"));
        }
    }

    Ok(())
}

fn read_and_validate_wdr_file(target: &Path) -> Result<String, String> {
    let meta = fs::metadata(target).map_err(|e| format!("Failed accessing .wdr file: {e}"))?;
    if meta.len() > MAX_WDR_FILE_BYTES as u64 {
        return Err(format!(
            ".wdr file exceeds maximum allowed size ({MAX_WDR_FILE_BYTES} bytes)"
        ));
    }
    let content =
        fs::read_to_string(target).map_err(|e| format!("Failed reading .wdr file: {e}"))?;
    validate_wdr_payload(&content)?;
    Ok(content)
}

fn project_file_path(app: &tauri::AppHandle, project_id: &str) -> Result<PathBuf, String> {
    let safe_id = validate_project_id(project_id)?;
    let base_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Unable to resolve app_data_dir: {e}"))?;
    let projects_dir = base_dir.join(PROJECTS_DIR_NAME);
    fs::create_dir_all(&projects_dir)
        .map_err(|e| format!("Unable to create projects directory: {e}"))?;
    Ok(projects_dir.join(format!("{safe_id}.wdr")))
}

#[tauri::command]
pub fn save_wdr_project(
    app: tauri::AppHandle,
    project_id: String,
    content: String,
) -> Result<String, String> {
    validate_project_id(&project_id)?;
    validate_wdr_payload(&content)?;
    let target = project_file_path(&app, &project_id)?;
    atomic_write_wdr_file(&target, &content)?;
    Ok(target.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn load_wdr_project(app: tauri::AppHandle, project_id: String) -> Result<String, String> {
    let target = project_file_path(&app, &project_id)?;
    read_and_validate_wdr_file(&target)
}

#[tauri::command]
pub fn delete_wdr_project(app: tauri::AppHandle, project_id: String) -> Result<(), String> {
    let target = project_file_path(&app, &project_id)?;
    if target.exists() {
        fs::remove_file(&target).map_err(|e| format!("Failed deleting .wdr file: {e}"))?;
    }
    Ok(())
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedWdrFile {
    pub path: String,
    pub content: String,
}

/// In-memory set of external `.wdr` file paths explicitly authorized by the user
/// via native OS Open/Save-As dialogs during the current application session.
#[derive(Default)]
pub struct AuthorizedPaths(pub Mutex<HashSet<PathBuf>>);

impl AuthorizedPaths {
    pub fn authorize(&self, path: &Path) -> Result<PathBuf, String> {
        let normalized = normalize_wdr_path(path)?;
        let mut guard = self
            .0
            .lock()
            .map_err(|_| "Failed to lock AuthorizedPaths".to_string())?;
        guard.insert(normalized.clone());
        Ok(normalized)
    }

    pub fn is_authorized(&self, path: &Path) -> Result<PathBuf, String> {
        let normalized = normalize_wdr_path(path)?;
        let guard = self
            .0
            .lock()
            .map_err(|_| "Failed to lock AuthorizedPaths".to_string())?;
        if guard.contains(&normalized) {
            Ok(normalized)
        } else {
            Err("Unauthorized .wdr file path: please re-select the file using the Open or Save As dialog".to_string())
        }
    }
}

/// Validates that a filesystem path is absolute, contains no `..` traversal,
/// ends with `.wdr` (case-insensitive), and resolves to a canonical path.
pub fn normalize_wdr_path(path: &Path) -> Result<PathBuf, String> {
    if path.as_os_str().is_empty() {
        return Err("Target file path cannot be empty".to_string());
    }
    if !path.is_absolute() {
        return Err("Relative .wdr file paths are not allowed".to_string());
    }
    if path
        .components()
        .any(|c| matches!(c, Component::ParentDir))
    {
        return Err("Path traversal ('..') is not allowed in .wdr paths".to_string());
    }
    let has_wdr_ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.eq_ignore_ascii_case("wdr"))
        .unwrap_or(false);
    if !has_wdr_ext {
        return Err("Only .wdr project files are permitted".to_string());
    }

    if path.exists() {
        fs::canonicalize(path).map_err(|e| format!("Failed resolving .wdr file path: {e}"))
    } else {
        let file_name = path
            .file_name()
            .ok_or_else(|| "Target .wdr path has no file name".to_string())?;
        let parent = path
            .parent()
            .ok_or_else(|| "Target .wdr path has no parent directory".to_string())?;
        if !parent.exists() {
            return Err("Target parent directory does not exist".to_string());
        }
        let canon_parent = fs::canonicalize(parent)
            .map_err(|e| format!("Failed resolving parent directory: {e}"))?;
        Ok(canon_parent.join(file_name))
    }
}

fn sanitize_dialog_file_name(raw: Option<String>) -> String {
    let cleaned: String = raw
        .unwrap_or_default()
        .trim()
        .chars()
        .filter(|c| !matches!(c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') && !c.is_control())
        .collect();
    let trimmed = cleaned.trim();
    let base = if trimmed.is_empty() { "well-project" } else { trimmed };
    if base.to_ascii_lowercase().ends_with(".wdr") {
        base.to_string()
    } else {
        format!("{base}.wdr")
    }
}

pub fn save_wdr_to_authorized_path(
    authorized: &AuthorizedPaths,
    path: &str,
    content: &str,
) -> Result<String, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("Target file path cannot be empty".to_string());
    }
    let norm = authorized.is_authorized(Path::new(trimmed))?;
    validate_wdr_payload(content)?;
    atomic_write_wdr_file(&norm, content)?;
    let final_norm = authorized.authorize(&norm).unwrap_or(norm);
    Ok(final_norm.to_string_lossy().into_owned())
}

pub fn load_wdr_from_authorized_path(
    authorized: &AuthorizedPaths,
    path: &str,
) -> Result<String, String> {
    let trimmed = path.trim();
    if trimmed.is_empty() {
        return Err("Source file path cannot be empty".to_string());
    }
    let norm = authorized.is_authorized(Path::new(trimmed))?;
    read_and_validate_wdr_file(&norm)
}

#[tauri::command]
pub async fn pick_and_open_wdr(
    app: tauri::AppHandle,
    authorized: tauri::State<'_, AuthorizedPaths>,
) -> Result<Option<PickedWdrFile>, String> {
    let picked = tauri::async_runtime::spawn_blocking(move || {
        app.dialog()
            .file()
            .add_filter("Well Drilling Project (.wdr)", &["wdr"])
            .blocking_pick_file()
    })
    .await
    .map_err(|e| format!("Failed opening file dialog: {e}"))?;

    let Some(file_path) = picked else {
        return Ok(None);
    };
    let raw_path = file_path
        .into_path()
        .map_err(|e| format!("Selected file path is not a local filesystem path: {e}"))?;
    let norm = authorized.authorize(&raw_path)?;
    let content = read_and_validate_wdr_file(&norm)?;
    Ok(Some(PickedWdrFile {
        path: norm.to_string_lossy().into_owned(),
        content,
    }))
}

#[tauri::command]
pub async fn pick_and_save_wdr_as(
    app: tauri::AppHandle,
    authorized: tauri::State<'_, AuthorizedPaths>,
    default_file_name: Option<String>,
    content: String,
) -> Result<Option<String>, String> {
    validate_wdr_payload(&content)?;
    let safe_name = sanitize_dialog_file_name(default_file_name);
    let picked = tauri::async_runtime::spawn_blocking(move || {
        app.dialog()
            .file()
            .set_file_name(safe_name)
            .add_filter("Well Drilling Project (.wdr)", &["wdr"])
            .blocking_save_file()
    })
    .await
    .map_err(|e| format!("Failed opening save dialog: {e}"))?;

    let Some(file_path) = picked else {
        return Ok(None);
    };
    let raw_path = file_path
        .into_path()
        .map_err(|e| format!("Selected save path is not a local filesystem path: {e}"))?;
    let norm = authorized.authorize(&raw_path)?;
    atomic_write_wdr_file(&norm, &content)?;
    let final_norm = authorized.authorize(&norm).unwrap_or(norm);
    Ok(Some(final_norm.to_string_lossy().into_owned()))
}

#[tauri::command]
pub fn save_wdr_to_path(
    authorized: tauri::State<'_, AuthorizedPaths>,
    path: String,
    content: String,
) -> Result<String, String> {
    save_wdr_to_authorized_path(&authorized, &path, &content)
}

#[tauri::command]
pub fn load_wdr_from_path(
    authorized: tauri::State<'_, AuthorizedPaths>,
    path: String,
) -> Result<String, String> {
    load_wdr_from_authorized_path(&authorized, &path)
}

#[tauri::command]
pub fn check_wdr_exists(
    app: tauri::AppHandle,
    project_id: String,
    file_path: Option<String>,
) -> bool {
    if let Some(p) = file_path {
        let trimmed = p.trim();
        if !trimmed.is_empty() {
            return normalize_wdr_path(Path::new(trimmed))
                .map(|norm| norm.is_file())
                .unwrap_or(false);
        }
    }
    match project_file_path(&app, &project_id) {
        Ok(p) => p.is_file(),
        Err(_) => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn valid_sample_wdr_json(schema_version: i64, project_id: &str, tvd_m: f64) -> String {
        let state = CampaignState {
            tvd_m,
            bit_depth_m: tvd_m,
            ..CampaignState::default()
        };
        let state_json = serde_json::to_string(&state).unwrap();
        format!(
            r#"{{
  "format": "wdr",
  "schemaVersion": {schema_version},
  "projectId": "{project_id}",
  "name": "Hassi Test Well",
  "createdAt": "2026-12-20T12:00:00.000Z",
  "updatedAt": "2026-12-20T12:00:00.000Z",
  "workspace": {{
    "activeModule": "well-drilling",
    "unitSystem": "metric"
  }},
  "well": {{
    "profileId": "hassi-messaoud-vertical",
    "targetDepthM": 3500
  }},
  "modules": {{
    "well-drilling": {{
      "campaignState": {state_json},
      "campaignLog": [],
      "hazardCount": 0,
      "mitigatedCount": 0,
      "bitSwapCount": 0,
      "targetMwSg": 1.08,
      "totalStrokes": 0,
      "autoBuildElapsedSec": 0
    }},
    "well-control": null,
    "well-completion": null,
    "well-testing": null,
    "reservoir-sim": null
  }}
}}"#
        )
    }

    #[test]
    fn sanitize_id_blocks_path_traversal_without_rewriting() {
        assert!(validate_project_id("../secret").is_err());
        assert!(validate_project_id("dir/file").is_err());
        assert!(validate_project_id("dir\\file").is_err());
        assert!(validate_project_id("bad id with spaces").is_err());
        assert!(validate_project_id("").is_err());
        assert_eq!(
            validate_project_id("seeded-hassi_2350").unwrap(),
            "seeded-hassi_2350"
        );
    }

    #[test]
    fn validate_wdr_rejects_future_schema() {
        let future = valid_sample_wdr_json(2, "future-proj-01", 50.0);
        let err = validate_wdr_payload(&future).unwrap_err();
        assert!(err.contains("future"));
    }

    #[test]
    fn validate_wdr_rejects_invalid_format() {
        let bad = valid_sample_wdr_json(1, "proj-01", 50.0).replace(r#""wdr""#, r#""other""#);
        assert!(validate_wdr_payload(&bad).is_err());
    }

    #[test]
    fn validate_wdr_rejects_missing_or_invalid_campaign_state_fields() {
        let missing_tvd = valid_sample_wdr_json(1, "proj-01", 50.0).replace(r#""tvd_m":50.0,"#, "");
        assert!(validate_wdr_payload(&missing_tvd).is_err());

        let invalid_mw =
            valid_sample_wdr_json(1, "proj-01", 50.0).replace(r#""mud_weight_sg":1.08"#, r#""mud_weight_sg":-1.0"#);
        assert!(validate_wdr_payload(&invalid_mw).is_err());

        let invalid_ts = valid_sample_wdr_json(1, "proj-01", 50.0)
            .replace("2026-12-20T12:00:00.000Z", "not-a-timestamp");
        assert!(validate_wdr_payload(&invalid_ts).is_err());
    }

    #[test]
    fn validate_wdr_accepts_strict_v1_payload() {
        let ok = valid_sample_wdr_json(1, "proj-01", 1250.0);
        assert!(validate_wdr_payload(&ok).is_ok());
    }

    #[test]
    fn atomic_write_overwrites_existing_file_twice_and_protects_future_schema() {
        let temp_dir = std::env::temp_dir().join(format!(
            "wdr_atomic_test_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(&temp_dir).unwrap();
        let target = temp_dir.join("test_well.wdr");

        let first = valid_sample_wdr_json(1, "proj-01", 500.0);
        validate_wdr_payload(&first).unwrap();
        atomic_write_wdr_file(&target, &first).unwrap();
        assert!(read_and_validate_wdr_file(&target).unwrap().contains("500.0"));

        let second = valid_sample_wdr_json(1, "proj-01", 1500.0);
        validate_wdr_payload(&second).unwrap();
        atomic_write_wdr_file(&target, &second).unwrap();
        assert!(read_and_validate_wdr_file(&target).unwrap().contains("1500.0"));

        // Write a future schema v2 file directly and verify atomic_write_wdr_file refuses to overwrite it
        let future = valid_sample_wdr_json(2, "proj-01", 1500.0);
        fs::write(&target, future.as_bytes()).unwrap();
        let err = atomic_write_wdr_file(&target, &second).unwrap_err();
        assert!(err.contains("future schemaVersion"));

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn normalize_wdr_path_rejects_traversal_relative_and_non_wdr_extensions() {
        let temp_dir = std::env::temp_dir().join(format!(
            "wdr_norm_test_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(&temp_dir).unwrap();

        // Relative paths
        assert!(normalize_wdr_path(Path::new("project.wdr")).is_err());
        assert!(normalize_wdr_path(Path::new("sub/project.wdr")).is_err());

        // Traversal attempts
        let traversal = temp_dir.join("..").join("escape.wdr");
        assert!(normalize_wdr_path(&traversal).is_err());

        // Non-.wdr extensions
        assert!(normalize_wdr_path(&temp_dir.join("project.json")).is_err());
        assert!(normalize_wdr_path(&temp_dir.join("secret.txt")).is_err());
        assert!(normalize_wdr_path(&temp_dir.join("noext")).is_err());
        assert!(normalize_wdr_path(&temp_dir.join("project.wdr.bak")).is_err());

        // Valid .wdr and case-insensitive .WDR
        assert!(normalize_wdr_path(&temp_dir.join("valid.wdr")).is_ok());
        assert!(normalize_wdr_path(&temp_dir.join("VALID.WDR")).is_ok());

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn authorized_paths_rejects_unauthorized_and_allows_authorized_wdr() {
        let temp_dir = std::env::temp_dir().join(format!(
            "wdr_auth_test_{}",
            std::process::id()
        ));
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(&temp_dir).unwrap();

        let target = temp_dir.join("authorized_well.wdr");
        let target_str = target.to_string_lossy().into_owned();
        let payload = valid_sample_wdr_json(1, "auth-proj-01", 900.0);

        let auth = AuthorizedPaths::default();

        // Unauthorized save and load must be rejected
        let save_err = save_wdr_to_authorized_path(&auth, &target_str, &payload).unwrap_err();
        assert!(save_err.contains("Unauthorized"));

        fs::write(&target, payload.as_bytes()).unwrap();
        let load_err = load_wdr_from_authorized_path(&auth, &target_str).unwrap_err();
        assert!(load_err.contains("Unauthorized"));

        // Authorize via AuthorizedPaths and verify save + load succeed
        let norm = auth.authorize(&target).unwrap();
        let saved = save_wdr_to_authorized_path(&auth, &norm.to_string_lossy(), &payload).unwrap();
        assert!(saved.ends_with("authorized_well.wdr"));
        let loaded = load_wdr_from_authorized_path(&auth, &target_str).unwrap();
        assert!(loaded.contains("auth-proj-01"));

        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn validate_wdr_accepts_populated_well_completion_and_rejects_invalid() {
        use crate::physics::completion::{
            init_completion_state, CompletionScenarioId, CompletionSlotType, CompletionStringItem,
        };

        let mut comp = init_completion_state(CompletionScenarioId::NaturalFlow, None);
        comp.string_items.push(CompletionStringItem {
            id: "wh-1".to_string(),
            slot: CompletionSlotType::WellheadTree,
            model_key: "xmas_tree".to_string(),
            variant: None,
            depth_m: 0.0,
            od_mm: 346.0,
        });
        let comp_json = serde_json::to_string(&comp).unwrap();

        let base = valid_sample_wdr_json(1, "comp-proj-01", 3500.0);
        let populated = base.replace(
            r#""well-completion": null"#,
            &format!(
                r#""well-completion": {{ "completionState": {comp_json}, "lastOutput": null, "importedFromDrilling": true }}"#
            ),
        );
        assert!(validate_wdr_payload(&populated).is_ok());

        let invalid_choke = populated.replace(r#""choke_opening_pct":50.0"#, r#""choke_opening_pct":150.0"#);
        assert!(validate_wdr_payload(&invalid_choke).is_err());
    }

    #[test]
    fn round_trips_well_completion_active_module_with_multi_spm_and_xn_nipples() {
        use crate::physics::completion::{
            init_completion_state, CompletionPhase, CompletionScenarioId, CompletionSlotType,
            CompletionStringItem,
        };

        let mut comp = init_completion_state(CompletionScenarioId::GasLift, None);
        comp.phase = CompletionPhase::PackerSet;
        comp.selected_tubing_size = Some("3-1/2\"".to_string());
        comp.packer_set = true;
        comp.string_items = vec![
            CompletionStringItem {
                id: "wh-tree-1".to_string(),
                slot: CompletionSlotType::WellheadTree,
                model_key: "xmas_tree".to_string(),
                variant: None,
                depth_m: 0.0,
                od_mm: 346.0,
            },
            CompletionStringItem {
                id: "scssv-1".to_string(),
                slot: CompletionSlotType::SafetyValve,
                model_key: "scssv_valve".to_string(),
                variant: None,
                depth_m: 120.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "spm-1".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "spm_gas_lift".to_string(),
                variant: None,
                depth_m: 1100.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "spm-2".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "spm_gas_lift".to_string(),
                variant: None,
                depth_m: 1850.0,
                od_mm: 114.3,
            },
            CompletionStringItem {
                id: "nipple-x".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "landing_nipple".to_string(),
                variant: Some("X".to_string()),
                depth_m: 2600.0,
                od_mm: 105.0,
            },
            CompletionStringItem {
                id: "pkr-1".to_string(),
                slot: CompletionSlotType::Packer,
                model_key: "permanent_packer".to_string(),
                variant: None,
                depth_m: 2950.0,
                od_mm: 142.0,
            },
            CompletionStringItem {
                id: "nipple-xn".to_string(),
                slot: CompletionSlotType::DownholeAccessory,
                model_key: "landing_nipple".to_string(),
                variant: Some("XN".to_string()),
                depth_m: 3020.0,
                od_mm: 105.0,
            },
            CompletionStringItem {
                id: "shoe-1".to_string(),
                slot: CompletionSlotType::LowerCompletion,
                model_key: "mule_shoe".to_string(),
                variant: None,
                depth_m: 3150.0,
                od_mm: 102.0,
            },
        ];

        let comp_json = serde_json::to_string(&comp).unwrap();
        let base = valid_sample_wdr_json(1, "comp-multi-spm-01", 3200.0)
            .replace(r#""activeModule": "well-drilling""#, r#""activeModule": "well-completion""#)
            .replace(
                r#""well-completion": null"#,
                &format!(
                    r#""well-completion": {{ "completionState": {comp_json}, "lastOutput": null, "importedFromDrilling": false }}"#
                ),
            );

        assert!(validate_wdr_payload(&base).is_ok());

        let temp_dir = std::env::temp_dir().join(format!(
            "wdr_comp_roundtrip_{}_{:?}",
            std::process::id(),
            std::thread::current().id()
        ));
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(&temp_dir).unwrap();
        let target = temp_dir.join("completion_multi_spm.wdr");

        atomic_write_wdr_file(&target, &base).unwrap();
        let loaded = read_and_validate_wdr_file(&target).unwrap();
        let parsed: WdrProjectFile = serde_json::from_str(&loaded).unwrap();
        let restored = parsed.modules.well_completion.unwrap().completion_state;
        assert_eq!(restored.phase, CompletionPhase::PackerSet);
        assert_eq!(restored.selected_tubing_size.as_deref(), Some("3-1/2\""));
        assert_eq!(restored.string_items.len(), 8);
        assert_eq!(restored.string_items[2].id, "spm-1");
        assert_eq!(restored.string_items[3].id, "spm-2");
        assert_eq!(restored.string_items[4].variant.as_deref(), Some("X"));
        assert_eq!(restored.string_items[6].variant.as_deref(), Some("XN"));

        let _ = fs::remove_dir_all(&temp_dir);
    }
}
