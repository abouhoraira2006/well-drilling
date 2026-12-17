# Well Drilling — 3D Petroleum Drilling & Well Control Simulator

An open-source desktop **3D Petroleum Drilling & Well Control Engineering Simulator** modeled on the geological and operational profile of the **Hassi Messaoud (HMD) oilfield** (`0 – 3,500 m TVD`). Built with **Tauri v2**, **Rust**, **Vue 3**, **TypeScript**, and **Three.js**.

---

## Key Features & Modules

- **Well Drilling Construction:** Sequential drilling workflow across seven Hassi Messaoud stratigraphic formations (`0 – 3,500 m TVD`) with surface, intermediate, and production casing & cementing stages, Leak-Off Tests (`LOT`), and organic parameter-driven geohazards (Salt Creep, Lost Circulation, Cuttings Pack-off, Swab/Surge).
- **Well Control (IWCF Standard):** Hydrostatic vs. pore pressure monitoring, BOP shut-in procedures (`Annular`, `Pipe Rams`, `Choke HCR`), `SIDPP` / `SICP` stabilization, automated Kill Sheet calculations (`KMW`, `ICP`, `FCP`), and Driller's Method circulation with real-time gas migration.
- **Prototype 3D Equipment Library:** Interactive Three.js equipment inspector with procedural CAD-style 3D models (`Derrick`, `Top Drive`, `BOP Stack`, `Mud Pumps`, `Shale Shakers`, `PDC Drill Bit`, etc.).
- **Multi-Language Interface:** Full localization in **Arabic (`AR`, RTL)**, **English (`EN`, LTR)**, and **French (`FR`, LTR)** while preserving standard petroleum engineering abbreviations (`BOP`, `SPP`, `SIDPP`, `SICP`, `BHP`, `ECD`, `MW`, `ROP`, `WOB`, `RPM`, `SPM`, `LOT`, `MAASP`, `PDC`, `IWCF`).
- **Automated Test Suites:** Deterministic Rust physics unit tests (`cargo test`) and frontend TypeScript/Vitest checks (`vue-tsc`, `vitest`).

---

## Architecture & Build From Source

| Layer | Technology | Location |
| :--- | :--- | :--- |
| **Desktop Runtime** | Tauri v2 | `src-tauri/` |
| **Physics Engine** | Rust | `src-tauri/src/physics/` |
| **3D Visualization** | Three.js | `src/three/` |
| **Frontend UI** | Vue 3 + TypeScript + Vite | `src/` |

### Prerequisites
- [Bun](https://bun.sh/) (latest)
- [Rust](https://www.rust-lang.org/tools/install) (stable toolchain)
- Platform prerequisites for [Tauri v2](https://v2.tauri.app/start/prerequisites/) (e.g., WebView2 & MSVC Build Tools on Windows)

### Build & Verification Commands

```bash
# 1. Install frontend dependencies
bun install

# 2. Run all checks (TypeScript typecheck, Vitest suite, and Rust physics unit tests)
bun run check

# 3. Build frontend production bundle
bun run build

# 4. Build native Tauri desktop installer
bun run tauri build
```

---

## Releases & CI/CD

Windows installers (`-setup.exe`) and updater manifests (`latest.json`) are built automatically via GitHub Actions ([`.github/workflows/release.yml`](.github/workflows/release.yml)) from tagged commits (`v*.*.*`) only after all Rust physics tests, TypeScript checks, Vitest suites, and production frontend builds pass.

---

## Code Signing Policy

Free code signing is intended to be provided by **SignPath.io**, using a certificate issued by the **SignPath Foundation**.

- **Committers & Reviewers:** Hammi Abou Houraira (`abouhoraira2006`, [hammi.is-a.dev](https://hammi.is-a.dev))

---

## License

Copyright (C) 2026 Hammi Abou Houraira (`abouhoraira2006`)

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see the [`LICENSE`](./LICENSE) file for the full license text.
