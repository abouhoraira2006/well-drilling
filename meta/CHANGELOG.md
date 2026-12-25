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

## [Unreleased]

## [0.5.0] - 2026-12-25

### Added
- **Full Realistic 3D Oilfield Equipment Library (`public/models/`, `src/services/equipmentModelLoader.ts`, `src/services/equipmentModelController.ts`):**
  - Integrated 30 realistic `.glb` equipment models across all 20 equipment families and 30 sub-variants (BOP Stack, X-mas Tree, PDC & Tricone Drill Bits, Permanent/Retrievable/Swellable Packers, EUE Production Tubing sizes, SPM, SSD, SCSSV/DHSV, Landing Nipple X/XN, Mule Shoe, Storm Choke/BPV, Tubing-Head Spool, Production Choke, Slotted Liner, Wire-Wrapped Screen, Perforating Gun, Choke Manifold, Triplex Mud Pump, Shale Shaker, Active Mud Pits, Top Drive TDS-11SA).
  - Added cached GLB loading with `Snap_Bottom` / `Snap_Top` anchor alignment, strict local path validation, NaN/bounds sanity guards, request-token race protection, and lazy material cloning for stress tinting and cutaway inspection.
- **Interactive Cutaway, Reference Casing & Physics Spec Display (`src/modules/equipment-library/`):**
  - Added **Cutaway / Strip Housing** (`viewerCutawayHelper.ts`) and automatic downhole **Reference Casing** toggles working in both **Blender GLB** and **Code 3D** modes.
  - Added physical ratings card (`EquipmentPhysicsSpecsCard.vue`) displaying pressure, yield strength, mass, OD/ID/bore, and operating limits alongside the 3D viewport.
- **Unified GLB / Code 3D Pipeline Across Simulation Scenes (`src/stores/renderModeStore.ts`, `src/three/rigGlbIntegration.ts`, `src/components/WellControl3DViewport.vue`, `src/three/completion/glbCompletionOverlay.ts`):**
  - Added persistent `GLB | Code 3D` renderer switching across **Equipment Explorer**, **Drilling 3D**, **Bit Cam** (with `PDC | TRI` bit swap), **Well Control 3D**, and **Well Completion 3D**.
  - Added soft animated hydraulic mud-jet mist plumes (`src/three/bitJetPlumes.ts`), seamless bit-sub collar connection, and angular shaded cuttings in `SubsurfaceWellbore.ts`.

### Fixed
- **Equipment Explorer Mode Honesty:** Removed hardcoded 6-item GLB allowlist so all 30 manifest models display truthful `Blender GLB | Code 3D` toggles without cross-rendering.
- **Drilling 3D & Bit Cam:** Hidden replaced procedural equipment cleanly when GLB mode is active and balanced `ACESFilmicToneMapping` exposure to eliminate metallic white glare.
- **Well Completion 3D:** Kept continuous production tubing visible in GLB mode, stacked surface wellhead/tree components cleanly without overlap, eliminated floating procedural choke/BPV cylinders, and clamped perforation tunnels strictly below the Production Packer.

## [0.4.5] - 2026-12-24

### Changed
- **PetroSim Lab Rebrand & Dual-Repo Transitional Updater (`src-tauri/tauri.conf.json`, `index.html`, `src/i18n/locales/{ar,en,fr}.json`, `src/components/AppUpdater.vue`, `installer/`):**
  - Rebranded visible desktop application, window titles, and smart installer UI to **PetroSim Lab** while keeping `bundle.identifier` (`com.well.drilling.sim`) and `.wdr` file associations unchanged for seamless in-place Windows upgrades.
  - Pointed the in-app updater and smart installer release endpoints to `abouhoraira2006/petrosim-lab`.
- **Dual-Repo Release Pipeline (`.github/workflows/release.yml`):**
  - Preserved release publishing to the current repository during transition and added automated mirroring of compiled release binaries and rewritten `latest.json` to `abouhoraira2006/petrosim-lab` when `PUBLIC_RELEASES_TOKEN` is configured.

## [0.4.4] - 2026-12-24

