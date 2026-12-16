# Hassi Messaoud Well Drilling Simulator & Explainer — Master Architecture Plan

## 1. Project Overview
- **App Name:** Hassi Messaoud Well Drilling Simulator (محاكي حفر الآبار - حاسي مسعود)
- **Tech Stack:** Tauri v2 (Desktop: Windows & Linux) + Rust (Physics & Engineering Engine) + Vue 3 + TypeScript + HTML5 Canvas / SVG + ECharts (or Chart.js).
- **UI Language:** Arabic (RTL) with standard English Petroleum Engineering terminology displayed alongside Arabic terms.
- **Design System:** Industrial Dark Mode (Deep Navy/Slate `#0B1120`, Oil-Gold `#F59E0B`, Safety-Orange `#EA580C`, Mud-Brown `#78350F`, Gas-Red `#EF4444`, Clean Engineering Monospace for telemetry numbers).

---

## 2. Realistic Hassi Messaoud Well Model (الجيولوجيا وبرنامج التغليف)

### 2.1 Geological Stratigraphy (0m to 3,500m TVD)
| Depth (m) | Formation (الطبقة) | Lithology | Key Drilling Characteristics & Hazards |
| :--- | :--- | :--- | :--- |
| `0 – 250` | **Mio-Pliocene** | Unconsolidated Sand & Clay | Surface losses, washouts, loose formations. |
| `250 – 1,100` | **Senonian / Turonian / Cenomanian** | Limestone, Dolomite, Anhydrite | Lost circulation zones (vuggy limestone). |
| `1,100 – 1,600` | **Albian (الألبيان)** | Sandstone Aquifer | **Critical freshwater aquifer** — must be isolated by casing & cement. |
| `1,600 – 2,400` | **Jurassic / Lias** | Carbonates, Shales, Evaporites | Shale swelling/instability, moderate pore pressure. |
| `2,400 – 3,150` | **Trias Salifère (الملح الثلاثي)** | Massive Halite (Salt) & Anhydrite | **Salt creep (زحف الملح)**, requires Oil-Based Mud (OBM) or Salt-Saturated Mud & high Mud Weight (~1.90–2.10 g/cm³). |
| `3,150 – 3,300` | **Trias Argilo-Gréseux (TAG)** | Shales & Tight Sandstone | High-pressure transition zone, caprock seal. |
| `3,300 – 3,500` | **Cambrian (Ra / Ri Reservoir)** | Quartzitic Sandstone | **Target Oil Reservoir** — High Pressure / High Temperature (HPHT: ~115°C–125°C, ~450–480 bar), hard abrasive rock. |

### 2.2 Standard Casing & Hole Size Program (برنامج الحفر والتغليف)
1. **Conductor Pipe:** `26"` hole → `18-5/8"` Casing (0 – 100m).
2. **Surface Casing:** `17-1/2"` hole → `13-3/8"` Casing (0 – 1,650m, isolates Albian aquifer).
3. **Intermediate Casing:** `12-1/4"` hole → `9-5/8"` Casing (0 – 3,200m, isolates Trias Salt).
4. **Production Hole / Liner:** `8-1/2"` hole → `7"` Production Liner (3,150 – 3,500m, penetrates Cambrian Ra/Ri).

---

## 3. Interactive Field Equipment Inspector (نظام فحص المعدات الميداني)
Every piece of equipment visible on the Rig Canvas or Solids Control Diagram must be **interactive**:
- **Hover State:** Highlights the equipment with a glowing engineering outline + floating quick tooltip showing Name (AR/EN) and live status (e.g., `Active - 120 SPM` or `Standby`).
- **Click State (Field Engineer Side Drawer - اللوحة الجانبية للمهندس):** Opens a sleek slide-over panel on the left/right containing real rig-floor data as if the user is a drilling engineer standing on site:
  1. **Header:** Equipment Name (Arabic & English), System Category (Hoisting, Rotating, Circulation, Well Control, Solids Control).
  2. **Visual Schematic:** Clean zoomed-in vector/SVG illustration of the component with labeled internal parts.
  3. **Technical Specifications & Dimensions (المواصفات والمقاسات الحقيقية):**
     - Model/Type, Working Pressure Rating (psi/bar), Dimensions/Capacity, Power Rating (HP/kW), API Standard.
  4. **Live Operating Telemetry (القراءات الحية):** Dynamic values synced with the simulation (e.g., Pump Pressure, Flow Rate, RPM, Mesh Size, Torque, Temperature).
  5. **Operational Function & Field Notes (الوظيفة وملاحظات الحقل):** Concise explanation of how it works, when it is used, and critical safety/maintenance checks (e.g., BOP pressure testing, Shaker screen inspection).

