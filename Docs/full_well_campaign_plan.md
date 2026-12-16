# Hassi Messaoud Drilling Simulator — Module 5: Full-Well Campaign Plan (v3.0)

## 1. Objective & Integration Rules

Add a **5th independent view** in `SideNav.vue` named **«حملة الحفر المتكاملة | Full-Well Campaign»** (`FullWellCampaignView.vue`).

* **Non-Destructive Integration:** Keep all 4 existing modules (`EquipmentInspectorView`, `DrillingSimulatorView`, `SolidsControlDiagram`, `EngineeringLab`) completely intact.
* **Reuse Existing Rust Core:** Build a new Rust module `src-tauri/src/physics/campaign.rs` that reuses `geology.rs`, `hydraulics.rs`, `rheology.rs`, and `drilling.rs` without breaking existing Tauri commands.
* **UI Language:** Arabic (RTL) with standard English Petroleum Engineering terminology and `.mono` tabular numerals.

---

## 2. Operational State Machine (`CampaignState`)

The full-well campaign drills continuously from **`0 m` to `3,500 m` TVD** through all 7 Hassi Messaoud formations and 4 casing intervals (`100 m`, `1,650 m`, `3,200 m`, `3,500 m`).

Supported operational states:
1. **`Drilling`:** Continuous bit advancement with real-time `Bit Wear`, `Pipe Fatigue`, and `Cuttings Loading`.
2. **`Connection`:** Auto or manual pause every `9.5 m` (`Joint`) or `28.5 m` (`Stand`) to add drill pipe.
3. **`TrippingOut (POOH)` & `TrippingIn (RIH)`:** Triggered to replace a worn-out drill bit (`Bit Health <= 15%`) or a washed-out drill pipe joint. Calculates **Swab** (during POOH) and **Surge** (during RIH) bottom-hole pressures.
4. **`CasingAndCementing`:** Triggered upon reaching each casing setting depth (`100 m`, `1,650 m`, `3,200 m`).
5. **`LeakOffTest (LOT)`:** Performed after drilling `5 m` below each new casing shoe (`105 m`, `1,655 m`, `3,205 m`) to determine Formation Integrity (`LOT EMW`) and **MAASP**.
6. **`KickShutIn`:** Active influx detected (`Flow Out > Flow In`, `Pit Gain > 0`); user closes BOP, reads `SIDPP` / `SICP`, pumps `Kill Mud Weight (KMW)` via `Choke Manifold` while keeping casing pressure `< MAASP`.
7. **`Blowout`:** Triggered if a Kick is left uncontrolled (BOP open too long, gas reaches surface, or `SICP > MAASP` fracturing the casing shoe). Displays visual blowout state, engineering failure root-cause report, and a **"Restore Last Safe Checkpoint"** button.

---

## 3. Rust Backend Physics (`src-tauri/src/physics/campaign.rs`)

Expose new Tauri commands (`step_campaign_tick`, `run_lot_step`, `trigger_campaign_event`, `replace_bit_or_pipe`) implementing:

### 3.1 Bit Wear & Pipe Fatigue / Washout
* **Bit Health (`0.0%` – `100.0%`):**
  $$\Delta \text{Wear} = k_{\text{bit}} \cdot \text{Hardness}^{1.4} \cdot \left(\frac{\text{WOB}}{15}\right)^{1.1} \cdot \left(\frac{\text{RPM}}{100}\right)^{0.9} \cdot \Delta t$$
  * As `Bit Health` drops, effective `ROP` degrades proportionally and `Torque` / `MSE` increase.
* **Drill Pipe Fatigue & Washout:**
  * Cumulative fatigue index (`0%` – `100%`) driven by cyclic bending, dogleg severity, and high torque.
  * When a **Pipe Washout** occurs, `SPP` drops suddenly by `15%–30%` at constant `SPM`, and `Bit HHP` drops, requiring `POOH` to replace the damaged joint.

### 3.2 Swab & Surge Pressure (During Tripping)
* Approximated from tripping speed $v_{\text{trip}}$ ($\text{m/min}$), mud plastic viscosity ($PV$), yield point ($YP$), and annular clearance $(D_h - D_p)$:
  $$\Delta P_{\text{swab/surge}} = f(v_{\text{trip}}, PV, YP, D_h, D_p, \text{Depth})$$
* **POOH (Swab):** $BHP = P_h - \Delta P_{\text{swab}}$. If $BHP < P_p$, a **Swab Kick** is triggered!
* **RIH (Surge):** $BHP = P_h + \Delta P_{\text{surge}}$. If $BHP > P_f$, **Lost Circulation** is triggered!

### 3.3 Leak-Off Test (`LOT`) & `MAASP`
* While pumping slowly at `0.25–0.5 bbl/min` with BOP closed:
  * Surface pressure rises linearly with pumped volume until reaching **Leak-Off Pressure (`LOP`)** (derived from formation fracture gradient at the casing shoe).
  * **Leak-Off EMW:**
    $$\text{EMW}_{\text{LOT}} = \text{MW} + \frac{\text{LOP}_{\text{bar}}}{0.0981 \times \text{TVD}_{\text{shoe}}}$$
  * **Maximum Allowable Annular Surface Pressure (`MAASP`):**
    $$\text{MAASP}_{\text{bar}} = (\text{EMW}_{\text{LOT}} - \text{MW}_{\text{current}}) \times 0.0981 \times \text{TVD}_{\text{shoe}}$$