### Added
- **OS-Level `.wdr` File Association & Direct Workbench Launch (`src-tauri/tauri.conf.json`, `src-tauri/src/lib.rs`, `src-tauri/src/workspace/mod.rs`, `src/App.vue`, `src/core/physicsBridge.ts`, `src/stores/sim3d/projectActions.ts`):**
  - Configured `bundle.fileAssociations` for `.wdr` (`Well Drilling / Engineering Project`, MIME `application/x-well-drilling-project`).
  - Inspected startup CLI arguments (`std::env::args()`) on Windows/Linux (including quoted paths), auto-authorized valid canonical `.wdr` paths in `AuthorizedPaths`, stored them in `StartupFileState`, and exposed `take_startup_wdr_path`.
  - Hydrated startup `.wdr` files on app mount directly into the saved simulation workbench (`well-drilling`, `well-control`, or `well-completion`), bypassing `HomeHub`, with clean fallback to `HomeHub` and a localized error toast if loading fails.
- **Unified Black-Oil PVT Fluid Core & `.wdr` Persistence (`src-tauri/src/physics/pvt/`, `src/types/pvt.ts`, `src/core/workspacePvt.ts`, `src/core/workspaceStorage.ts`):**
  - Added modular `src-tauri/src/physics/pvt/` (`mod.rs`, `correlations.rs`, `presets.rs`, `tests.rs`) implementing `PvtFluidModel` (`Standing` and `VasquezBeggs` correlations), bubble-point pressure ($P_b$), solution GOR ($R_s$), oil FVF ($B_o$), Beggs-Robinson oil viscosity ($\mu_o$), gas Z-factor ($Z$) & $B_g$, oil/brine/mixture densities ($\rho_o, \rho_w, \rho_{\text{mix}}$), and live PVT curve generation (`evaluate_pvt_point`, `generate_pvt_table`, `get_pvt_presets`).
  - Included built-in field presets: `Saharan Blend (Hassi Messaoud ~45° API)`, `Medium Black Oil (32° API)`, `Heavy Oil (18° API)`, and `Custom`.
  - Wired optional backwards-compatible `pvtFluid` persistence into `.wdr` (`schemaVersion: 1`, `#[serde(default)]`) with Rust and TypeScript validation and round-trip tests.
- **Custom Petroleum Engineering SVG Icon System (`src/components/icons/`):** Added modular theme-adaptive SVG components (`BrandSimulationMark`, `IconDrillingSim`, `IconWellControl`, `IconEquip3D`, `IconCompletionSim`, `IconWellTesting`, `IconReservoirSim`, `IconSandboxSim`) plus an `index.ts` barrel (`MODULE_ICON_COMPONENTS`, `moduleIconFor`) wired into `HomeHub.vue` workspace templates, launch-rail actions, and upcoming-module tiles.
- **Reusable `WellDepthNavigator.vue` (`src/components/WellDepthNavigator.vue`):** Added a shared depth-navigation rail/overlay integrated across 2D/3D completion and drilling views (`RigSite3DView.vue`, `WellboreSchematic2D.vue`, `CompletionWellbore2D.vue`, `CompletionWellbore3D.vue`).

### Changed
- **Architecture Hygiene & Modularization Pass (`AGENTS.md`, `.agents/rules/project-guidelines.md`, `.agents/skills/well-suite-execution/SKILL.md`, `src/`, `src-tauri/src/workspace/`):**
  - Enforced the Modular Architecture & File-Size Rule (`< 1,000` hard cap, 250–600 target, folder-per-feature, reuse-first) and cleaned up `Docs/`.
  - Split oversized frontend modules into focused subfolders while preserving public imports and behavior: `src/three/completion/` (`CompletionScene.ts`, `constants.ts`, `materials.ts`, `lowPolyBuilders.ts`), per-model schematics under `src/three/models/completion/schematics/`, `src/views/HomeHub.vue` + `homehub.css`, `src/modules/equipment-library/EquipmentLibraryView.vue` + `equipmentLibraryView.css`, `src/components/wellbore-schematic/`, `src/modules/well-completion/components/wellbore2d/`, and `src/stores/sim3d/`.
  - Split `src-tauri/src/workspace.rs` into `src-tauri/src/workspace/` (`mod.rs`, `validation.rs`, `tests.rs`).

## [0.4.3] - 2026-12-22

