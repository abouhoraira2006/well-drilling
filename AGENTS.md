# Agent Instructions — Well Drilling & Petroleum Engineering Suite

Read `.agents/rules/project-guidelines.md` and `Docs/ROADMAP.md` before making changes (full context: `Docs/PROJECT_ARCHITECTURE.md`).

Quick mandatory rules:
1. **Language:** Discuss/reply in clear Arabic; keep code, comments, commits, and `meta/CHANGELOG.md` in English.
2. **Git & Releases:** NEVER run `git commit`, `git push`, `git tag`, or `release.mjs` unless explicitly requested.
3. **Stack & UI:** Use `bun` (never `npm`), `vue-i18n` (`ar`/`en`/`fr`), `lucide-vue-next` + `PetroleumIcon.vue` (no emojis), and `src/styles/tokens.css` (native desktop dark/light themes, lazy-loaded instant boot).
4. **Architecture:** Route all Tauri IPC through `src/core/physicsBridge.ts`; register modules in `src/modules/registry.ts` and 3D models in `src/three/models/registry.ts`.
5. **Physics:** Keep workflows strictly sequential and 100% physics-driven; never break `src-tauri/src/physics/`, `Reset to Default`, or `IWCF` Well Control.
6. **Verify:** Run `bun run check && bun run build && (cd src-tauri && cargo check)` after changes. Log notable changes in `meta/CHANGELOG.md`.

7. **Modular Architecture & File-Size Rule:**
   - **Hard Cap:** No source file (`.ts`, `.vue`, `.rs`, `.css`) may exceed **1,000 lines** (preferred target: **250–600 lines**).
   - **Folder-per-Feature:** Every module, 3D scene family, or subsystem must be organized into dedicated folders with focused, single-responsibility files (sub-components, composables, geometry builders, helpers, types)—even for single-use sections when extracting them keeps parent files clean and readable.
   - **Reuse First:** Repeated UI controls, overlays, and engineering widgets (e.g., `WellDepthNavigator.vue`, toolbars, cards) must live in shared components rather than being duplicated across modules.