### 3.4 Kick Escalation & Blowout Physics
* Gas influx volume expands as it migrates upward using Boyle's Law ($P_1 V_1 = P_2 V_2$).
* Tracks `influx_volume_m3`, `gas_top_depth_m`, `flow_out_pct`, `pit_gain_m3`, `sidpp_bar`, and `sicp_bar`.
* **Blowout Condition:** Triggered if `gas_top_depth_m <= 0` with BOP open, OR if `sicp_bar > maasp_bar` causing underground/surface shoe failure.

---

## 4. UI Layout (`FullWellCampaignView.vue`)

A clean 3-column / top-to-bottom industrial layout:

### 4.1 Center-Left: Connected End-to-End Hydraulic Loop (`ConnectedRigLoop.vue`)
A unified interactive SVG schematic connecting **every major system in one continuous closed loop**:
* **Active Mud Pits** (live fluid level / Pit Gain gauge) → **Triplex Mud Pumps** → **Standpipe** → **Top Drive / Rotary Table** → **Drill String** (shows Washout leak animation if active) → **Drill Bit** (color shifts from steel to worn red as Bit Health drops) → **Annulus** (animated cuttings & expanding gas bubbles) → **BOP Stack** → **Flow Line / Choke Manifold** → **Shale Shaker** → back to **Active Mud Pits**.
* During **Blowout**, displays high-velocity mud/gas eruption at the rig floor, flashing red alarms, and an engineering **Post-Incident Root Cause Modal**.

### 4.2 Right Column: Drilling Engineer Data Panel (`EngineerDataPanel.vue`)
Live-updating, categorized engineering telemetry panel with a **"تصدير سجل الحفر (Export Drilling Log CSV/JSON)"** button:
1. **Drilling Mechanics & Asset Health:** `MD/TVD`, `ROP`, `WOB`, `RPM`, `Torque`, `MSE`, **`Bit Health (%)`**, **`Pipe Fatigue (%)`**, `Bit Hours`.
2. **Hydraulics & Flow Balance:** `SPP`, `Flow In` vs. `Flow Out (L/min & %)`, `ECD`, `Annular Velocity`, `Swab / Surge (bar)`.
3. **Well Control & LOT:** `BHP`, `Pore / Frac Pressure`, `LOT EMW`, `MAASP (bar)`, `Pit Gain (m³)`, `Gas Units (ppm)`, `SIDPP / SICP`, `KMW`.
4. **Campaign Operations:** Current State badge, `Stands in Hole`, `Next Casing Depth`, `Rig Time (hrs)`.

### 4.3 Bottom Bar: Campaign Command & Test Controls (`CampaignControls.vue`)
* **Simulation Controls:** `Start / Pause`, Speed (`1x`, `5x`, `20x`, `50x` for fast full-well drilling), `Save Checkpoint / Restore`.
* **Operational Actions:** `POOH (Change Bit / Pipe)`, `RIH`, `Run Casing & Cement`, `Run LOT`, `Tripping Speed Slider`.
* **Emergency & Test Triggers:** `Test Pipe Washout`, `Trigger Gas Kick`, `Simulate Blowout`, `Shut-In BOP & Open Choke`, `Pump Kill Mud`.
* **Interactive LOT Chart Modal/Drawer:** Live SVG plot of **Surface Pressure (bar) vs. Volume Pumped (L)** showing the linear elastic region and the Leak-Off Point (`LOP`) inflection.

---

## 5. Phased Implementation Roadmap (مراحل التنفيذ)

* **Campaign Phase 1: Rust Campaign Physics Engine (`campaign.rs`)**
  * Implement `CampaignState`, Bit Wear, Pipe Fatigue/Washout, Swab/Surge, LOT/MAASP, and Kick-to-Blowout escalation in `src-tauri/src/physics/campaign.rs`.
  * Register Tauri commands in `lib.rs` and add unit tests (`cargo test`).

* **Campaign Phase 2: Page Shell, Navigation & Drilling Engineer Data Panel**
  * Add the 5th navigation item in `SideNav.vue`.
  * Build `FullWellCampaignView.vue`, `EngineerDataPanel.vue` (all 4 telemetry groups + log export), and `CampaignControls.vue`.

* **Campaign Phase 3: Connected End-to-End Rig Loop SVG**
  * Build `ConnectedRigLoop.vue` showing the complete closed fluid circuit (Pits → Pumps → Standpipe → Top Drive → String → Bit → Annulus → BOP → Choke/Flowline → Shaker → Pits) with live flow animations, bit wear visual, and washout indicator.

* **Campaign Phase 4: LOT Interactive Chart, Tripping & Blowout Scenario**
  * Build the live `LOT` Pressure-vs-Volume chart panel, `POOH/RIH` tripping animation with Swab/Surge warnings, and the `Kick → Blowout` escalation + Post-Incident Engineering Report modal.