### Added
- **Well Completion Rust Physics Engine (`src-tauri/src/physics/completion.rs`):**
  - Added deterministic sequential completion workflow (`Designing → RIH → PackerSet → PressureTested → Perforated → Producing / ShutIn`) with mechanical OD/slot validation, natural-flow and gas-lift IPR/VLP operating-point calculation, choke response, packer isolation / sand-control failure checks, and unit tests.
- **Well Completion 2D Readability, Resizable Workspace & Beginner Guide (`CompletionWellbore2D.vue`, `WellCompletionView.vue`, `CompletionEquipmentPalette.vue`, `CompletionAdvisorPanel.vue`, `src/i18n/locales/{ar,en,fr}.json`):**
  - Added automatic Fit-to-View (`ResizeObserver`) on the 2D wellbore schematic so the full wellbore (`0 m` X-mas Tree to `TD` Reservoir Zone) frames cleanly on initial load and `Center / Reset View`.
  - Added collision-resolved vertical spacing (`downholeVisualY`) for downhole tool symbols on the tubing string so dense lower-zone tools (`X Nipple`, `Packer`, `XN Nipple`, `Slotted Liner` / `Mule Shoe`) never overlap while still displaying their true depth (`m`).
  - Marked the 2D canvas with `data-viewport-zoom="true"` and added cursor-anchored `ctrl + wheel` (touchpad pinch) zoom + `Show/Hide Info` (`الشروحات / المعلومات`) toolbar toggle.
  - Made both the Equipment Palette and Advisor sidebars independently collapsible (with slim side rails + `Esc` Focus Mode) and draggable-resizable via RTL/LTR-aware hairline splitters with `localStorage` persistence and double-click width reset, and removed the duplicate tubing size selector from the top bar.
  - Defaulted the Advisor panel to the Procedure Guide tab so the 1 → 8 Bottom-Up Equipment Sequence with live installation status is immediately visible.
- **Well Completion 3D Assembly, `X-mas Tree` Choke/Flowline & `.wdr` Multi-Module Persistence (`src/three/CompletionScene.ts`, `src/three/models/completion/xmasTree.ts`, `src/modules/well-completion/components/CompletionWellbore3D.vue`, `src/modules/well-completion/WellCompletionView.vue`, `src/stores/sim3dStore.ts`, `src/stores/completionStore.ts`, `src/core/workspaceStorage.ts`, `src/types/workspace.ts`):**
  - Added a synchronized Three.js completion assembly viewport (`CompletionScene.ts`) with half-cutaway Hassi Messaoud geological strata, telescoping cemented casings, continuous auto-spanning production tubing, `X-mas Tree` production wing choke + downward flowline elbow, packer-set/perforation/SCSSV state cues, and producing-only flow cues.
  - Added `CompletionWellbore3D.vue` camera presets (`Full String`, `Surface Tree`, `Packer & Zone`, `Reset`), formations/casing reference visibility toggles, and dark/light theme sync; mounted with `v-if` in `WellCompletionView.vue` so switching to 2D fully disposes WebGL resources.
  - Wired Well Completion workspace persistence into the `.wdr` envelope (`schemaVersion: 1`) with Save/Save As/Open actions, dirty indicator, completion payload snapshot/hydration (`completionState`, `lastOutput`, `importedFromDrilling`), and preservation of other module payloads (`well-drilling`, `well-control`) under existing `AuthorizedPaths` + bounded validation + atomic-write constraints.
  - Added EN/AR/FR i18n keys for completion 3D camera/reference controls and registered `well-completion` as a workspace-active module in top-bar/home recent routing.
- **Well Completion Workbench — Bottom-Up 2D Interactive UI (`src/modules/well-completion/`, `src/stores/completionStore.ts`, `src/App.vue`, `src/modules/registry.ts`):**
  - Added reactive `completionStore` driving all completion actions exclusively through `physicsBridge`, with scenario initialization (`NaturalFlow`, `GasLift`, `SandControl`, `FreeWorkbench`), drilled-well profile import from `sim3dStore` for `FreeWorkbench`, localized Rust validation/error mapping, and production ticking strictly while `phase === "Producing"` (paused on `document.hidden` and disposed on unmount).
  - Built the modular 2D Workbench: searchable completion equipment palette wired to `EQUIPMENT_CATALOG` with HTML5 Snap-Slot drag-and-drop and one-click add, theme-tokenized SVG wellbore schematic with depth/OD/variant editing and `Schematic — Not to Scale` badge, sequential Rust operation dock (`Validate → RIH → Set Packer → Pressure Test → Perforate → Open Well / Shut In`) plus choke and gas-lift controls and engineering alert banners, and a collapsible Engineering Advisor with Decision table and adaptive/static Procedure Guide.
  - Marked `well-completion` as `beta` in the module registry and wired `WellCompletionView.vue` via `defineAsyncComponent` in `App.vue`; added full `ar`/`en`/`fr` key parity with authentic oilfield terminology.

