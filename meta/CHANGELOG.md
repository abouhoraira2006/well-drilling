# Changelog

All notable changes to the **Well Drilling & Petroleum Engineering Simulator** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!--
TEMPLATE FOR FUTURE RELEASES:
## [X.Y.Z] - YYYY-MM-DD
### Added
- ...
### Changed
- ...
### Fixed
- ...
-->

## [0.1.3] - 2026-12-17

### Added
- **Full-Page Settings Workspace (`SettingsView.vue`):** Modern two-column industrial settings page featuring **About & Updates**, **Simulation Preferences** (Auto Camera Follow, Realistic Lag Time, Random Geohazards), **Appearance & Language**, and an **IT Technical Documentation** tab rendering `meta/README.md` via `marked`.
- **Custom Dark Dropdown (`CustomSelect.vue`):** Replaced native OS `<select>` popups with a custom-styled dark dropdown menu for Well Control scenarios and Settings options.
- **Vector Icon System (`lucide-vue-next`):** Replaced emoji icons across the header, driller's control bar, updater, and changelog modals with crisp, tree-shaken SVG icons.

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

### Changed
- Renamed project and desktop bundle identity from `well-compltion` to `Well-Drilling` with a custom 3D drilling derrick application icon.
- Replaced blocking blowout modal with live 3D blowout plume animation and non-blocking footer recovery guidance.

### Fixed
- Synchronized Tauri JS/Rust dependency versions (`2.11.x` / `2.5.x`) for deterministic cross-platform CI builds.
- Aligned subsurface wellbore depth scaling, Bit Cam visibility during casing/cementing, and MAASP scorecard evaluation.
