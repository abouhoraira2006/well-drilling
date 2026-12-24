use tauri::Manager;

pub mod physics;
pub mod workspace;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let authorized = app.state::<workspace::AuthorizedPaths>();
            let startup_state = app.state::<workspace::StartupFileState>();
            workspace::register_startup_wdr_path(std::env::args(), &authorized, &startup_state);

            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_zoom(1.0);
                let _ = window.with_webview(|platform_webview| {
                    #[cfg(target_os = "linux")]
                    {
                        use gtk::prelude::WidgetExt;
                        use webkit2gtk::WebViewExt;

                        let webview = platform_webview.inner();
                        webview.set_zoom_level(1.0);
                        webview.connect_event(|_, event| {
                            if event.event_type() == gdk::EventType::TouchpadPinch {
                                return glib::Propagation::Stop;
                            }
                            glib::Propagation::Proceed
                        });
                        webview.connect_zoom_level_notify(|wv| {
                            if (wv.zoom_level() - 1.0).abs() > 1e-6 {
                                wv.set_zoom_level(1.0);
                            }
                        });
                    }

                    #[cfg(target_os = "windows")]
                    {
                        use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Settings5;
                        use windows_core::Interface;

                        unsafe {
                            if let Ok(core) = platform_webview.controller().CoreWebView2() {
                                if let Ok(settings) = core.Settings() {
                                    let _ = settings.SetIsZoomControlEnabled(false);
                                    if let Ok(settings5) = settings.cast::<ICoreWebView2Settings5>()
                                    {
                                        let _ = settings5.SetIsPinchZoomEnabled(false);
                                    }
                                }
                            }
                        }
                    }

                    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
                    let _ = platform_webview;
                });
            }
            Ok(())
        })
        .manage(workspace::AuthorizedPaths::default())
        .manage(workspace::StartupFileState::default())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            physics::simulate_drilling_telemetry,
            physics::geology::get_formations,
            physics::geology::get_casing_program,
            physics::geology::get_formation_at_depth,
            physics::geology::check_well_control,
            physics::geology::get_pressure_window_profile,
            physics::geology::calculate_kill_mud_weight,
            physics::hydraulics::calculate_hydraulics,
            physics::rheology::calculate_rheology,
            physics::drilling::calculate_drilling_mechanics,
            physics::equipment::get_all_equipment,
            physics::equipment::get_equipment_by_id,
            physics::equipment::get_equipment_by_category,
            physics::campaign::init_campaign_state,
            physics::campaign::step_campaign_tick,
            physics::campaign::run_lot_step,
            physics::campaign::trigger_campaign_event,
            physics::campaign::replace_bit_or_pipe,
            physics::campaign::reset_campaign_to_safe,
            physics::campaign::calculate_kill_sheet,
            physics::completion::init_completion_state,
            physics::completion::validate_completion_string,
            physics::completion::trigger_completion_event,
            physics::completion::step_completion_tick,
            physics::pvt::evaluate_pvt_point,
            physics::pvt::generate_pvt_table,
            physics::pvt::get_pvt_presets,
            workspace::save_wdr_project,
            workspace::load_wdr_project,
            workspace::delete_wdr_project,
            workspace::pick_and_open_wdr,
            workspace::pick_and_save_wdr_as,
            workspace::save_wdr_to_path,
            workspace::load_wdr_from_path,
            workspace::check_wdr_exists,
            workspace::take_startup_wdr_path,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