### Changed
- **Equipment Library Structural Refactor (`src/three/models/completion/schematics/`, `src/modules/equipment-library/`):** Pure structural, behavior-preserving split of `schematics.ts` by equipment family (`shared.ts`, `surface.ts`, `packersAndLower.ts`, `downholeControl.ts`, `perforating.ts`, `index.ts`) behind the existing public builder API, plus extraction of `EquipmentExplorerSidebar.vue`, `EquipmentViewportToolbar.vue`, `EquipmentInspectorPanel.vue`, and `catalogDisplay.ts` from `EquipmentLibraryView.vue`.

### Fixed
- **Well Completion 3D Performance, `isTicking` rAF & Incremental State Updates (`src/three/CompletionScene.ts`, `src/modules/well-completion/components/CompletionWellbore3D.vue`):**
  - Fixed duplicate `requestAnimationFrame` scheduling during `OrbitControls` damping by adding `isTicking` + `scheduleNextFrame()` in `CompletionScene.ts` (matching `RigScene.ts`) with a single `try/finally` exit path and clean `dispose()`.
  - Split `CompletionWellbore3D.vue` watcher into `geometrySignature` (full `rebuild()` only on scenario, profile depth/open-hole, tubing size, or string item changes) and `operationalSignature` (`updateOperationalState()` updates valve/packer/perforation materials and flow cues in place without disposing/recreating formations, casings, and tools).
  - Replaced `deep: true` watcher with structural fingerprints, used `shallowRef` + `markRaw` + `toRaw(props.state)`, and used opaque `MeshLambertMaterial` half-cutaways with `powerPreference: "high-performance"` and DPR capped at `1.5`.
- **Native Desktop Pinch-Zoom & WebView Scale Lock (`src-tauri/Cargo.toml`, `src-tauri/src/lib.rs`, `src-tauri/tauri.conf.json`, `src/core/nativeDesktopGuard.ts`, `index.html`, `src/styles/theme.css`):**
  - Blocked native Linux/Wayland `GDK_TOUCHPAD_PINCH` events (`gtk` / `gdk` / `glib` / `webkit2gtk` `connect_event` returning `glib::Propagation::Stop` + `connect_zoom_level_notify` locking `zoom_level` to `1.0`) and disabled Windows WebView2 pinch/zoom controls (`SetIsPinchZoomEnabled(false)`, `SetIsZoomControlEnabled(false)` via `ICoreWebView2Settings5`).
  - Set `"zoomHotkeysEnabled": false` in `tauri.conf.json`, locked `viewport` meta (`user-scalable=no`) in `index.html` and `touch-action: pan-x pan-y` on `html, body, #app` in `theme.css`, and updated `nativeDesktopGuard.ts` to unconditionally `preventDefault()` on `ctrl/meta + wheel` (without `stopPropagation()` so local 2D/3D zoom still works), `gesturestart`/`gesturechange`/`gestureend`, zoom hotkeys in both Tauri `dev` and production, and `visualViewport` scale drift.
- **Well Completion `.wdr` Save/Reopen & X-mas Tree 2D SVG (`src-tauri/src/workspace.rs`, `src/core/workspaceStorage.ts`, `src/stores/completionStore.ts`, `src/stores/sim3dStore.ts`, `src/three/models/completion/schematics/shared.ts`):**
  - Added `WellCompletion` to `ActiveWorkspaceModule` in `src-tauri/src/workspace.rs`, added length checks for `item.id` and `selected_tubing_size` in both Rust and TypeScript validation, added `resetCompletionWorkspace()` for clean new-project resets, surfaced save errors via `console.error`, and added Rust + Vitest round-trip tests covering multi-SPM + X/XN nipple completion payloads.
  - Fixed solid green/blue triangle artifacts on 2D schematics (including `xmas_tree` in `surface.ts`) by setting `fillTone: "none"` on open flow-path `<path>` shapes in `flowPath()` (`shared.ts`).
