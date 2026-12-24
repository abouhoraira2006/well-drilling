---
name: well-suite-execution
description: Mandatory engineering workflow, scope discipline, 3D/2D asset rules, bilingual oilfield terminology, and verification gate for the Well Drilling & Petroleum Engineering Suite (Tauri v2 + Rust + Vue 3 + Three.js).
---

# Well Suite — Project Execution Skill

Follow these rules strictly on every task in this repository.

## 1. Pre-Flight Context
- Always read `AGENTS.md` and `Docs/PROJECT_ARCHITECTURE.md` before editing code.
- Read `Docs/ROADMAP.md` or the referenced spec file when implementing a milestone or module.

## 2. Strict Scope & Batch Discipline
- Execute ONLY the explicitly requested batch, module, or refactor pass.
- Do NOT start future batches, rewrite unrelated modules, or mix refactors with new features.
- Never touch Rust physics (`src-tauri/src/physics/`) or `.wdr` persistence (`src-tauri/src/workspace.rs`) unless explicitly requested.
- Never run `git commit`, `git push`, or `scripts/release.mjs` unless explicitly instructed in the prompt.

## 3. 3D Models & 2D Schematics Rules
- Include a concise 6–8 line **Model Definition Card** header comment in every new 3D model `.ts` file.
- Use shared `+Y` well axis, `src/three/models/shared.ts` PBR materials, ~20k triangle budget, and explicit `disposeObject3D()` GPU cleanup.
- Use opaque machined cutaways with clear material contrast (steel vs. dark matte elastomer vs. distinct internals); avoid foggy stacked transparent tubes.
- Tag interactive sub-parts with localized `userData` keys (`equipmentId`, `partId`, `partNameKey`, `partRoleKey`).
- Build matching data-driven 2D SVG schematics wired to Dark Industrial & Light Lab theme tokens and the show/hide annotations toggle.
- Enforce engineering honesty: mark representative models as `confidence: "representative"`, NEVER invent API/OEM certifications, pressure/temperature ratings, or explosive/firing recipes.

## 4. UI, RTL & Bilingual Oilfield Terminology
- Preserve native desktop IDE feel (Android Studio / Blender style): sharp `2px–4px` radii, `1px` hairlines, `user-select: none` on chrome, `tabular-nums` on telemetry, and on-demand WebGL rendering (no idle `requestAnimationFrame` loops).
- Never use `transform: scaleX(-1)` on `[dir="rtl"]` or layout containers; use CSS logical properties (`inset-inline-*`, `border-inline-*`, `text-align: start`).
- Use authentic oilfield Arabic paired with recognized English names/acronyms (`BOP`, `SPM`, `SCSSV`, `SSCSV`, `BPV`, `SSD`, `X`, `XN`, `EUE`, `Packer`, `Liner`, `Choke`). Never use awkward literal translations or repeat "(تمثيلي)" in display titles.
- Maintain strict `ar` (RTL), `en` (LTR), and `fr` (LTR) localization parity.

## 5. Modular Architecture & File-Size Rule
- **Hard cap:** no source file (`.ts`, `.vue`, `.rs`, `.css`) may exceed **1,000 lines** (preferred target: **250–600 lines**).
- **Folder-per-Feature:** organize every module, 3D scene family, and subsystem into dedicated folders with focused, single-responsibility files (sub-components, composables, geometry builders, helpers, types), even for single-use sections when extraction keeps parent files clean and readable.
- **Reuse First:** repeated UI controls, overlays, and engineering widgets (e.g., `WellDepthNavigator.vue`, toolbars, cards) live in shared components rather than being duplicated across modules.
- Preserve public import paths with thin re-export files when splitting existing modules.

## 6. Mandatory Verification Gate & Reporting
- Before finishing, always run:
  - Frontend changes: `bun run check && bun run build`
  - If Rust files were touched: `bun run check && bun run build && (cd src-tauri && cargo test)`
- Report concisely: modified/added files, key changes, and exact verification results.