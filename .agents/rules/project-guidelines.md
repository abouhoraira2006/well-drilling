# Well Drilling & Petroleum Engineering Suite — Workspace Rules

Follow these rules strictly in every conversation when editing, refactoring, or adding features to this repository.

## 1. Communication & Working Style
- **Language:** Explain, discuss, and summarize in clear **Arabic**. Keep all code, comments, identifiers, commit messages, and `meta/CHANGELOG.md` in **English**.
- **Plan Before Big Changes:** For large features, refactors, or ambiguous requests, discuss the plan first and **always ask clarifying questions using interactive clickable multiple-choice or Yes/No options** (`ask_question`) — avoid open-ended walls of text.
- **Native, Fast & Simple:** Prefer sharp, native desktop UI (Carbon/Graphite dark & neutral CAD light, zero SaaS/AI glow clutter) and lightweight, instant-boot architecture over visual complexity or unnecessary dependencies.
- **Scoped & Phased Execution:** Execute multi-phase plans one phase at a time with verification after each phase. Never silently alter or regress unrelated features (e.g., `IWCF` Well Control when editing Drilling).
- **Audience-Friendly Product Copy:** Keep user-facing pages (`HomeHub`, `SettingsView` → Engine & About) clean and understandable for both engineers and non-technical supervisors — **never mention internal tech names (`Rust`, `Tauri`, source file names)** or IT/geology jargon inside user-facing Settings/About copy.

## 2. Git & Release Rules (CRITICAL)
- **NEVER run** `git commit`, `git push`, `git tag`, or `scripts/release.mjs` (`bun run release:bump`) **unless the user explicitly asks you to do so**.
- Leave edits uncommitted in the working tree for review when finished unless a commit/release is requested.

## 3. Tech Stack & Package Manager
- **Package Manager:** Always use `bun` (`bun install`, `bun add`, `bun run build`, `bun run tauri dev`). Never use `npm` or `yarn`.
- **Desktop Runtime:** Tauri v2 (`src-tauri/`) with `tauri-plugin-updater`, `tauri-plugin-process`, and `tauri-plugin-opener`.
- **Backend:** Rust (`src-tauri/src/physics/`).
- **Frontend:** Vue 3 (`<script setup lang="ts">`), TypeScript, Vite, `vue-i18n`, `lucide-vue-next`, `PetroleumIcon.vue`, and Three.js.

## 4. Strict Non-Regression Rules
- **NEVER break or delete** Rust physics calculations in `src-tauri/src/physics/` (`geology.rs`, `hydraulics.rs`, `rheology.rs`, `drilling.rs`, `equipment.rs`, `campaign.rs`).
- **NEVER remove** **`Reset to Default` (الضبط الآمن)**, **`Restart from Scratch` (من الصفر)**, or the guided diagnostic hints in `DrillersControlBar.vue` / `GuidedFooter.vue`.
- **NEVER remove** `AppUpdater.vue`, `ChangelogModal.vue`, `SettingsView.vue`, `CampaignReportModal.vue`, `meta/CHANGELOG.md`, or `.github/workflows/release.yml`.
- **Smart Installer Compatibility:** `installer/` MUST always stay **100% offline-capable** (embedded NSIS payload for air-gapped university lab PCs), elevate Windows UAC cleanly via `ShellExecute` (`Start-Process -Wait`), and support `ar`/`en`/`fr` + Dark/Light themes.
- **In-App Changelog Scope:** Keep `ChangelogModal.vue` showing **only the latest version** notes inside the app (full per-version history remains on GitHub Releases and in `meta/CHANGELOG.md`).

## 5. File Placement, UI & Performance Architecture
- **Rust IPC Calls:** All `invoke(...)` calls MUST go through `src/core/physicsBridge.ts` (never call `invoke` directly inside Vue components).
- **Suite Modules:** Register every new simulator module in `src/modules/registry.ts` (`active` | `beta` | `coming-soon`) and place its code under `src/modules/<module-id>/`.
- **3D Equipment Models:**
  - Place each procedural 3D model under `src/three/models/` (or `completion/`, `well-test/`, `reservoir/`).
  - Register it in `src/three/models/registry.ts` with a `modelKey` so scenes, `EquipSideCamScene`, and `EquipmentLibraryView` reuse the same geometry.
  - Reuse shared PBR materials and `tagEquipment` from `src/three/models/shared.ts`.
