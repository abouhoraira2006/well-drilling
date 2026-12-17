# Well Drilling — Hassi Messaoud 3D Drilling & Well Control Simulator

A high-precision desktop **Petroleum Engineering & Well Control Simulator** built with **Rust**, **Tauri v2**, **Vue 3**, **TypeScript**, and **Three.js**. Modeled on the geological and operational profile of the **Hassi Messaoud (HMD) oilfield** (`0 – 3,500 m TVD`), the application is architected as a modular suite evolving toward full-lifecycle petroleum engineering simulation (**Well Drilling**, **Well Completion**, **Well Testing**, **Reservoir Simulation**, and **Sandbox**).

---

## 1. Academic & Petroleum Engineering Scope

### Geological Column (`0 – 3,500 m TVD` — Hassi Messaoud Profile)
The physics engine models seven authentic stratigraphic formations with depth-dependent pore pressure ($P_p$), fracture gradient ($P_f$), rock hardness, and temperature profiles:
1. **Mio-Pliocene (`0 – 250 m`)** — Unconsolidated surface sands/clays (`18-5/8"` surface casing shoe at `100 m`).
2. **Senonian / Turonian / Cenomanian (`250 – 1,100 m`)** — Carbonates & dolomites with intermediate lost-circulation risk.
3. **Albian (`1,100 – 1,600 m`)** — High-permeability sandstone aquifer.
4. **Jurassic / Liassic (`1,600 – 2,400 m`)** — Evaporitic/carbonate transition (`13-3/8"` intermediate casing shoe at `1,650 m` + `LOT`).
5. **Trias Salifère (`2,400 – 3,150 m`)** — Halite/salt section exhibiting **Salt Creep** and stuck-pipe risk if Mud Weight drops below `1.85 g/cm³`.
6. **Trias Argilo-Gréseux / TAG (`3,150 – 3,300 m`)** — Shaly sandstone caprock (`9-5/8"` production casing shoe at `3,200 m` + `LOT`).
7. **Cambrian Ra / Ri Reservoir (`3,300 – 3,500 m`)** — High-pressure abrasive sandstone hydrocarbon reservoir (`7"` production liner).

### Core Engineering & Physics Models
- **Drilling Mechanics & Wear:** Rate of Penetration (`ROP`), Weight on Bit (`WOB`), Rotary Speed (`RPM`), Torque, Hookload, and formation-hardness-weighted PDC bit wear + drill pipe fatigue.
- **Drilling Hydraulics & Rheology:** Plastic Viscosity (`PV`), Yield Point (`YP`), Bingham Plastic & Power-Law models, Standpipe Pressure (`SPP`), Equivalent Circulating Density (`ECD`), annular velocity vs. cuttings slip velocity (modeling cuttings pack-off when `SPM` is insufficient).
- **Well Control (IWCF Standard):**
  - Hydrostatic vs. Formation Pore Pressure monitoring (`Ph < Pp` triggers organic gas influx).
  - Leak-Off Test (`LOT`), Equivalent Mud Weight (`EMW`), and Maximum Allowable Annular Surface Pressure (`MAASP`).
  - Shut-in procedures (`Annular`, `Pipe Rams`, `Shear Rams`, `HCR Choke`), `SIDPP` / `SICP` stabilization, and automated **Kill Sheet** (`KMW`, `ICP`, `FCP`, circulation strokes).
  - **Driller's Method** (1st & 2nd circulation) with real-time gas migration and **Boyle's Law** ($P_1 V_1 = P_2 V_2$) bubble expansion.
- **Organic Parameter-Driven Hazard Engine:** Gas Kicks, Surface Blowout escalation, Salt Creep, Lost Circulation, Cuttings Pack-off, and Swab/Surge pressures emerge directly from driller parameters rather than artificial scripted triggers.

---

## 2. Technical Architecture & Stack

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Desktop Runtime** | **Tauri v2** | Native windowing, IPC bridge, NSIS Windows installer, signed auto-updater (`tauri-plugin-updater`, `tauri-plugin-process`). |
| **Physics Backend** | **Rust (`src-tauri/src/physics/`)** | Deterministic simulation core: `geology.rs`, `hydraulics.rs`, `rheology.rs`, `drilling.rs`, `equipment.rs`, `campaign.rs`. |
| **3D Visualization** | **Three.js (`src/three/`)** | PBR-lit CAD rig floor, Derrick, Top Drive, BOP stack, Mud Pumps, Shale Shakers, proportional `0–3,500 m` subsurface cutaway, and `BIT CAM` PiP. |
| **Frontend UI** | **Vue 3 + TypeScript + Vite** | Reactive store (`sim3dStore.ts`), dual-module workspace (`Drilling Construction` & `Well Control IWCF`), SVG engineering plots, and Arabic RTL interface. |
| **CI/CD & Updates** | **GitHub Actions + Releases** | Automated `windows-latest` builds via `tauri-apps/tauri-action@v0`, generating signed `-setup.exe` installers and `latest.json`. |

### Project Structure
```text
├── .github/workflows/release.yml   # Automated signed Windows NSIS & Release pipeline
├── meta/
│   ├── CHANGELOG.md                # English Keep-a-Changelog release history (bundled offline)
│   └── README.md                   # Academic & technical documentation
├── scripts/release.mjs             # Synchronizes version across package.json, tauri.conf.json, Cargo.toml
├── src/
│   ├── three/                      # RigScene.ts, RigModels.ts, SubsurfaceWellbore.ts, BitCamScene.ts
│   ├── stores/                     # sim3dStore.ts (campaign loop, adaptive time-warp, Rust IPC)
│   └── components/                 # TopStepTracker, AppUpdater, ChangelogModal, RigSite3DView, BopChokeView, etc.
└── src-tauri/
    ├── src/physics/                # Modular Rust petroleum physics engine
    ├── capabilities/default.json   # Tauri v2 updater & process permissions
    └── tauri.conf.json             # Bundle (NSIS), updater endpoint & signing pubkey
```

---

## 3. Development, Release & Rollback Workflow

### Local Development
```bash
bun install
bun run build          # TypeScript check (vue-tsc) + Vite bundle
bun run tauri dev      # Launch full desktop app with Rust backend
```

### Publishing a New Release
1. Update `meta/CHANGELOG.md` with the new version section (`## [X.Y.Z] - YYYY-MM-DD`).
2. Synchronize versions across all manifests:
   ```bash
   node scripts/release.mjs 0.2.0
   ```
3. Commit, tag, and push to trigger GitHub Actions:
   ```bash
   git add -A && git commit -m "chore(release): v0.2.0"
   git tag v0.2.0 && git push && git push --tags
   ```

### Version Rollback
- **For End-Users / Evaluators:** Open the in-app **Version History** modal (click the version badge in the top header) and click **GitHub Releases** to download any previous `-setup.exe` installer directly.
- **For Developers (Git):** Check out any tagged release to inspect or rebuild that exact snapshot:
  ```bash
  git checkout v0.1.0
  ```
