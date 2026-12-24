pub mod validation;

#[cfg(test)]
mod tests;

use crate::physics::campaign::{CampaignState, KillSheetResult};
use crate::physics::completion::{CompletionState, CompletionStepOutput};
use crate::physics::pvt::PvtFluidModel;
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

pub use validation::{validate_project_id, validate_wdr_payload};

pub const CURRENT_WDR_SCHEMA_VERSION: i64 = 1;
pub const MAX_WDR_FILE_BYTES: usize = 5 * 1024 * 1024; // 5 MB
const MAX_CAMPAIGN_LOG_ENTRIES: usize = 2000;
const PROJECTS_DIR_NAME: &str = "projects";

#[derive(Debug, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub(crate) enum ActiveWorkspaceModule {
    WellDrilling,
    WellControl,
    WellCompletion,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
pub(crate) enum UnitSystem {
    Metric,
    UsOilfield,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
pub(crate) enum WellControlScenario {
    GuidedDriller,
    GuidedSwab,
    GuidedLot,
    FreeWc,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
pub(crate) enum CampaignLogKind {
    Milestone,
    Hazard,
    Mitigation,
    Blowout,
    Complete,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CampaignLogEntry {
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
pub(crate) struct WellDrillingPayload {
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
pub(crate) struct WellControlPayload {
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
pub(crate) struct WellCompletionPayload {
    completion_state: CompletionState,
    #[allow(dead_code)]
    last_output: Option<CompletionStepOutput>,
    #[allow(dead_code)]
    imported_from_drilling: bool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct WorkspaceMeta {
    #[allow(dead_code)]
    active_module: ActiveWorkspaceModule,
    #[allow(dead_code)]
    unit_system: UnitSystem,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct WellMeta {
    profile_id: String,
    target_depth_m: f64,
}

#[derive(Debug, Deserialize)]
pub(crate) struct WorkspaceModules {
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
pub(crate) struct WdrProjectFile {
    format: String,
    schema_version: i64,
    project_id: String,
    name: String,
    created_at: String,
    updated_at: String,
    #[allow(dead_code)]
    workspace: WorkspaceMeta,
    well: WellMeta,
    #[serde(default)]
    pvt_fluid: Option<PvtFluidModel>,
    modules: WorkspaceModules,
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
            return Err(format!("Failed finalizing .wdr file: {e}"))?;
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

pub(crate) fn read_and_validate_wdr_file(target: &Path) -> Result<String, String> {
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
/// via native OS Open/Save-As dialogs or OS file-association launch.
#[derive(Default)]
pub struct AuthorizedPaths(pub Mutex<HashSet<PathBuf>>);

/// Holds an OS-launched `.wdr` file path until the frontend consumes it on mount.
#[derive(Default)]
pub struct StartupFileState(pub Mutex<Option<String>>);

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

/// Extracts the first valid `.wdr` file path from CLI arguments (skipping argv[0]
/// and flags, and stripping surrounding quotes on Windows/Linux).
pub fn extract_startup_wdr_arg<I, S>(args: I) -> Option<PathBuf>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    for raw in args.into_iter().skip(1) {
        let trimmed = raw
            .as_ref()
            .trim()
            .trim_matches('"')
            .trim_matches('\'')
            .trim();
        if trimmed.is_empty() || trimmed.starts_with('-') {
            continue;
        }
        let candidate = PathBuf::from(trimmed);
        let has_wdr_ext = candidate
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("wdr"))
            .unwrap_or(false);
        if !has_wdr_ext {
            continue;
        }
        let resolved = if candidate.is_absolute() {
            candidate
        } else if let Ok(cwd) = std::env::current_dir() {
            cwd.join(candidate)
        } else {
            continue;
        };
        return Some(resolved);
    }
    None
}

/// Authorizes a startup `.wdr` path (if valid & canonical) and stores it in `StartupFileState`.
pub fn register_startup_wdr_path<I, S>(
    args: I,
    authorized: &AuthorizedPaths,
    startup_state: &StartupFileState,
) where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let Some(candidate) = extract_startup_wdr_arg(args) else {
        return;
    };
    if !candidate.is_file() {
        return;
    }
    if let Ok(canon) = authorized.authorize(&candidate) {
        if let Ok(mut guard) = startup_state.0.lock() {
            *guard = Some(canon.to_string_lossy().into_owned());
        }
    }
}

#[tauri::command]
pub fn take_startup_wdr_path(startup_state: tauri::State<'_, StartupFileState>) -> Option<String> {
    startup_state.0.lock().ok().and_then(|mut guard| guard.take())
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