- **Strict On-Demand Idle Rendering in Equipment Viewer (`EquipmentViewer3D.ts`, `EquipmentLibraryView.vue`):** Replaced the continuous `requestAnimationFrame` loop with a `requestRender()` scheduler wired to `OrbitControls` `start` / `change` / `end`, camera preset transitions, and explicit visual mutations, suspending when `document.hidden` or zero-sized.
- **Native Desktop Guard Input Edge Cases (`src/core/nativeDesktopGuard.ts`):** Preserved native copy/paste/select and text editing inside `<input>`, `<textarea>`, and `[contenteditable="true"]`, and kept browser-chrome reload/print/find blocking in Tauri production builds.

## [0.4.1] - 2026-12-21

### Added
- **Global Native Desktop Lock (`src/core/nativeDesktopGuard.ts`, `src/main.ts`, `src/styles/theme.css`):**
  - Installed a global guard suppressing browser context menus across UI chrome and canvases (while preserving native copy/paste menus inside editable inputs, textareas, and `[contenteditable="true"]`), blocking accidental `ctrl + wheel` page zoom outside 3D canvases, and disabling browser-only shortcuts (`F5`, `Ctrl/Cmd+R`, `Ctrl/Cmd+P`, `Ctrl/Cmd+F`, `Ctrl/Cmd + / - / = / 0`) in production builds.
  - Added global native desktop CSS rules (`user-select: none` and `-webkit-user-drag: none` on chrome, `overscroll-behavior: none` on `html, body`) while preserving `user-select: text` on inputs, code/telemetry, and specification values.
- **V2 Hybrid Native `wgpu` Roadmap (`Docs/ROADMAP.md`):** Documented the planned hybrid Tauri v2 + native Rust `wgpu` (Vulkan/DX12/Metal) track for the Visual Viscous Fluid Flow Lab (`SPH` compute shaders), 3D Reservoir Simulation (`Rayon` Darcy flow solver + native grid renderer), and OS `.wdr` file association.
- **Completion Equipment Factory — Batch 1 Surface Wellhead & Tree (`src/three/models/completion/`):**
  - Added shared `CompletionModelDimensions`, `EquipmentModelMetadata`, and part/role metadata contracts with representative millimetre reference dimensions and localized part tagging (`equipmentId`, `partId`, `partNameKey`, `partRoleKey`).
  - Added three representative educational 3D factories: `wellhead_spool` (one hanger, opposed valved annulus outlets, bowl/shoulder cutaway), `xmas_tree` (manual LMV, hydraulic UMV, swab valve + cap, production wing + choke interface, opposite kill/injection wing, pressure taps), and `prod_choke` (adjustable needle-and-seat cutaway, not a fixed bean choke).
  - Added data-driven 2D SVG schematics with Dark/Light theme tokens in `CompletionSchematic.vue`, integrated into the Equipment Library with a localized catalog category, representative specs, source/confidence notes, and `ar`/`en`/`fr` parity.
  - Registered all three keys in `MODEL_3D_REGISTRY` and `EQUIPMENT_CATALOG`; `EquipmentViewer3D` now disposes the previous model on swap/teardown, `disposeObject3D` also releases `InstancedMesh` buffers, and unused per-call completion materials are released immediately.
- **Completion Equipment Factory — Batch 2 (Completion & Downhole) (`src/three/models/completion/`, `src/modules/equipment-library/`):**
  - Added representative partial-cutaway 3D factories and Model Definition Cards for `permanent_packer` (hydraulic-set sealbore-style, opposing slips/cones, 3-element elastomer stack, anti-extrusion rings, upper sealbore/locator), `retrievable_packer` (hydraulic-set with straight-pull shear-release ring/pins, through-bore mandrel, 2-element packing stack, bypass/equalization sleeve and ports; no J-slot/drag blocks), `slotted_liner` (base pipe, clean staggered axial slots, threaded ends, bow-spring centralizer), `wire_wrapped_screen` (separate subtype/model variant: perforated base pipe, longitudinal ribs, helical wire wrap, end rings), and `swellable_packer` (passive oil-swellable open-hole packer shown expanded into irregular open-hole contact, bonded elastomer sleeve and end retainers; no hydraulic inflation ports or control lines).
  - Added matching data-driven 2D SVG schematic builders, localized part/role/schematic keys (`ar`/`en`/`fr` parity), registry entries, a new `Completion & Downhole` Equipment Library category with representative specs (including reference open-hole diameter), and the `slotted-liner` catalog item exposing `wire-wrapped-screen` as a separately named subtype/submodel.
