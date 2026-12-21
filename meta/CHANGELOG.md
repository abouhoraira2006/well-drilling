# Changelog

All notable changes to the **Well Drilling & Petroleum Engineering Simulator** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!--
TEMPLATE FOR FUTURE RELEASES:
## [X.Y.Z] - YYYY-MM-DD
### Added
- ...
### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- ...
### Fixed
- ...
-->

## [Unreleased]

## [0.4.0] - 2026-12-21

### Added
- **Windows CI Verification Workflow (`.github/workflows/ci.yml`):** Added a lightweight `windows-latest` GitHub Actions workflow triggered on `push` (`main`), `pull_request`, and `workflow_dispatch` running `bun install --frozen-lockfile`, `bun run check` (including `#[cfg(windows)]` `.wdr` atomic replace tests), and `bun run build`.
- **Non-Destructive `2D | 3D` View Switcher & Live Wellbore SVG Schematic (`App.vue`, `RigSite3DView.vue`, `WellboreSchematic2D.vue`, `src/utils/wellboreSchematic.ts`):** Added a per-module `2D | 3D` toggle (`wd_viewport_mode_by_module`) in the workspace subtab bar and fullscreen docks that unmounts/suspends WebGL in `2D` mode without resetting, pausing, or advancing simulation state. Built a data-driven SVG wellbore schematic synced with Hassi Messaoud formations, casing shoes, cement sheath, drillstring/bit depth, mud weight, and active hazards (`kick`, `salt_creep`, `lost_circulation`, `pack_off`, `pipe_washout`) with `ar`/`en`/`fr`, Metric/API units, Dark/Light tokens, and print/PDF styling.
- **Versioned `.wdr` Workspace Persistence (`schemaVersion: 1`):** Added `src/types/workspace.ts`, `src/core/workspaceStorage.ts`, `src-tauri/src/workspace.rs`, and `src/components/SaveProjectModal.vue` with create, save (`Ctrl+S`), save-as (`Ctrl+Shift+S` + portable `.wdr` export), open `.wdr`, dirty-state indicator (`•`), strict schema/payload validation rejecting malformed and future-version files without silent overwrite, and one seeded example project (*Hassi Messaoud — Pre-Trias Salt 2,350 m*).
- **Live Recent & Saved Campaigns (`HomeHub.vue`):** Wired the Recent & Saved Campaigns table with reopen, remove-from-recent, `Open .wdr File`, depth/target display in active units, and clean empty state.
- **Explicit GPU Disposal Helper (`src/three/models/shared.ts`):** Added `disposeObject3D(root, sharedMaterials)` to dispose scene-owned geometries, materials, and material textures on teardown and model swaps while preserving shared materials.
- **Deterministic Rust Physics Substepping (`src-tauri/src/physics/campaign.rs`):** Subdivided large `dt_sec` intervals using `MAX_PHYSICS_SUBSTEP_SEC = 30.0` with early stop on blocking/terminal transitions (`Blowout`, `KickShutIn`, `CasingAndCementing`, `Connection`, `stuck_pipe_active`, `kick_active`).
- **Native Save/Open Location Dialogs & Windows-Safe Atomic Replace (`tauri-plugin-dialog`, `src-tauri/src/workspace.rs`, `src/core/physicsBridge.ts`):** Added native OS file pickers for **Save As** and **Open .wdr** to target any folder on disk, quick **Save (`Ctrl+S`)** back to the currently open file path, and Windows/POSIX-safe same-directory temp write + `sync_all()` + atomic replacement refusing to overwrite `schemaVersion > 1`.
- **Deep Rust + Frontend `.wdr` Validation & 5 MB Bounded Imports (`src-tauri/src/workspace.rs`, `src/core/workspaceStorage.ts`):** Added strict `serde` deserialization against `CampaignState`, physical-range and bounded-length checks, strict `projectId` validation without silent rewriting, UTC timestamp validation, and a `5 MB` max file size limit before parsing.
- **Authoritative Storage, Canonical Dirty State & HomeHub UX (`src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):** Removed full-payload `localStorage` duplication in Tauri runtime, derived dirty state from canonical key-sorted payload serialization, made the built-in *Pre-Trias Salt* example **Copy-on-Open** with a permanent launcher button, separated **Remove from Recent** from **Delete Project File** (with confirmation), added backing-file existence checks, and converted HomeHub tiles/rows to accessible semantic `<button>` controls.
- **2D Schematic Honesty Badge & Repo Hygiene (`WellboreSchematic2D.vue`, `Docs/`, `src/assets/`):** Added a localized `"Schematic — Not to Scale"` badge, documented the intentional substep early-stop training boundary in `Docs/PROJECT_ARCHITECTURE.md`, and removed completed temporary docs and unused template/image assets.
- **Localization, Tests & Benchmark Template:** Added `ar`/`en`/`fr` parity keys for workspace and `2D | 3D` viewport actions/errors, Vitest + Rust unit tests (`src/__tests__/workspace.test.ts`, `src/__tests__/viewport.test.ts`, `src-tauri/src/workspace.rs`, substepping tests in `src-tauri/src/physics/campaign.rs`), and the manual performance benchmark matrix (`Docs/PERFORMANCE_BENCHMARK.md`, local).

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- **On-Demand WebGL Rendering & Pause Freeze (`RigScene.ts`, `BitCamScene.ts`, `EquipSideCamScene.ts`, `LeftAnalyticsPanel.vue`):** Stopped continuous `requestAnimationFrame` loops while paused (`isRunning === false`) with no active camera motion/transition; suspended rendering when `document.hidden`, zero-sized, or when the Equipment Cam tab is inactive; and tied `EquipSideCamScene` animations strictly to simulation `dt`.
- **Semantic Action & SVG Theme Tokens (`src/styles/tokens.css`, `DrillersControlBar.vue`, `GuidedFooter.vue`, `RigSite3DView.vue`):** Replaced hardcoded safe/danger/alert/SVG colors with semantic Dark Industrial and Light Lab tokens, improved HUD legibility, and preserved fullscreen state across `2D | 3D` toggles.
- **Compact Dev Rust Builds (`src-tauri/Cargo.toml`):** Disabled debug symbols for external dependencies under `[profile.dev.package."*"]` to keep local dev builds compact.

## [0.3.1] - 2026-12-19

### Added
- **Interactive Procedure Playbook & Guided Highlighting (`playbookEngine.ts`, `LeftAnalyticsPanel.vue`, `DrillersControlBar.vue`):** Physics-driven step-by-step playbook with dynamic recovery targets (`Kill MW`, `BHP vs Pp`, `SICP vs MAASP`) and optional glowing control highlights (`highlightGuidedControls`).
- **End-of-Well Campaign Report (`CampaignReportModal.vue`):** Chronological well campaign log (formations, casing/cementing, bit swaps, hazards, mitigations, and final result) with Print/PDF and CSV export.
- **Auto-Mitigate Hazards Toggle (`SettingsView.vue`, `sim3dStore.ts`):** Configurable `autoMitigateHazards` setting (default OFF for strict realistic mode; ON for ~3.5s alert + automatic mitigation during Auto-Build) plus non-blocking 3D hazard alerts (`RigSite3DView.vue`).
- **Live 3D Equipment Camera & Restart from Scratch (`EquipSideCamScene.ts`, `DrillersControlBar.vue`):** Real-time 3D equipment side camera (`Top Drive`, `Tricone Bit`, `BOP Stack`, `Mud Pumps`) with animated BOP rams and mud flow, plus a `From Zero` campaign restart button and manual `BOP` / `Pump Kill Mud` access in Drilling mode.
- **Custom Petroleum Technical SVG Library (`PetroleumIcon.vue`):** Dedicated oilfield SVG icons for equipment, drilling, and UI chrome across `ar`/`en`/`fr`.

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- **Instant-Boot Performance Architecture (`vite.config.ts`, `App.vue`, `AppUpdater.vue`):** Lazy-loaded heavy views/modals via `defineAsyncComponent`, isolated `vendor-three`, `vendor-markdown`, `vendor-i18n`, and `vendor-icons` chunks, and deferred startup IPC/markdown loading.
- **Native Desktop UI Overhaul (`tokens.css`, `theme.css`, `HomeHub.vue`, `SettingsView.vue`, `KpiStrip.vue`):** Neutral Carbon/Graphite & Light Lab palette, edge-to-edge Premiere/Blender/Cursor launcher with `24px` desktop status bar, docked Preferences window with search & font scaling, and flat `1px`-divided live telemetry strip.
- **3D Equipment & Camera Realism (`drillBit.ts`, `bopStack.ts`, `mudSystem.ts`, `rigFloor.ts`, `BitCamScene.ts`, `RigScene.ts`):** Upgraded 3-cone Tricone Bit, API bolted-flange BOP stack, triplex mud pumps, shale shakers, ribbed mud pits, Top Drive, fullscreen `BIT CAM` with mud/cuttings particles, and unobstructed `BIT` camera framing.
- **Adaptive Well Control Pacing & Resizable Dock (`sim3dStore.ts`, `App.vue`):** Automatic slowdown during critical open-kick decisions and faster circulation, `Slow` / `Normal` IWCF speed toggle, and flicker-free draggable side-panel splitter.

## [0.2.26] - 2026-12-18

### Added
- **Single-File Embedded Offline Smart Installer (`installer/`):** Embedded the NSIS setup payload (`include_bytes!`) at build time in CI so `Well-Drilling-Smart-Installer_<version>_x64.exe` works seamlessly both online (fetching latest) and 100% offline on air-gapped lab PCs.
- **Redesigned Driller Gauge Controls (`DrillersControlBar.vue`):** Upgraded `MW`, `SPM`, `WOB`, `RPM`, and `Tripping` controls with high-contrast value badges and `−` / `+` fine-adjustment buttons.

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- **Fast-Only Drilling Playback (`DrillersControlBar.vue`, `RigSite3DView.vue`):** Removed slow real-time manual playback in Drilling mode in favor of the fast Auto-Build speeds (`5m`, `3m`, `75s`), and wired the 3D Fullscreen Play/Pause button to `toggleAutoBuild()`.

### Fixed
- **Windows UAC Elevation (`os error 740`) in Smart Installer (`installer/src-tauri/src/lib.rs`):** Switched installer/uninstaller process execution to Windows `ShellExecute` (`Start-Process -Wait`) so UAC elevation prompts work cleanly across all Windows configurations.

## [0.2.25] - 2026-12-18

### Fixed
- **Light Lab Theme Contrast & Surface Consistency (`SettingsView.vue`, `CustomSelect.vue`, `AppUpdater.vue`, `DrillersControlBar.vue`):** Replaced remaining hardcoded dark-mode backgrounds and light text colors with semantic theme tokens so Light Lab mode renders with crisp, legible contrast across all settings panels, dropdowns, and modals.
- **Smart Installer CI Build Flag (`.github/workflows/release.yml`):** Removed extra `--` before `--no-bundle` in `bun run tauri build --no-bundle` so Cargo no longer rejects `--no-bundle` during Windows release builds.

## [0.2.24] - 2026-12-18

### Added
- **Light Lab Theme (`tokens.css`, `SettingsView.vue`):** Enabled a full `Light Lab` theme alongside `Dark Industrial`, persisted in `localStorage` and synced across UI surfaces.
- **US Oilfield / API Units (`src/utils/units.ts`, `SettingsView.vue`):** Added live unit conversion between **Metric / Oilfield** (`m`, `bar`, `g/cm³`, `L/min`, `t`) and **US Oilfield / API** (`ft`, `psi`, `ppg`, `gpm`, `klbs`) across KPIs, mini-HUD, and driller readouts.
- **Smart Installer Light/Dark Mode & License Terms (`installer/src/App.vue`):** Added a Light/Dark theme switcher and a GPL-3.0 License & optional diagnostics acceptance toggle.

### Fixed
- **14" Laptop Viewport & Control Bar Alignment (`RigSite3DView.vue`, `DrillersControlBar.vue`):** Moved the 3D Fullscreen button to the top of `.cam-dock` with overflow scrolling so it is never clipped on 14" (1366×768 / 125% DPI) screens, and aligned all 5 driller sliders on a uniform baseline.
- **Smart Installer Release Pipeline (`.github/workflows/release.yml`):** Added automated build and upload of `Well-Drilling-Smart-Installer_<version>_x64.exe` (`installer/`) alongside the signed NSIS update artifacts in GitHub Releases.

## [0.2.23] - 2026-12-18

### Added
- **Modern Dark-Mode Smart Web Installer & Uninstaller (`installer/`):** Standalone Tauri v2 bootstrapper with a custom frameless dark UI, rotating feature showcase, `AR`/`EN`/`FR` language switcher, live `latest.json` version check prior to installation, per-user/per-machine install scope, real-time download progress, silent NSIS (`/S`) execution, and an integrated **Uninstaller** mode letting users choose between keeping or deleting local user data/settings.
- **Distinct Well Simulation & Installer Icons:** Redesigned the main app icon (`src-tauri/icons/`) to depict 3D subsurface wellbore simulation & reservoir telemetry, and created a separate emerald/cyan package-install icon (`installer/src-tauri/icons/`) for the Smart Installer.
- **Auto-Open "What's New" After Updates (`ChangelogModal.vue`, `App.vue`):** Automatically displays only the latest release notes once after the app updates to a new version, with improved readability.

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- **Passive In-App Updater (`src-tauri/tauri.conf.json`):** Configured `plugins.updater.windows.installMode` to `"passive"` so users see background installation progress during updates without any manual wizard clicks.

## [0.2.22] - 2026-12-18

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- **Redesigned Settings & Native IT Audit Workspace (`SettingsView.vue`):** Replaced the raw Markdown README viewer with native diagnostic cards (Application Stack & Runtime, Rust Physics Core modules, live Hassi Messaoud stratigraphic profile, and License/Maintainer details) fully localized in `ar`/`en`/`fr`.
- **Interactive Language Selector Cards (`SettingsView.vue`):** Upgraded the language selector to visual cards showing native language names, `RTL`/`LTR` direction pills, and active selection indicators.
- **Once-Per-Startup Update Check (`App.vue`, `AppUpdater.vue`):** Moved the single silent update check to app startup (zero background polling) while keeping manual update checks in Settings.

## [0.2.21] - 2026-12-18

### Fixed
- **Tauri Auto-Updater Private Field Proxy Error (`AppUpdater.vue`):** Stored the `Update` instance from `check()` using `shallowRef` + `markRaw` and unwrapped it with `toRaw` before calling `downloadAndInstall()`, resolving `"Cannot read private member from an object whose class did not declare it"` when clicking **Update Now**.

## [0.2.2] - 2026-12-18

### Added
- **Fullscreen Play/Pause Control (`RigSite3DView.vue`):** Added a dedicated Play/Pause toggle button inside the 3D camera dock when viewing the simulation in Fullscreen/Zen mode, allowing users to pause and resume drilling without exiting fullscreen.

## [0.2.1] - 2026-12-18

### Added
- **Upgraded App Icon & Modern Windows NSIS Installer Branding:** Redesigned the application icon (`src-tauri/icons/`) and added custom `nsis-sidebar.bmp` (`164x314`), `nsis-header.bmp` (`150x57`), multi-language selector (`English`, `Arabic`, `French`), and per-user/per-machine `installMode: "both"` in `src-tauri/tauri.conf.json`.

### Fixed
- **Auto-Updater Error Diagnostics & Manual Fallback (`AppUpdater.vue`):** Displayed detailed installation errors directly inside the update modal and added a one-click **Download Manually** fallback button opening the GitHub Releases page.

## [0.2.0] - 2026-12-18

### Added
- **Multi-Module Suite Architecture & Home Hub (`src/views/HomeHub.vue`):** Centralized module registry (`src/modules/registry.ts`) grouping active (`well-drilling`, `well-control`), beta (`equipment-library`), and upcoming (`well-completion`, `well-testing`, `reservoir-sim`, `sandbox`) modules with a `Back to Hub` navigation flow.
- **Centralized Rust IPC Bridge (`src/core/physicsBridge.ts`):** Unified entry point for all Tauri `invoke(...)` physics commands.
- **Modular 3D Models & Registry (`src/three/models/`):** Split `RigModels.ts` into `shared.ts`, `derrick.ts`, `rigFloor.ts`, `bopStack.ts`, `mudSystem.ts`, and `drillBit.ts`, registered in `src/three/models/registry.ts` alongside placeholder directories (`completion/`, `well-test/`, `reservoir/`).
- **Prototype 3D Equipment Library (`src/modules/equipment-library/`):** Searchable catalog with category filters, subtype variants, engineering specs, and an interactive Three.js `EquipmentViewer3D`.
- **Multi-Language Support (`vue-i18n`):** Added `ar` (`RTL`), `en` (`LTR`), and `fr` (`LTR`) locales with a persistent `AR | EN | FR` header switcher while preserving universal petroleum abbreviations (`BOP`, `SPP`, `SIDPP`, `SICP`, `BHP`, `ECD`, `MW`, `ROP`, `WOB`, `RPM`, `SPM`, `LOT`, `MAASP`, `PDC`, `IWCF`).
- **CSS Design Tokens (`src/styles/tokens.css`):** Semantic CSS variables for consistent future theming.
- **Planning Docs (`Docs/ROADMAP.md`, `Docs/SANDBOX_SPEC.md`):** Architecture summary and Sandbox workspace specification.
- **3D Simulation Fullscreen / Zen Mode (`RigSite3DView.vue`):** Added a Fullscreen toggle button (and `Escape` shortcut) to view the 3D drilling simulation without surrounding telemetry panels or numeric HUD overlays.
- **Automated Test Suite & CI Release Gate:** Added Vitest unit tests (`src/__tests__/`) and Rust physics tests (`cargo test`) enforced by `bun run check` and `.github/workflows/release.yml` prior to release packaging.
- **Open-Source Licensing & SignPath Documentation:** Added GNU GPL-3.0 `LICENSE` and updated `README.md` with reproducible build instructions and SignPath Foundation code signing policy.

### Fixed
- **Responsive Layout & Multi-Screen Compatibility:** Configured `src-tauri/tauri.conf.json` (`maximized: true`, `center: true`, `resizable: true`, `width: 1280`, `height: 720`, `minWidth: 960`, `minHeight: 600`), added flexible sizing/breakpoints across `theme.css`, `App.vue`, `HomeHub.vue`, `TopStepTracker.vue`, `KpiStrip.vue`, `LeftAnalyticsPanel.vue`, `DrillersControlBar.vue`, and `EquipmentLibraryView.vue` (supporting 12"–18" laptops, 1366x768–4K, 100%–150% DPI, unmaximized windows, and touch targets), and added `ResizeObserver` + DPI-aware pixel ratio updates to `RigScene.ts` and `BitCamScene.ts`.

## [0.1.3] - 2026-12-17

### Added
- **Full-Page Settings Workspace (`SettingsView.vue`):** Modern two-column industrial settings page featuring **About & Updates**, **Simulation Preferences** (Auto Camera Follow, Realistic Lag Time, Random Geohazards), **Appearance & Language**, and an **IT Technical Documentation** tab rendering `meta/README.md` via `marked`.
- **Custom Dark Dropdown (`CustomSelect.vue`):** Replaced native OS `<select>` popups with a custom-styled dark dropdown menu for Well Control scenarios and Settings options.
- **Vector Icon System (`lucide-vue-next`):** Replaced emoji icons across the header, driller's control bar, updater, and changelog modals with crisp, tree-shaken SVG icons.

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- Integrated `marked` (`src/utils/markdown.ts`) for full GitHub-Flavored Markdown rendering in both Version History and IT Documentation views.
- Streamlined the Updates card for end-users/instructors by keeping technical specs inside the IT tab and restricting release/rollback control to published releases.
- Organized project documentation inside `meta/` and excluded local `Docs/` from Git tracking.

### Fixed
- Stripped HTML template comments from `meta/CHANGELOG.md` parsing so placeholder versions no longer appear in Version History.
- Fixed dropdown focus contrast and clipped update status notifications in RTL mode.

## [0.1.0] - 2026-12-17

### Added
- **Rust Physics Core (`src-tauri/src/physics/`):** Modular simulation engine covering Hassi Messaoud 7-formation geology (`0–3,500 m TVD`), drilling mechanics, hydraulics (`ECD`, `SPP`, annular velocity), Bingham/Power-Law rheology, `LOT / MAASP`, and IWCF kick-to-blowout physics.
- **3D Interactive Rig & Subsurface Visualization (`src/three/`):** Real-time Three.js CAD-style drilling rig, BOP stack, mud pumps, shale shakers, active mud pits, proportional `0–3,500 m` subsurface geological cube with casing/cementing animations, and dedicated `BIT CAM` Picture-in-Picture viewport.
- **Dual-Module Architecture:** Clean separation between **Drilling & Well Construction** (`0–3,500 m` campaign with 3-tier Auto-Build & Smart Time-Warp) and **Well Control (IWCF)** (Driller's Method, Swab Kick, LOT & MAASP scenarios, Auto Kill Sheet, Remote Choke, and Performance Scorecard).
- **Organic Parameter-Driven Failure Engine:** Real-time detection of Gas Kicks, Salt Creep (`Trias Salifère`), Lost Circulation, Cuttings Pack-off, Swab/Surge, and Bit/Pipe wear with guided Arabic diagnostic hints and instant safe reset.
- **Tauri v2 Auto-Updater & Version Control:** Signed NSIS installer (`-setup.exe`), automated GitHub Actions release pipeline (`latest.json`), in-app update checker (`AppUpdater`), and offline-bundled English Version History (`ChangelogModal`).

### Security
- **Locked-Down `.wdr` Filesystem Access (`src-tauri/src/workspace.rs`, `src-tauri/src/lib.rs`, `src/core/physicsBridge.ts`, `src/core/workspaceStorage.ts`, `src/stores/sim3dStore.ts`, `src/views/HomeHub.vue`):**
  - Removed `delete_wdr_at_path` completely; only managed projects inside `app_data_dir/projects/` can be deleted via sanitized `projectId`, while external `.wdr` Recent entries offer **Remove from Recent** only.
  - Added Tauri-managed `AuthorizedPaths` (`Mutex<HashSet<PathBuf>>`) state and moved native `.wdr` Open (`pick_and_open_wdr`) and Save-As (`pick_and_save_wdr_as`) selection into Rust, strictly enforcing `.wdr` extension, absolute paths, and zero `..` traversal.
  - Updated `save_wdr_to_path` and `load_wdr_from_path` to reject any external path not in `AuthorizedPaths`; clicking an external Recent entry after app restart gracefully prompts the user (`ar`/`en`/`fr`) and opens the native Open dialog to re-authorize the file.
  - Added Rust unit tests verifying rejection of unauthorized paths, traversal attempts, relative paths, and non-`.wdr` extensions.

### Changed
- Renamed project and desktop bundle identity from `well-compltion` to `Well-Drilling` with a custom 3D drilling derrick application icon.
- Replaced blocking blowout modal with live 3D blowout plume animation and non-blocking footer recovery guidance.

### Fixed
- Synchronized Tauri JS/Rust dependency versions (`2.11.x` / `2.5.x`) for deterministic cross-platform CI builds.
- Aligned subsurface wellbore depth scaling, Bit Cam visibility during casing/cementing, and MAASP scorecard evaluation.
