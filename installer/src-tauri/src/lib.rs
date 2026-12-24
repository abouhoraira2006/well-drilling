use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::io::Write;
use std::path::PathBuf;
use std::process::Command;
use tauri::{AppHandle, Emitter, Manager};

const LATEST_JSON_URL: &str =
    "https://github.com/abouhoraira2006/petrosim-lab/releases/latest/download/latest.json";

#[cfg(has_offline_payload)]
const EMBEDDED_PAYLOAD: &[u8] = include_bytes!("../offline_payload.exe");

#[derive(Debug, Deserialize)]
struct LatestPlatform {
    url: String,
}

#[derive(Debug, Deserialize)]
struct LatestManifest {
    version: String,
    #[serde(default)]
    notes: String,
    #[serde(default)]
    pub_date: String,
    platforms: HashMap<String, LatestPlatform>,
}

#[derive(Debug, Serialize)]
pub struct ReleaseInfo {
    pub version: String,
    pub notes: String,
    pub pub_date: String,
    pub download_url: String,
}

#[derive(Debug, Clone, Serialize)]
struct ProgressPayload {
    stage: String,
    downloaded: u64,
    total: u64,
    pct: u8,
}

#[tauri::command]
async fn fetch_latest_release() -> Result<ReleaseInfo, String> {
    let client = reqwest::Client::builder()
        .user_agent("PetroSim-Lab-Smart-Installer/0.1")
        .build()
        .map_err(|e| e.to_string())?;

    let manifest: LatestManifest = client
        .get(LATEST_JSON_URL)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;

    let win = manifest
        .platforms
        .get("windows-x86_64")
        .or_else(|| manifest.platforms.get("windows-x86_64-nsis"))
        .ok_or_else(|| "Windows x64 installer URL not found in latest.json".to_string())?;

    Ok(ReleaseInfo {
        version: manifest.version,
        notes: manifest.notes,
        pub_date: manifest.pub_date,
        download_url: win.url.clone(),
    })
}

#[tauri::command]
fn check_offline_payload(app: AppHandle) -> Option<String> {
    #[cfg(has_offline_payload)]
    {
        let _ = app;
        return Some("__EMBEDDED__".to_string());
    }

    #[cfg(not(has_offline_payload))]
    {
        let mut candidates: Vec<PathBuf> = Vec::new();
        if let Ok(res_dir) = app.path().resource_dir() {
            candidates.push(res_dir.join("PetroSim-Lab-Offline-Payload.exe"));
            candidates.push(res_dir.join("Well-Drilling-Offline-Payload.exe"));
        }
        if let Ok(exe_path) = std::env::current_exe() {
            if let Some(exe_dir) = exe_path.parent() {
                candidates.push(exe_dir.join("PetroSim-Lab-Offline-Payload.exe"));
                candidates.push(exe_dir.join("Well-Drilling-Offline-Payload.exe"));
                if let Ok(entries) = std::fs::read_dir(exe_dir) {
                    for entry in entries.flatten() {
                        let p = entry.path();
                        if let Some(name) = p.file_name().and_then(|n| n.to_str()) {
                            if (name.starts_with("PetroSim Lab_")
                                || name.starts_with("PetroSim-Lab_")
                                || name.starts_with("Well-Drilling_"))
                                && name.ends_with("-setup.exe")
                            {
                                candidates.push(p);
                            }
                        }
                    }
                }
            }
        }
        candidates
            .into_iter()
            .find(|p| p.exists())
            .map(|p| p.to_string_lossy().to_string())
    }
}