- **Completion Equipment Factory — Batch 3 Upper Completion Accessories — Downhole Flow Control & Jewelry (`src/three/models/completion/`, `src/modules/equipment-library/`):**
  - Added representative partial-cutaway 3D factories and Model Definition Cards for `spm_gas_lift` (eccentric side-pocket mandrel with full-bore main passage, seated gas-lift valve with stem/bellows/check dart, orienting sleeve/key, and pocket communication ports; no fixed valve size or OEM pocket profile), `scssv_valve` (tubing-retrievable fail-safe-closed flapper safety valve shown open with sliding flow tube, hinged flapper/seat, closing spring, and external hydraulic control-line stub; no fixed control-line size), `ssd_sleeve` (sliding side-door circulation sleeve shown open with housing/sleeve ports, representative shifting profile, and upper/lower elastomer seal stacks), and grouped `landing-nipple-mule` accessories exposing `landing_nipple` (honed seal bore, single representative lock profile, landing shoulder) and `mule_shoe` (beveled wireline re-entry guide, illustrative bevel angle) as selectable submodels.
  - Added matching data-driven 2D SVG schematics with annotation-toggle parity: SPM longitudinal cutaway with annulus-to-pocket-to-bore injection path, SCSSV side-by-side Control Pressure Present (Open) vs. Pressure Lost (Fail-Safe Closed) panels, SSD Open vs. Closed communication panels with flow arrows only when open, and dedicated landing nipple and mule shoe sections.
  - Registered all five model keys in `MODEL_3D_REGISTRY`, added catalog entries/search aliases (`SPM`, `SCSSV`, `DHSV`, `SSD`, `Nipple`, `Mule Shoe`) and subtype/alias search filtering, wired the new keys into the Equipment Library 2D/3D view switch, and added full `ar`/`en`/`fr` localization parity for metadata, parts, roles, schematic callouts/legends, and catalog strings.
- **Equipment Library Showroom UX, Viewport Controls, Packer Grouping & Arabic Terminology (`EquipmentLibraryView.vue`, `EquipmentViewer3D.ts`, `catalog.ts`, `src/i18n/locales/{ar,en,fr}.json`, `src/three/models/completion/`):**
  - Added independently collapsible catalog sidebar and bottom specs/variants inspector via toolbar buttons, a draggable vertical splitter with a 35% inspector cap (viewer keeps ≥65% height), and one-click Focus Mode with `Escape` exit.
  - Added `3D | 2D Schematic` view toggle that suspends the WebGL render loop in 2D mode and displays the existing Batch 1/2 SVG schematics; added camera presets (`3/4 Hero`, `Front / Cutaway`, `Close-Up`, `Top / Connection`), zoom +/- controls, wireframe, auto-rotate, and reset camera.
  - Added non-passive capture-phase `ctrl + wheel` pinch zoom forwarding and `touch-action: none` on the canvas host; added raycast hover/click part picking with emissive highlight and a localized part-inspector badge; tightened 3/4 auto-framing for tall downhole tools (~75% viewport height) and increased steel/elastomer/carbide-slip/cutaway material contrast.
  - Merged `permanent_packer`, `retrievable_packer`, and `swellable_packer` into one `production_packer` catalog entry ("باكر الإنتاج والعزل (Production Packer)") exposing the three models as selectable variants that update the 3D model, 2D SVG schematic, and per-variant specs while preserving all model keys in the registry.
  - Fixed RTL specs-table alignment/bidi (`text-align: start`, `unicode-bidi: plaintext`, `dir="auto"`) and audited Arabic completion terminology (replaced literal "حشوة" packer wording with "باكر (Packer)" and standardized "لاينر مشقوق (Slotted Liner)", "شجرة الميلاد (Christmas Tree)", "خانق الإنتاج (Production Choke)", and "رأس الأنابيب (Tubing-Head Spool)" with `ar`/`en`/`fr` parity).
  - Added an RTL/LTR-aware draggable sidebar hairline splitter (`210–440px`, persisted at `wd_equip_sidebar_width`, double-click reset) plus double-click reset for the bottom specs splitter, and a 2D schematic `Annotations` toggle that hides callout labels, leaders, flow arrows, and reference annotations while keeping the pure mechanical drawing.