- **Instant-Boot & WebGL Hygiene:**
  - Lazy-load heavy views, 3D scenes, and modals via `defineAsyncComponent(...)` in `src/App.vue`, keeping `Three.js` (`vendor-three`) and `marked` (`vendor-markdown`) out of the initial `HomeHub` boot bundle (`vite.config.ts` `manualChunks`).
  - Store Tauri `Update` instances and heavy raw objects with `shallowRef` + `markRaw` (unwrap with `toRaw` before calling methods with JS private fields).
  - Always call `renderer.render(scene, camera)` inside `handleResize()` (prevents splitter/resize flicker) and properly `dispose()` WebGL scenes & cancel `requestAnimationFrame` on unmount.
- **Styling & Responsiveness:** Use semantic tokens from `src/styles/tokens.css` (Neutral Carbon/Graphite dark & Light Lab neutral gray, sharp `2px`/`3px`/`4px` radii, `tabular-nums` for numbers, zero raw hex in new components). Must stay clean with zero clipping from `12"`–`14"` laptops (`1280×720` / `1366×768` @ `100%–150%` DPI) up to `4K` in both RTL (`ar`) and LTR (`en`/`fr`). Never design for a single fixed screen size.
- **Icons:** Use `lucide-vue-next` for standard UI icons and `src/components/icons/PetroleumIcon.vue` for custom oilfield technical SVGs. Do NOT use raw emojis in UI buttons or headers.
- **Localization (`vue-i18n`):** Add UI text to `src/i18n/locales/ar.json`, `en.json`, and `fr.json`. Keep universal petroleum abbreviations unchanged in all languages: `BIT`, `BOP`, `SPP`, `SIDPP`, `SICP`, `BHP`, `ECD`, `MW`, `ROP`, `WOB`, `RPM`, `SPM`, `LOT`, `MAASP`, `PDC`, `IWCF`. **NEVER translate `BIT` into `دقاق`** in Arabic UI.

- **Modular Architecture & File-Size Rule:**
  - **Hard Cap:** No source file (`.ts`, `.vue`, `.rs`, `.css`) may exceed **1,000 lines** (preferred target: **250–600 lines**).
  - **Folder-per-Feature:** Every module, 3D scene family, or subsystem must be organized into dedicated folders with focused, single-responsibility files (sub-components, composables, geometry builders, helpers, types)—even for single-use sections when extracting them keeps parent files clean and readable.
  - **Reuse First:** Repeated UI controls, overlays, and engineering widgets (e.g., `WellDepthNavigator.vue`, toolbars, cards) must live in shared components rather than being duplicated across modules.

## 6. Sequential & Physics-Driven Logic Rules
- **Sequential Operations:** Drilling, completion, well-testing, and reservoir workflows MUST follow a strict sequential state machine (never skip stages or jump out of order).
- **100% Physics-Driven 3D Motion:** Every 3D animation MUST be driven by live simulation state and pause immediately when `!isRunning` (`dt === 0`). No fake idle animations.
- **Organic Hazards:** Hazards (Gas Kick, Salt Creep, Lost Circulation, Pack-Off, Swab/Surge) must emerge organically from parameters and geological depth. `playbookEngine.ts` must stay a pure consumer of Rust physics outputs.

## 7. Documentation, Versioning & Mandatory Verification
- **Local Planning Docs:** `Docs/` is gitignored and stays local (`Docs/PROJECT_ARCHITECTURE.md`, `Docs/ROADMAP.md`). Keep `Docs/` lean at all times by deleting stale or completed plans.
- **Versioning & Release Sync:** Default to **Patch** version bumps for small fixes/improvements (avoid Minor/Major bumps unless justified or requested). When releasing a new version (explicitly requested), use `bun run release:bump X.Y.Z` to sync `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`, **and update `meta/CHANGELOG.md`, `Docs/ROADMAP.md`, and any affected docs (`Docs/PROJECT_ARCHITECTURE.md`) together**.
- **Release Notes:** Write `meta/CHANGELOG.md` entries in English under `## [Unreleased]` (or `## [X.Y.Z] - YYYY-MM-DD` on explicit release).
- **Mandatory Verification Gate:** Before finishing any code change, run:
  ```bash
  bun run check && bun run build && (cd src-tauri && cargo check)
  ```
  and confirm zero TypeScript, Vitest, Rust test, Vite build, and Cargo errors.