#[tauri::command]
async fn run_smart_install(
    app: AppHandle,
    download_url: Option<String>,
    per_machine: bool,
    offline_path: Option<String>,
) -> Result<(), String> {
    let scope_flag = if per_machine { "/ALLUSERS" } else { "/CURRENTUSER" };

    if let Some(local_path) = offline_path {
        let _ = app.emit(
            "installer://progress",
            ProgressPayload {
                stage: "installing".to_string(),
                downloaded: 0,
                total: 0,
                pct: 60,
            },
        );

        #[cfg(has_offline_payload)]
        if local_path == "__EMBEDDED__" {
            let temp_offline = std::env::temp_dir().join("PetroSim-Lab-Offline-Payload.exe");
            std::fs::write(&temp_offline, EMBEDDED_PAYLOAD)
                .map_err(|e| format!("Failed to extract embedded offline installer: {e}"))?;
            let res = run_installer_process(&temp_offline, &["/S", scope_flag], per_machine);
            let _ = std::fs::remove_file(&temp_offline);
            res?;
            let _ = app.emit(
                "installer://progress",
                ProgressPayload {
                    stage: "done".to_string(),
                    downloaded: 0,
                    total: 0,
                    pct: 100,
                },
            );
            return Ok(());
        }

        let local_exe = PathBuf::from(&local_path);
        if !local_exe.exists() {
            return Err("Offline installer payload was not found.".to_string());
        }
        run_installer_process(&local_exe, &["/S", scope_flag], per_machine)?;
        let _ = app.emit(
            "installer://progress",
            ProgressPayload {
                stage: "done".to_string(),
                downloaded: 0,
                total: 0,
                pct: 100,
            },
        );
        return Ok(());
    }

    let url = download_url.ok_or_else(|| "Missing download URL".to_string())?;
    let client = reqwest::Client::builder()
        .user_agent("PetroSim-Lab-Smart-Installer/0.1")
        .build()
        .map_err(|e| e.to_string())?;

    let mut res = client
        .get(&url)
        .send()
        .await
        .map_err(|e| e.to_string())?
        .error_for_status()
        .map_err(|e| e.to_string())?;

    let total = res.content_length().unwrap_or(0);
    let temp_exe = std::env::temp_dir().join("PetroSim-Lab-SmartSetup-Payload.exe");
    let mut file = std::fs::File::create(&temp_exe).map_err(|e| e.to_string())?;

    let mut downloaded: u64 = 0;
    while let Some(chunk) = res.chunk().await.map_err(|e| e.to_string())? {
        file.write_all(&chunk).map_err(|e| e.to_string())?;
        downloaded += chunk.len() as u64;
        let pct = if total > 0 {
            ((downloaded * 100) / total).min(100) as u8
        } else {
            0
        };
        let _ = app.emit(
            "installer://progress",
            ProgressPayload {
                stage: "downloading".to_string(),
                downloaded,
                total,
                pct,
            },
        );
    }
    file.flush().map_err(|e| e.to_string())?;
    drop(file);

    let _ = app.emit(
        "installer://progress",
        ProgressPayload {
            stage: "installing".to_string(),
            downloaded,
            total,
            pct: 100,
        },
    );

    // Run official NSIS installer silently (/S) with per-user or per-machine scope
    let install_res = run_installer_process(&temp_exe, &["/S", scope_flag], per_machine);
    let _ = std::fs::remove_file(&temp_exe);
    install_res?;

    let _ = app.emit(
        "installer://progress",
        ProgressPayload {
            stage: "done".to_string(),
            downloaded,
            total,
            pct: 100,
        },
    );

    Ok(())
}

#[tauri::command]
fn get_installer_mode() -> String {
    if std::env::args().any(|a| a == "--uninstall" || a == "/uninstall") {
        "uninstall".to_string()
    } else {
        "install".to_string()
    }
}

#[tauri::command]
fn check_installed_app() -> bool {
    find_install_dirs().into_iter().any(|d| {
        d.join("PetroSim Lab.exe").exists()
            || d.join("Well-Drilling.exe").exists()
            || d.join("uninstall.exe").exists()
    })
}

fn find_install_dirs() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    if let Ok(local_app) = std::env::var("LOCALAPPDATA") {
        let base = PathBuf::from(local_app);
        dirs.push(base.join("PetroSim Lab"));
        dirs.push(base.join("Well-Drilling"));
    }
    if let Ok(prog_files) = std::env::var("ProgramFiles") {
        let base = PathBuf::from(prog_files);
        dirs.push(base.join("PetroSim Lab"));
        dirs.push(base.join("Well-Drilling"));
    }
    dirs
}