- **Completion Equipment Factory — Batch 4 Perforating Gun (`src/three/models/completion/`, `src/modules/equipment-library/`):**
  - Added representative hollow-carrier perforating gun 3D factory with 60° spiral phasing (6 ports per station), carrier tube with through bore, upper/lower tandem subs, diagrammatic shaped-charge cases with copper liners, central detonating cord, and shallow cutaway; no explosive composition, firing procedure, or penetration rating is represented.
  - Added matching 2D SVG schematic builder with charge jet → casing → cement → formation sequence, dark/light theme tokens, and annotation toggle parity.
  - Registered `perforating_gun` in `MODEL_3D_REGISTRY` and `EQUIPMENT_CATALOG` with search aliases (`TCP`, `60°`, `Phasing`, `Shaped Charge`), icon mapping to `"casing-cement"`, and full `ar`/`en`/`fr` localization parity for metadata, parts, roles, schematic callouts/legends, and catalog strings.
  - Polished Equipment Library Sidebar: bound icons to `currentColor` for dark/light theme visibility, redesigned sidebar cards with clean 2-line anatomy (Arabic title + LTR English/acronym subtitle), and compacted filter controls into a sleek horizontal scrollable bar.
- **Completion Equipment Factory — Batch 5 Production Tubing (`src/three/models/completion/`, `src/modules/equipment-library/`):**
  - Added a representative 3D EUE threaded `production_tubing` factory with four selectable API nominal OD variants (`2-3/8"`, `2-7/8"`, `3-1/2"`, `4-1/2"`), matching data-driven 2D SVG schematic, representative specs/source notes, search aliases, `ar`/`en`/`fr` parity, and registration in `MODEL_3D_REGISTRY` and `EQUIPMENT_CATALOG`.
- **Completion Equipment Factory — Batch 6 Well Safety Barriers (`src/three/models/completion/`, `src/modules/equipment-library/`):**
  - Added grouped `well_safety_barriers` catalog entry with two selectable 3D/2D submodels: `storm_choke_sscsv` (velocity-actuated storm choke / surface-controlled subsurface safety valve, representative) and `bpv_wellhead_plug` (tubing-hanger back-pressure valve wellhead protection plug, representative), with matching SVG schematics, search aliases, source/confidence notes, `ar`/`en`/`fr` localization, and `MODEL_3D_REGISTRY` registration.
- **Equipment Library Android Studio / JetBrains New UI Redesign & Interactive Showroom (`EquipmentLibraryView.vue`, `EquipmentViewer3D.ts`, `CompletionSchematic.vue`, `src/i18n/locales/{ar,en,fr}.json`):**
  - Replaced auto-selection on entry with a clean centered empty welcome state (`selectedItem = null`), lazy WebGL initialization (disposing cleanly when returning to empty state or switching to 2D), shortcut hints (`↑/↓`, `Esc`, `3`/`2`), and `autoRotate = false` by default.
  - Added a slim `38px` RTL/LTR-aware outer vertical Tool Window Rail (Explorer, Inspector, Structure, Focus Mode), a 3-segment domain filter (`All | Drilling & Well Control | Well Completion`), and a collapsible Project Tree grouped into 5 engineering folders with crisp IDE rows, `3D` / conditional `2D` micro badges, and zero raw slug IDs.
  - Added a top breadcrumb bar with inline quick-variant selector pills and a docked, tabbed, vertically resizable bottom tool window (`Specifications & Variants` and clickable `Parts Structure` list that highlights & focuses sub-parts in 3D).
  - Added Hide/Show Reference Casing toggle (`casingReference`, `openHoleReference`, `casingStub`), bottom-corner Part Inspector HUD card, theme-synced 3D background/grid, high-res PNG snapshot export (3D) and theme-resolved SVG export (2D), and full keyboard navigation (`ArrowUp`/`ArrowDown`, `Escape`, `3`/`2`).