### Equipment Inventory to Include:
- **Hoisting System:** Derrick/Mast (2000 HP Rig), Crown Block, Traveling Block, Hook, Drawworks, Dead-line Anchor.
- **Rotating System:** Top Drive (TDS-11SA), Drill Pipe (`5"` Grade G-105), HWDP, Drill Collars (`8"` / `6-1/2"`), Stabilizers, Drill Bits (Tri-Cone & PDC `12-1/4"` / `8-1/2"`).
- **Well Control (BOP Stack - 10,000 psi):** Annular Preventer, Pipe Rams, Blind/Shear Rams, Choke Manifold, Kill Line, Accumulator Unit (Koomey Unit).
- **Circulation & Mud Lab:** Triplex Mud Pumps (2x 1600 HP), Standpipe & Rotary Hose, Active Mud Pits, Mud Agitators, Mixing Hopper (Barite/Bentonite).
- **Solids Control System (آلات تصفية سائل الحفر - Full Animated Flow):**
  1. **Possum Belly / Flow Line**
  2. **Shale Shaker (الهزاز الصخري):** Vibrating screens (API 80 to API 200), removes coarse cuttings (>74 µm).
  3. **Vacuum Degasser (نازع الغازات):** Removes entrained gas bubbles to restore mud density.
  4. **Desander (نازع الرمال):** 10"–12" Hydrocyclones, removes sand (40–74 µm).
  5. **Desilter (نازع الطمي):** 4" Hydrocyclones, removes silt (15–40 µm).
  6. **Mud Cleaner & Decanting Centrifuge (الطرد المركزي):** Ultra-fine solids separation (2–10 µm) & Barite recovery.

---

## 4. Core Application Modules

### Module A: Interactive Drilling Movie (محاكاة الحفر كفيديو تفاعلي)
- Works like a video player: **Play / Pause / Replay / Speed (0.5x, 1x, 2x, 4x) / Timeline Scrubber / Chapter Jumps**.
- **Synchronized 2D Cross-Section Canvas (60 FPS):**
  - Surface rig + animated mud flow down drill string → through bit nozzles → carrying rock cuttings up the annulus → through solids control.
  - Real-time bit advancement through Hassi Messaoud formations.
  - Animated **Casing Running & Cementing** (cement slurry pumped down, wiper plugs, displaced into annulus).
  - Live Arabic/English educational narration subtitles synced to each chapter.
- **Chapters:**
  1. Rig Up & Spudding (`0 – 100m`)
  2. Surface Section & Protecting the Albian Aquifer (`100 – 1,650m`)
  3. Intermediate Section & Crossing the Trias Salt (`1,650 – 3,200m`)
  4. Casing & Primary Cementing (`9-5/8"` Casing)
  5. Production Section & Drilling into Cambrian Reservoir (`3,200 – 3,500m`)
  6. Well Control Event Simulation (Optional toggle: Simulate a Gas Kick & BOP Shut-in).

### Module B: Rust Petroleum Engineering Physics Engine (`src-tauri/src/physics/`)
All calculations run in Rust and are exposed via `#[tauri::command]`:
1. **Hydraulics & Pressures (`hydraulics.rs`):**
   - Hydrostatic Pressure: $P_h = 0.052 \times MW \times TVD$ (and Metric: $P_h = \frac{\rho \cdot g \cdot h}{10^5}$ in bar).
   - Equivalent Circulating Density: $ECD = MW + \frac{\Delta P_{annular}}{0.052 \times TVD}$.
   - Bit Hydraulics: Nozzle Velocity ($V_n$), Bit Pressure Drop ($\Delta P_b$), Hydraulic Horsepower ($HHP$), Jet Impact Force ($F_j$).
   - Annular Velocity ($V_a$) & Cuttings Slip Velocity ($V_s$) → Transport Ratio.