/// Runs an installer/uninstaller executable via Windows ShellExecute (`Start-Process`)
/// so UAC elevation (`os error 740`) is handled cleanly by Windows instead of failing `CreateProcess`.
fn run_installer_process(exe: &PathBuf, args: &[&str], elevate: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let exe_escaped = exe.to_string_lossy().replace('\'', "''");
        let args_escaped = args
            .iter()
            .map(|a| format!("'{}'", a.replace('\'', "''")))
            .collect::<Vec<_>>()
            .join(", ");
        let verb = if elevate { " -Verb RunAs" } else { "" };
        let ps_cmd = format!(
            "$p = Start-Process -FilePath '{exe_escaped}' -ArgumentList @({args_escaped}){verb} -Wait -PassThru; exit $p.ExitCode"
        );
        let status = Command::new("powershell.exe")
            .args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", &ps_cmd])
            .status()
            .map_err(|e| format!("Failed to launch Windows ShellExecute: {e}"))?;
        if !status.success() {
            return Err(format!("Installer exited with status: {status}"));
        }
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = elevate;
        let status = Command::new(exe)
            .args(args)
            .status()
            .map_err(|e| format!("Failed to launch installer: {e}"))?;
        if !status.success() {
            return Err(format!("Installer exited with status: {status}"));
        }
        Ok(())
    }
}

#[tauri::command]
async fn run_smart_uninstall(app: AppHandle, delete_data: bool) -> Result<(), String> {
    let _ = app.emit(
        "installer://progress",
        ProgressPayload {
            stage: "uninstalling".to_string(),
            downloaded: 0,
            total: 0,
            pct: 25,
        },
    );

    let uninstaller = find_install_dirs()
        .into_iter()
        .map(|d| d.join("uninstall.exe"))
        .find(|p| p.exists());

    if let Some(uninst_path) = uninstaller {
        run_installer_process(&uninst_path, &["/S"], false)?;
    } else {
        return Err("PetroSim Lab is not currently installed on this system.".to_string());
    }

    let _ = app.emit(
        "installer://progress",
        ProgressPayload {
            stage: "uninstalling".to_string(),
            downloaded: 0,
            total: 0,
            pct: 75,
        },
    );

    if delete_data {
        let mut data_dirs = Vec::new();
        if let Ok(appdata) = std::env::var("APPDATA") {
            data_dirs.push(PathBuf::from(appdata).join("com.well.drilling.sim"));
        }
        if let Ok(local_app) = std::env::var("LOCALAPPDATA") {
            let base = PathBuf::from(local_app);
            data_dirs.push(base.join("com.well.drilling.sim"));
            data_dirs.push(base.join("PetroSim Lab"));
            data_dirs.push(base.join("Well-Drilling"));
        }
        for dir in data_dirs {
            if dir.exists() {
                let _ = std::fs::remove_dir_all(&dir);
            }
        }
    }

    let _ = app.emit(
        "installer://progress",
        ProgressPayload {
            stage: "done".to_string(),
            downloaded: 0,
            total: 0,
            pct: 100,
        },
    );

    Ok(())
}

#[tauri::command]
fn launch_installed_app() -> Result<(), String> {
    for dir in find_install_dirs() {
        for exe_name in ["PetroSim Lab.exe", "Well-Drilling.exe"] {
            let path = dir.join(exe_name);
            if path.exists() {
                Command::new(&path)
                    .spawn()
                    .map_err(|e| format!("Failed to launch app: {e}"))?;
                return Ok(());
            }
        }
    }

    Err("Installed PetroSim Lab executable was not found in standard directories.".to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_installer_mode,
            check_installed_app,
            check_offline_payload,
            fetch_latest_release,
            run_smart_install,
            run_smart_uninstall,
            launch_installed_app
        ])
        .run(tauri::generate_context!())
        .expect("error while running smart installer");
}
