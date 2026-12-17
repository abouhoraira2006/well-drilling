# Project Agent Instructions — Well Drilling & Petroleum Engineering Suite

Read `.agents/rules/project-guidelines.md` and `Docs/ROADMAP.md` before making any changes.

Quick summary of mandatory conventions:
1. Use `bun` (never `npm`), `vue-i18n` (`ar`/`en`/`fr`), `lucide-vue-next` icons (no emojis), and `src/styles/tokens.css`.
2. Route all Tauri IPC calls through `src/core/physicsBridge.ts`.
3. Register new modules in `src/modules/registry.ts` and new 3D models in `src/three/models/registry.ts`.
4. Keep all geological/operational state machines strictly sequential and 100% physics-driven; never break `src-tauri/src/physics/` or `Reset to Default`.
5. Update `meta/CHANGELOG.md` (English) for notable changes and verify every change with `bun run build` and `(cd src-tauri && cargo check)`.
