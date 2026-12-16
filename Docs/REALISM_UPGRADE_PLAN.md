# Hassi Messaoud Drilling Simulator — Realism & Mechanical Upgrade Plan (v2.0)

## 1. Objective & Core Philosophy
Upgrade the existing `DrillingCanvas.vue` from a simplified symbolic block diagram into an **authentic, multi-viewport Industrial SCADA / 2D Mechanical Cutaway Simulator** inspired by IWCF / Wellwatch / DrillSIM training simulators.

- **DO NOT rewrite the Rust physics backend (`src-tauri/src/physics/`).** Keep all existing Tauri commands (`simulate_drilling_telemetry`, `evaluate_well_control`, etc.) intact and bind them directly to the new mechanical controls and animated viewports.
- **Zero Block Diagrams:** Replace all plain rectangles/text boxes (like the red rectangle BOP or text-box Mud Pumps/Shale Shaker) with **detailed, layered SVG / Canvas mechanical cutaways** featuring steel gradients, flanges, bolts, hydraulic pistons, moving valves, rotating gears, and realistic fluid/cuttings flow.
- **UI Language:** Arabic (RTL) with standard English/French oilfield terms where appropriate (e.g., `القرص الدوار (Rotary Table / Table de Rotation)`, `فكاش الأنابيب (Iron Roughneck)`, `مكدس مانع الانفجار (BOP Stack)`).

---

## 2. New Multi-Viewport Simulator Layout (`DrillingSimulatorView.vue`)

Instead of squeezing a 45m derrick and a 3,500m wellbore into one tiny canvas, divide the main simulator screen into **4 synchronized live viewports**:

```
┌───────────────────────────┬───────────────────────────┬──────────────────┐
│  1. RIG FLOOR CLOSE-UP    │  2. BOP CUTAWAY & SURFACE │ 3. WELLBORE &    │
│  (Rotary Table, Slips,    │  (Real Annular/Ram BOP,   │    BIT ZOOM      │
│   Top Drive, Iron         │   Triplex Mud Pumps,      │ (Hassi Messaoud  │
│   Roughneck, Pipe Conn.)  │   Vibrating Shale Shaker) │  Strata + PDC)   │
├───────────────────────────┴───────────────────────────┴──────────────────┤
│  4. INTERACTIVE DRILLER'S CONSOLE & KOOMEY BOP PANEL                     │
│  (Martin-Decker Gauge, Drawworks Lever, RPM Dial, Pump 1&2, BOP Buttons) │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Mechanical Specifications per Viewport

### Viewport 1: Rig Floor Close-Up (`RigFloorViewport.vue`)
A zoomed-in mechanical SVG/Canvas view of the **Rig Floor (أرضية الحفر)** showing:
1. **Rotary Table (`Table de Rotation`):**
   - Heavy steel housing mounted flush on the rig floor with a rotating **Master Bushing** and **Kelly Bushing** (or Top Drive pass-through).
   - Visible rotation animation synced to live `RPM`.
2. **Manual/Power Slips (`الأسافين`):**
   - Segmented steel wedges with handles that physically **drop into the Rotary Table bowl** to grip and suspend the drill pipe during connections, and lift out when drilling resumes.
3. **Top Drive (`TDS-11SA`) & Traveling Block:**
   - Detailed guide rails, motor housing, hydraulic bail/elevator links, and rotating quill moving vertically along the mast.
4. **Iron Roughneck (`فكاش الأنابيب الآلي`):**
   - Mounted on a swinging track next to the rotary table; slides forward to grip the `Tool Joint` with spinning rollers and torque wrench jaws.
5. **Interactive "Make a Connection" Sequence (عملية تركيب أنبوب جديد):**
   - Triggered manually via a dedicated **"تركيب أنبوب جديد (Make Connection)"** button (or automatically every `9.5 m` drilled).
   - **Animated 6-Step Sequence with live status indicator:**
     1. *Stop Drilling:* RPM drops to 0, Mud Pumps ramp down, Top Drive lifts the `Tool Joint` ~1m above the Rotary Table.
     2. *Set Slips:* Slips drop into the Rotary Table; Hookload drops to traveling block weight (~26 tons).
     3. *Break Out:* Iron Roughneck rolls in, clamps the tool joint, spins/breaks the Top Drive connection, and retracts.
     4. *Pick Up New Joint:* Top Drive elevates, picks up a fresh `9.5 m` Drill Pipe joint from the Mousehole/Pipe Rack, and stabs it into the box connection.
     5. *Make Up:* Iron Roughneck rolls in, spins and applies Make-Up Torque (animated torque gauge spike), then retracts.
     6. *Resume Drilling:* Top Drive lifts string slightly, Slips are pulled out, Pumps & RPM ramp back up, drilling continues!

### Viewport 2: BOP Stack Cutaway & Surface Mud System (`BopAndSurfaceViewport.vue`)
Split cleanly into two mechanical cutaway sub-panels:
1. **Real 10,000 psi BOP Stack Cutaway (أسفل أرضية الحفر - Cellar):**
   - Rendered top-to-bottom with heavy bolted API flanges, steel body gradients, and an internal cutaway showing the drill pipe passing through:
     - **Bell Nipple & Flow Line** (animated mud exiting toward the Shale Shaker).
     - **Annular Preventer (مانع الانفجار الحلقي):** Dome-shaped housing with an internal dark-rubber **Packing Element** that physically compresses inward to seal around the pipe when closed.
     - **Upper & Lower Pipe Rams:** Heavy horizontal hydraulic cylinders on both sides with visible pistons that slide inward to lock around the drill pipe.
     - **Blind / Shear Rams:** Bottom emergency rams with steel shear blades.
     - **Drilling Spool:** Side outlets with animated **HCR Choke Valve** and **Kill Valve** showing flow routing to the Choke Manifold during a Kick.
   - Clicking any BOP component opens the existing `EquipmentDrawer.vue` with its specs.
2. **Mechanical Surface Equipment (Animated):**
   - **Triplex Mud Pumps:** Cutaway showing **3 pistons/liners** reciprocating out-of-phase at a speed directly proportional to live `SPM` (Strokes Per Minute), with suction/discharge check valves pulsing.
   - **Shale Shaker:** Inclined vibrating screen deck oscillating at high frequency, with animated mud falling through the mesh into the sand trap and rock cuttings tumbling off the end into the cuttings chute.

### Viewport 3: Hassi Messaoud Wellbore & Downhole Bit Zoom (`WellboreBitViewport.vue`)
- **Left Strip (Wellbore Overview):** The 7 Hassi Messaoud formations (`0 – 3,500 m`), installed casing shoes (`18-5/8"`, `13-3/8"`, `9-5/8"`), and live bit position indicator.
- **Right/Bottom Inset (Downhole Bit Zoom):** A magnified mechanical cutaway of the bottom of the hole showing:
  - Rotating **PDC / Tri-Cone Drill Bit** with visible cutters/cones chewing into the rock texture of the current formation.
  - High-velocity **Mud Jets** shooting out of the bit nozzles.
  - Rock cuttings lifting up the annulus (and rising gas bubbles expanding if a **Gas Kick** is active).