- **Equipment Library Opposite Side Inspector & RTL/Desktop Polish (`EquipmentLibraryView.vue`, `src/i18n/locales/{ar,en,fr}.json`):**
  - Replaced the bottom specs dock with a docked opposite-side tool window (closed by default, `280px–460px` RTL/LTR-aware resizer persisted at `wd_equip_inspector_width`) and a matching outer vertical rail (`Specifications` and full-height `Parts Structure`) so the 3D/2D viewport occupies 100% of workspace height.
  - Streamlined inspector content with a compact active-variant summary (eliminating duplicate variant cards), 2-column scannable Quick Specs grid, collapsed-by-default Configuration & Notes accordion, and a quick `Inspect` button on the floating part HUD badge.
  - Fixed RTL Arabic horizontal mirroring caused by `:global([dir="rtl"]) .rtl-flip` compiling to `[dir=rtl]{transform:scaleX(-1)}` by removing the transform and rendering directional `ChevronLeft`/`ChevronRight` icons; enlarged tree icons (`22px` in `34px` boxes), default sidebar width (`340px`), and rail buttons.
  - Added native desktop polish: `user-select: none` on UI chrome (keeping inputs and spec values selectable), suppressed browser context menu (`@contextmenu.prevent`), and disabled native element dragging (`@dragstart.prevent` / `-webkit-user-drag: none`).
  - Finalized Equipment Library polish: removed the confidence badge from the inspector header to prevent truncation, removed the duplicate 2D annotations toggle inside the schematic header via `hideHeaderToggle`, and moved `Location` above the 2-column numeric specs grid for even card symmetry.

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

### Changed
- **Instant-Boot Performance Architecture (`vite.config.ts`, `App.vue`, `AppUpdater.vue`):** Lazy-loaded heavy views/modals via `defineAsyncComponent`, isolated `vendor-three`, `vendor-markdown`, `vendor-i18n`, and `vendor-icons` chunks, and deferred startup IPC/markdown loading.
- **Native Desktop UI Overhaul (`tokens.css`, `theme.css`, `HomeHub.vue`, `SettingsView.vue`, `KpiStrip.vue`):** Neutral Carbon/Graphite & Light Lab palette, edge-to-edge Premiere/Blender/Cursor launcher with `24px` desktop status bar, docked Preferences window with search & font scaling, and flat `1px`-divided live telemetry strip.
- **3D Equipment & Camera Realism (`drillBit.ts`, `bopStack.ts`, `mudSystem.ts`, `rigFloor.ts`, `BitCamScene.ts`, `RigScene.ts`):** Upgraded 3-cone Tricone Bit, API bolted-flange BOP stack, triplex mud pumps, shale shakers, ribbed mud pits, Top Drive, fullscreen `BIT CAM` with mud/cuttings particles, and unobstructed `BIT` camera framing.
- **Adaptive Well Control Pacing & Resizable Dock (`sim3dStore.ts`, `App.vue`):** Automatic slowdown during critical open-kick decisions and faster circulation, `Slow` / `Normal` IWCF speed toggle, and flicker-free draggable side-panel splitter.

## [0.2.26] - 2026-12-18

### Added
- **Single-File Embedded Offline Smart Installer (`installer/`):** Embedded the NSIS setup payload (`include_bytes!`) at build time in CI so `Well-Drilling-Smart-Installer_<version>_x64.exe` works seamlessly both online (fetching latest) and 100% offline on air-gapped lab PCs.
- **Redesigned Driller Gauge Controls (`DrillersControlBar.vue`):** Upgraded `MW`, `SPM`, `WOB`, `RPM`, and `Tripping` controls with high-contrast value badges and `−` / `+` fine-adjustment buttons.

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

### Changed
- **Passive In-App Updater (`src-tauri/tauri.conf.json`):** Configured `plugins.updater.windows.installMode` to `"passive"` so users see background installation progress during updates without any manual wizard clicks.

## [0.2.22] - 2026-12-18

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
