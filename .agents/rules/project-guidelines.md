# Well Drilling & Petroleum Engineering Suite — Workspace Rules

Follow these rules strictly in every conversation when editing, refactoring, or adding features to this repository.

## 1. Tech Stack & Package Manager
- **Package Manager:** Always use `bun` (`bun install`, `bun add`, `bun run build`, `bun run tauri dev`). Never use `npm` or `yarn`.
- **Desktop Runtime:** Tauri v2 (`src-tauri/`) with `tauri-plugin-updater` and `tauri-plugin-process`.
- **Backend:** Rust (`src-tauri/src/physics/`).
- **Frontend:** Vue 3 (`<script setup lang="ts">`), TypeScript, Vite, `vue-i18n`, `lucide-vue-next`, and Three.js.

## 2. Strict Non-Regression Rules
- **NEVER break or delete** existing Rust physics calculations in `src-tauri/src/physics/` (`geology.rs`, `hydraulics.rs`, `rheology.rs`, `drilling.rs`, `equipment.rs`, `campaign.rs`).
- **NEVER remove** the prominent **`Reset to Default` (الضبط الآمن / الافتراضي)** button or the guided Arabic diagnostic hints in `DrillersControlBar.vue` / `GuidedFooter.vue`.
- **NEVER remove** `AppUpdater.vue`, `ChangelogModal.vue`, `SettingsView.vue`, `meta/CHANGELOG.md`, or `.github/workflows/release.yml`.

## 3. File Placement & Modular Architecture
- **Rust IPC Calls:** All `invoke(...)` calls MUST go through `src/core/physicsBridge.ts` (never call `invoke` directly inside Vue components).
- **Suite Modules:** Register every new simulator module in `src/modules/registry.ts` (`active` | `beta` | `coming-soon`) and place its implementation under `src/modules/<module-id>/`.
- **3D Equipment Models:**
  - Place each procedural 3D model in its own file under `src/three/models/` (or `completion/`, `well-test/`, `reservoir/`).
  - Register it in `src/three/models/registry.ts` with a `modelKey` so both scenes and `EquipmentLibraryView` reuse the same model.
  - Reuse shared PBR materials and `tagEquipment` from `src/three/models/shared.ts`.
- **Styling & Theming:** Use semantic CSS custom properties from `src/styles/tokens.css` (`--bg-app`, `--bg-panel`, `--bg-panel-elevated`, `--border-subtle`, `--text-primary`, `--text-muted`, `--accent-gold`, `--status-safe`, `--status-warn`, `--status-danger`). Avoid hardcoding hex colors in new components.
- **Icons:** Use `lucide-vue-next` SVG icons. Do NOT use raw emojis in UI buttons or headers.
- **Localization (`vue-i18n`):** Add UI text to `src/i18n/locales/ar.json`, `en.json`, and `fr.json`. Keep universal petroleum abbreviations unchanged in all languages: `BOP`, `SPP`, `SIDPP`, `SICP`, `BHP`, `ECD`, `MW`, `ROP`, `WOB`, `RPM`, `SPM`, `LOT`, `MAASP`, `PDC`, `IWCF`.

## 4. Sequential & Physics-Driven Logic Rules
- **Sequential Operations:** Any geological, drilling, completion, well-testing, or reservoir workflow MUST follow a strict sequential state machine (e.g., Surface Drilling → Casing & Cementing → LOT → Next Section; or Kick → Shut-in → SIDPP/SICP → Kill Sheet → Circulation 1 & 2 → Well Secured). Never skip stages or trigger out-of-order jumps.
- **100% Physics-Driven 3D Motion:** Every 3D animation (rotation, pump strokes, shaker vibration, mud flow, cuttings transport, gas expansion via Boyle's Law) MUST be driven by live simulation state and pause immediately when `!isRunning` (`dt === 0`). Never add fake idle animations.
- **Organic Hazards:** Operational hazards (Gas Kick, Salt Creep, Lost Circulation, Pack-off, Swab/Surge) must emerge organically from parameters (`MW`, `SPM`, `WOB`, `RPM`, `Tripping Speed`) and geological depth.

## 5. Documentation, Versioning & Verification
- **Local Planning Docs:** `Docs/` is gitignored and stays local (`Docs/ROADMAP.md`, `Docs/SANDBOX_SPEC.md`).
- **Release History:** Record changes in English inside `meta/CHANGELOG.md` under `## [Unreleased]` (or `## [X.Y.Z] - YYYY-MM-DD` on release). Use `bun run release:bump X.Y.Z` to synchronize versions across `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`.
- **Mandatory Verification:** Before finishing any task, run `bun run build` and `(cd src-tauri && cargo check)` and confirm zero errors.