### Viewport 4: Interactive Driller's Console & Koomey BOP Panel (`DrillersConsole.vue`)
A realistic bottom control desk that turns the user into the Driller:
- **Martin-Decker Weight Indicator (Circular Analog Gauge):** Dual-needle dial showing **Hookload** and **Weight on Bit (WOB)** in real time.
- **Drawworks Control:** Interactive Brake/Hoist lever or buttons (`Raise`, `Hold`, `Drill / Feed Off`, `Make Connection`).
- **Rotary Control:** `RPM` dial/slider + `Torque` bar meter.
- **Mud Pumps Control:** Independent switches & `SPM` sliders for **Pump 1** and **Pump 2** + live `SPP` (Standpipe Pressure) gauge.
- **Koomey BOP Control Panel:** Industrial red/green push-buttons with safety guards for:
  - `Annular Preventer` (Open / Close)
  - `Upper Pipe Rams` (Open / Close)
  - `Blind/Shear Rams` (Open / Close)
  - `HCR Choke Valve` (Open / Close)
  - `Simulate Gas Kick` toggle (triggers pit gain, flow-out spike, and requires proper BOP shut-in!).

---

## 4. Phased Upgrade Roadmap (مراحل التنفيذ)

- **Upgrade Phase 1: Multi-Viewport Shell & Interactive Driller's Console**
  - Create the 4-viewport layout (`DrillingSimulatorView.vue`) and `DrillersConsole.vue` (Martin-Decker SVG gauge, Drawworks/RPM/Pump controls, and Koomey BOP panel) wired to the existing Rust telemetry store.
- **Upgrade Phase 2: Rig Floor Close-Up & "Make a Connection" Animation**
  - Build `RigFloorViewport.vue` with detailed SVG/Canvas Rotary Table (`Table de Rotation`), Slips, Top Drive, Iron Roughneck, and the full 6-step animated pipe connection state machine.
- **Upgrade Phase 3: Real BOP Stack Cutaway & Mechanical Mud Equipment**
  - Build `BopAndSurfaceViewport.vue` with the cutaway Annular/Pipe/Blind Rams (animated hydraulic pistons synced to the Koomey panel), reciprocating 3-piston Triplex Mud Pumps, and vibrating Shale Shaker.
- **Upgrade Phase 4: Downhole Bit Zoom & Full Integration**
  - Build `WellboreBitViewport.vue` with the magnified rotating PDC/Tri-Cone bit, nozzle jets, cuttings transport, and wire all equipment click hotspots to `EquipmentDrawer.vue`.