2. **Geomechanics & Well Control (`geology.rs`):**
   - Depth-indexed profiles for **Pore Pressure ($P_p$)**, **Fracture Pressure ($P_f$)**, and **Overburden Stress ($S_v$)** tailored to Hassi Messaoud.
   - Real-time **Safety Envelope Check**:
     - If $P_h < P_p$ → **KICK ALERT** (Influx rate calculation, Pit Gain).
     - If $ECD > P_f$ → **LOST CIRCULATION ALERT** (Fracture warning).
   - Kill Mud Weight ($KMW$) calculation for Well Control.
3. **Drilling Fluid Rheology (`rheology.rs`):**
   - Bingham Plastic Model: $PV = \theta_{600} - \theta_{300}$, $YP = \theta_{300} - PV$, $\tau = YP + PV \cdot \gamma$.
   - Power Law Model: Flow Behavior Index ($n$) & Consistency Index ($K$).
   - Shear Stress vs. Shear Rate curve generation.
4. **Drilling Mechanics (`drilling.rs`):**
   - Rate of Penetration ($ROP$) model based on $WOB$, $RPM$, Formation Hardness (per layer), and Overbalance pressure.
   - Hookload (Buoyancy Factor $BF = 1 - \frac{MW}{65.4}$) & Torque estimation.

### Module C: Engineering Lab & Live Telemetry Dashboard
- Interactive Sliders: Mud Weight ($\text{g/cm}^3$ / $\text{ppg}$), Pump Flow Rate ($\text{L/min}$ / $\text{GPM}$), WOB ($\text{tons}$ / $\text{klbs}$), RPM, Plastic Viscosity ($PV$), Yield Point ($YP$).
- Live Synchronized Charts:
  1. **Pressure Window vs. Depth** ($P_p$, $P_h$, $ECD$, $P_f$).
  2. **Rheology Curve** (Shear Stress vs. Shear Rate).
  3. **Driller's Console (لوحة الحفار):** Digital gauges for Depth, ROP, SPP (Standpipe Pressure), Hookload, Torque, Pit Volume, and Gas Units.

---

## 5. Phased Implementation Roadmap (مراحل التنفيذ)

- **Phase 1: Rust Physics Core & Data Models**
  - Create `src-tauri/src/physics/` (`geology.rs`, `hydraulics.rs`, `rheology.rs`, `drilling.rs`, `equipment.rs`).
  - Define Hassi Messaoud formations, casing program, and full equipment technical database.
  - Expose Tauri commands & verify compilation (`cargo check`).
- **Phase 2: App Shell, Navigation & Field Equipment Inspector**
  - Build RTL Arabic dark-mode UI shell, top/side navigation, and Pinia/reactive state store.
  - Build the reusable **Equipment Side Drawer** (`EquipmentDrawer.vue`) with hover/click inspection, SVG schematics, specs, and live telemetry.
- **Phase 3: Interactive Drilling Movie (Canvas Animation Player)**
  - Build `DrillingCanvas.vue` with Play/Pause/Scrubber/Speed/Chapters.
  - Animate rig components, drill string, mud circulation, rock cuttings, Hassi Messaoud strata, casing/cementing, and clickable equipment hotspots directly on the canvas.
- **Phase 4: Solids Control Dedicated Explorer**
  - Build `SolidsControlDiagram.vue` showing the animated mud cleaning chain (Shale Shaker → Degasser → Desander → Desilter → Centrifuge → Active Pits) with particle size filtering animation and clickable equipment cards.
- **Phase 5: Engineering Lab, Live Charts & Kick Simulation**
  - Build `EngineeringLab.vue` with interactive parameter sliders, real-time ECharts/Chart.js plots (Pressure Window & Rheology), Driller's Console, and Kick/Lost Circulation alerts.