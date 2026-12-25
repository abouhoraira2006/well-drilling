# PetroSim Lab — 3D Equipment Specification & Asset Contract

> **Single Source of Truth** bridging the Blender `.glb` assets in `public/models/` (owned by Codex) with the Three.js runtime, Equipment Library viewer, and Completion Wellbore scene in `src/`.
> All geometry and ratings are **educational and representative**; they are not OEM drawings, pressure-vessel designs, or API certifications.

---

## 1. In-App 3D Runtime Conventions (from `src/`)

### 1.1 Coordinate System & Anchor Alignment
- **Runtime axis:** Three.js right-handed **`+Y` up** (wellbore axis runs vertically along `Y`).
  - Blender generates models in meters with `+Z` up and exports with `export_yup=True` so `+Z → +Y`.
- **Origin rule:** Model root at `(0, 0, 0)` on the centerline of the **bottom connection** (`Snap_Bottom`).
- **Required anchor empties (children of root):**
  - `Snap_Bottom`: lower connection plane (`y = 0` in local space).
  - `Snap_Top`: upper connection plane (`y = height` in local space, matching `scaleMeters.height`).
- **Stacking math (`src/services/equipmentModelLoader.ts`):**
  - `alignBySnapBottom(group, targetBottom)`: reads `Snap_Bottom` world position and translates `group.position` by `targetBottom - worldBottom`. Falls back to `Box3` center-bottom if missing.
  - `stackEquipmentModels(lower, upper)`: reads `lower`'s world `Snap_Top` and calls `alignBySnapBottom(upper, lowerSnapTop)`.
- **Turntable preview normalization:**
  - `wrapGlbForPreview(cloned, entry)` aligns `Snap_Bottom` to origin, scales to a **`2.6`-unit envelope** when `maxDim < 1.2 || maxDim > 3.6` (keeping real-world ratios intact), then centers the bounding box at `(0, 0, 0)` inside a wrapper `THREE.Group` while preserving `Snap_Bottom`/`Snap_Top` inside the child hierarchy.
  - Procedural completion tools use the same `COMPLETION_VIEW_ENVELOPE = 2.6` (`src/three/models/completion/helpers.ts`).

### 1.2 Wellbore Display Scaling (`src/three/completion/CompletionScene.ts`)
- Vertical wellbore axis maps real well depth (`0` to `target_depth_m`) linearly onto:
  - `Y_SURFACE = 0.0`
  - `Y_TD = -5.2`
- Radial cutaway geometry uses `RADIAL_SEG = 14`, with casings at radii:
  - `13-3/8"`: `0.34` (cement `0.39`)
  - `9-5/8"`: `0.25` (cement `0.29`)
  - `7"`: `0.175` (cement `0.21`)
  - `4-1/2"` liner: `0.125` (cement `0.15`) or open-hole `0.145–0.14`
- Tubing visual radius maps from `selected_tubing_size`: `2-3/8"` → `0.036`, `2-7/8"` → `0.044`, `3-1/2"` → `0.052`, `4-1/2"` → `0.064`.

### 1.3 Camera, Framing & Controls (`src/modules/equipment-library/EquipmentViewer3D.ts`)
- **Camera:** `PerspectiveCamera(fov = 42, aspect, near = 0.1, far = 100)`.
- **Auto-framing formula:**
  ```ts
  const tall = size.y >= Math.max(size.x, size.z, 0.001) * 1.6;
  const fill = tall ? 0.8 : 0.72;
  const fitHeight = halfHeight / (tanV * fill);
  const fitWidth = halfWidth / (tanH * fill);
  const fit = Math.max(fitHeight, fitWidth, 2.2);
  ```
- **Camera preset directions (normalized):**
  - `hero`: `[0.62, 0.30, 0.72]` at `distance = fit`
  - `front`: `[0.68, 0.12, 0.72]` at `distance = fit * 0.96`
  - `closeup`: `[0.60, 0.18, 0.78]` at `distance = fit * 0.56`, target shifted `+0.14 * size.y`
  - `top`: `[0.22, 0.92, 0.32]` at `distance = fit * 1.08`
- **OrbitControls:** `enableDamping = true`, `dampingFactor = 0.07`, `minDistance = 0.7`, `maxDistance = Math.max(fit * 3.2, 12)`.
- **Touchpad zoom scoping:** `touchAction = "none"` on both container and canvas. Capture-phase `wheel` listener handles pinch (`ctrlKey`) zoom with `preventDefault()` + `stopPropagation()`, and stops propagation on normal wheel events so scrolling never leaks outside the viewport.
- **On-demand rendering:** Zero idle `requestAnimationFrame` loop. Frames render only on load, camera interaction/damping, camera preset transition, `autoRotate`, wireframe/theme toggle, stress/mechanical state change, or resize.

### 1.4 Lighting & PBR Material Response
- **Tone mapping:** `THREE.ACESFilmicToneMapping`, `toneMappingExposure = 1.25` (Equipment Library) / `1.2` dark, `1.35` light (Completion Scene).
- **Environment IBL:** `PMREMGenerator.fromScene(new RoomEnvironment(), 0.04)`.
- **Background:** Dark theme `0x111113`, Light theme `0xf4f4f5`. Grid at `y = -1.6` (`12 × 12`, `16` divisions).
- **3-point Studio Lights (`EquipmentViewer3D.ts`):**
  - `HemisphereLight(0xe2e8f0, 0x0f172a, 0.9)`
  - Key `DirectionalLight(0xfffbeb, 1.8)` at `(6, 10, 8)`
  - Rim `DirectionalLight(0x38bdf8, 0.9)` at `(-7, 4, -6)`
- **Target PBR ranges (matching `src/three/models/shared.ts` & `completion/helpers.ts`):**

| Material Role | Reference Hex / Linear Feel | Metalness | Roughness |
| --- | --- | --- | --- |
| Galvanized / brushed steel | `#cbd5e1` – `#dce6f2` | `0.72 – 0.84` | `0.24 – 0.28` |
| Machined bright steel | `#e6eef7` | `0.85 – 0.90` | `0.20 – 0.24` |
| Steel grey / dark alloy | `#64748b` – `#7a8aa0` | `0.72 – 0.78` | `0.28 – 0.34` |
| Dark bore / interior | `#0a0e15` – `#1e293b` | `0.30 – 0.68` | `0.30 – 0.82` |
| Matte elastomer (nitrile) | `#2c3138` (avoid pure black) | `0.00 – 0.06` | `0.84 – 0.85` |
| Safety red coating (BOP/wheels) | `#dc2626` | `0.35 – 0.42` | `0.30 – 0.35` |
| Surface tree forged gunmetal | `#64748b` – `#7a8aa0` | `0.72 – 0.78` | `0.35 – 0.45` |
| Safety yellow (choke/accents) | `#eab308` | `0.35 – 0.42` | `0.28 – 0.30` |
| Copper / bronze accent | `#b87333` – `#c87941` | `0.72 – 0.86` | `0.25 – 0.32` |

### 1.5 Physics-Ready Binding Layer
- **Types:** `src/types/equipmentManifest.ts` (`EquipmentPhysicalSpec`, `EquipmentManifestEntry`, `MechanicalStateInput`, `EquipmentModelController`, `ConnectionAnchors`).
- **Loader:** `src/services/equipmentModelLoader.ts` caches `equipment_manifest.json` and raw `GLTFLoader` scenes, clones hierarchies per instance (sharing GPU buffers/materials; never disposing cached template buffers on model swap), and falls back seamlessly to `MODEL_3D_REGISTRY` procedural builders.
- **Controller:** `src/services/equipmentModelController.ts` attaches onto `root.userData`:
  - `userData.equipmentId`: manifest ID (or procedural `Model3DKey`).
  - `userData.physicsSpec`: `EquipmentPhysicalSpec | null` (mirrors future Rust struct).
  - `userData.interactiveParts`: `Map<string, THREE.Object3D>`.
  - `userData.controller`:
    - `applyStressRatio(ratio, targetPartName?)`: normal (`<= 0.75`), amber warning (`0.75 – 0.95`, `0xf59e0b`), red critical (`> 0.95`, `0xef4444`); lazily clones materials only when active.
    - `setMechanicalState(state)`: spins `drill_bit_pdc` around `+Y`, slides BOP ram actuators along local `X`, rotates X-mas Tree handwheels/choke around local `Z`, slides `SSD_Sliding_Sleeve` vertically along local `Y`.
    - `getConnectionAnchors()`: returns world-space `Snap_Top` and `Snap_Bottom` `THREE.Vector3`s.

---

## 2. Full Equipment Visual & Structural Blueprint

### 2.1 All 24 Existing Procedural 3D Models (`src/three/models/registry.ts`)

These remain active as primary models (or graceful fallbacks for the 6 GLB-backed entries):

| `Model3DKey` | Label | Source File | Domain | Default Dist | GLB Override |
| --- | --- | --- | --- | --- | --- |
| `pdc_bit` | PDC Drill Bit | `models/drillBit.ts` | Drilling | `3.4` | `drill_bit_pdc.glb` |
| `bop_stack` | 10,000 psi BOP Stack | `models/bopStack.ts` | Drilling / Well Control | `5.5` | `bop_stack.glb` |
| `mud_pump` | Triplex Mud Pump | `models/mudSystem.ts` | Drilling | `5.0` | Procedural |
| `shale_shaker` | Linear Motion Shale Shaker | `models/mudSystem.ts` | Drilling | `4.5` | Procedural |
| `mud_pits` | Active Mud Pits & Agitators | `models/mudSystem.ts` | Drilling | `6.2` | Procedural |
| `choke_manifold` | Choke Manifold Skid | `models/bopStack.ts` | Drilling / Well Control | `4.2` | Procedural |
| `top_drive` | Top Drive (TDS-115A) | `models/rigFloor.ts` | Drilling | `4.2` | Procedural |
| `wellhead_spool` | Tubing-Head Spool & Hanger | `completion/wellheadSpool.ts` | Completion (Surface) | `4.2` | Procedural |
| `xmas_tree` | Surface Production Tree | `completion/xmasTree.ts` | Completion (Surface) | `4.4` | `xmas_tree.glb` |
| `prod_choke` | Adjustable Production Choke | `completion/prodChoke.ts` | Completion (Surface) | `3.6` | Procedural |
| `permanent_packer` | Seal-Bore Permanent Packer | `completion/permanentPacker.ts` | Completion (Downhole) | `4.0` | `packer.glb` |
| `retrievable_packer` | Shear-Release Retrievable Packer | `completion/retrievablePacker.ts` | Completion (Downhole) | `4.0` | Procedural |
| `swellable_packer` | Oil-Swellable Open-Hole Packer | `completion/swellablePacker.ts` | Completion (Downhole) | `3.8` | Procedural |
| `slotted_liner` | Slotted Liner (Base Pipe) | `completion/slottedLiner.ts` | Completion (Lower) | `3.8` | Procedural |
| `wire_wrapped_screen` | Wire-Wrapped Screen | `completion/wireWrappedScreen.ts` | Completion (Lower) | `3.8` | Procedural |
| `spm_gas_lift` | Side-Pocket Mandrel (SPM) | `completion/spmGasLift.ts` | Completion (Downhole) | `4.0` | `spm.glb` |
| `scssv_valve` | Subsurface Safety Valve (SCSSV) | `completion/scssvValve.ts` | Completion (Downhole) | `4.0` | Procedural |
| `ssd_sleeve` | Sliding Side-Door Sleeve (SSD) | `completion/ssdSleeve.ts` | Completion (Downhole) | `3.8` | `ssd.glb` |
| `landing_nipple` | Landing Nipple (X / XN) | `completion/landingNippleMule.ts` | Completion (Downhole) | `3.6` | Procedural |
| `mule_shoe` | Mule Shoe Re-Entry Guide | `completion/landingNippleMule.ts` | Completion (Downhole) | `3.4` | Procedural |
| `perforating_gun` | Hollow-Carrier Perforating Gun | `completion/perforatingGun.ts` | Completion (Lower) | `4.2` | Procedural |
| `production_tubing` | Production Tubing (EUE) | `completion/productionTubing.ts` | Completion (String) | `4.0` | Procedural |
| `storm_choke_sscsv` | Storm Choke (SSCSV) | `completion/stormChokeSscsv.ts` | Completion (Safety) | `3.8` | Procedural |
| `bpv_wellhead_plug` | Back-Pressure Valve (BPV) Plug | `completion/bpvWellheadPlug.ts` | Completion (Safety) | `3.2` | Procedural |

**Shared Procedural Visual Language:**
- Cutaway completion tools use `CUTAWAY_WINDOW_START = 80°`, `CUTAWAY_WINDOW_LENGTH = 290°` (`createRevolvedBody` with flat section caps on the `+X/+Z` camera side) so internal bores, seals, slips, and flappers are clearly readable without transparent tube fog.
- Flanged assemblies use instanced bolt circles (`createBoltCircle`), dark matte elastomers (`0x2c3138`), and bright machined steel stems/mandrels (`0xe6eef7`).
- Procedural sub-parts carry localized `userData` keys: `equipmentId`, `partId`, `partNameKey`, `partRoleKey`.

---

### Complete Equipment & Variant Blueprint Table (All 20 Families)

The table below enumerates **all 20 equipment families** and **all 30 sub-variants** registered in `src/modules/equipment-library/catalog.ts`, directly from the real Three.js builders in `src/`. Codex can use `equipmentId`, `variantId`, and `modelKey` directly inside `public/models/equipment_manifest.json` — PetroSim Lab resolves them automatically without any Vue changes.

| # | `equipmentId` | `variantId` (sub-variants) | `modelKey` | Procedural Builder Path & Function | Visual Differences Between Sub-Variants | Target H/W Ratio | `isDownhole` (Ref Casing) |
| :-: | --- | --- | --- | --- | --- | :-: | :-: |
| 1 | `drill-bit` | `pdc` | `pdc_bit` | `src/three/models/drillBit.ts` → `createDrillBitPreviewGroup` | **Note:** Current procedural mesh renders a 3-cone roller/Tricone body; `drill_bit_pdc.glb` is the 6-blade PDC bit | `~2.0` | `false` |
| 1 | `drill-bit` | `tricone` | `null` | *(upcoming)* | Distinct 3 rotating toothed/TCI cones, bearing legs, gauge protection | `~1.8` | `false` |
| 2 | `bop-stack` | `annular`, `pipe-rams`, `shear-rams` | `bop_stack` | `src/three/models/bopStack.ts` → `createBopStackOnly` | Single stacked assembly representing annular dome + double ram bodies + central drilling spool + choke/kill outlets | `~1.02` | `false` |
| 3 | `triplex-mud-pump` | `triplex` | `mud_pump` | `src/three/models/mudSystem.ts` → `createTriplexPumpUnit` | 3 parallel liners with 120° phase offset, skid frame, and spherical pulsation dampener | `~0.75` | `false` |
| 4 | `shale-shaker` | `linear` | `shale_shaker` | `src/three/models/mudSystem.ts` → `createShaleShakerUnit` | Inclined vibrating basket, 4 coil isolation springs, twin eccentric motors | `~0.8` | `false` |
| 5 | `active-mud-pits` | `active-tank` | `mud_pits` | `src/three/models/mudSystem.ts` → `createMudPitsUnit` | Multi-compartment steel cutaway tank with live fluid level & 4 vertical agitators | `~0.5` | `false` |
| 6 | `top-drive` | `tds-115` | `top_drive` | `src/three/models/rigFloor.ts` → `createTopDriveMesh` | Suspended traveling block, motor housing with cooling fins, elevator bails, quill | `~1.9` | `false` |
| 7 | `choke-manifold` | `remote-choke` | `choke_manifold` | `src/three/models/bopStack.ts` → `createChokeManifoldMesh` | Skid-mounted high-pressure valve manifold, buffer chamber, remote/manual chokes | `~0.7` | `false` |
| 8 | `drill-collar-bha` | *(none — base)* | `null` | *(upcoming)* | Thick-walled spiral drill collars / HWDP tubular with NC50 / 6-5/8" Reg tool joints | `~10+` | `true` |
| 9 | `wellhead-spool` | `single-hanger-two-outlets` | `wellhead_spool` | `src/three/models/completion/wellheadSpool.ts` → `createWellheadSpool` | Bolted casing-to-tubing spool, internal hanger bowl, lockdown screws, dual annulus outlets | `3.56` | `true` (`casingStub`) |
| 10 | `xmas-tree` | `conventional-vertical-manual-hydraulic` | `xmas_tree` | `src/three/models/completion/xmasTree.ts` → `createXmasTree` | Tall vertical stack: lower manual master, upper red hydraulic actuator, 4-way cross, opposed wings, angled choke, swab, cap, gauge | `6.44` (body) | `false` |
| 11 | `prod-choke-adjustable` | `adjustable-needle-angle` | `prod_choke` | `src/three/models/completion/prodChoke.ts` → `createProdChoke` | 90° angle body, cutaway seat & conical needle, stem packing, top handwheel, pressure taps | `3.47` | `false` |
| 12 | `production-packer` | `permanent-packer` | `permanent_packer` | `src/three/models/completion/permanentPacker.ts` → `createPermanentPacker` | **Permanent:** tall seal-bore upper receptacle, dual opposed slips/cones, 3 matte nitrile elements + anti-extrusion rings | `7.97` | `true` |
| 12 | `production-packer` | `retrievable-packer` | `retrievable_packer` | `src/three/models/completion/retrievablePacker.ts` → `createRetrievablePacker` | **Retrievable:** full through-bore mandrel, equalization bypass slot, shear-release ring + shear pins | `8.49` | `true` |
| 12 | `production-packer` | `swellable-packer` | `swellable_packer` | `src/three/models/completion/swellablePacker.ts` → `createSwellablePacker` | **Swellable (Open-Hole):** no slips/cones; smooth base pipe wrapped in long thick passive elastomer sleeve + end retainers | `7.26` | `true` (`openHoleReference`) |
| 13 | `slotted-liner` | `base-slotted-liner` | `slotted_liner` | `src/three/models/completion/slottedLiner.ts` → `createSlottedLiner` | Perforated base pipe with staggered longitudinal machined slots + centralizer bow | `10.71` | `true` |
| 13 | `slotted-liner` | `wire-wrapped-screen` | `wire_wrapped_screen` | `src/three/models/completion/wireWrappedScreen.ts` → `createWireWrappedScreen` | Base pipe + longitudinal support ribs + fine helical wire-wrap jacket + end weld rings | `10.56` | `true` |
| 14 | `spm-gas-lift` | `eccentric-side-pocket-mandrel` | `spm_gas_lift` | `src/three/models/completion/spmGasLift.ts` → `createSpmGasLift` | Continuous main tubing bore with forged eccentric side pocket, orienting sleeve, seated gas-lift valve & port window | `8.47` | `true` |
| 15 | `scssv-valve` | `tubing-retrievable-flapper` | `scssv_valve` | `src/three/models/completion/scssvValve.ts` → `createScssvValve` | Tubing-retrievable housing with hydraulic control-line stub, internal spring/flow tube, hinged flapper & seat | `6.03` | `false` |
| 16 | `ssd-sleeve` | `sliding-side-door-open` | `ssd_sleeve` | `src/three/models/completion/ssdSleeve.ts` → `createSsdSleeve` | Outer housing with 4 circulation slots, translating bronze/steel inner sleeve, dual elastomer seal stacks | `4.93` | `false` (GLB adds ref casing) |
| 17 | `landing-nipple-mule` | `landing-nipple` | `landing_nipple` | `src/three/models/completion/landingNippleMule.ts` → `createLandingNipple` | Thickened mandrel with internal polished seal bore, lock recess profile, and no-go shoulder | `3.84` | `false` |
| 17 | `landing-nipple-mule` | `mule-shoe` | `mule_shoe` | `src/three/models/completion/landingNippleMule.ts` → `createMuleShoe` | Short open-bottom wireline re-entry guide with steep diagonal beveled nose | `2.33` | `false` |
| 18 | `production-tubing` | `2-3/8"`, `2-7/8"`, `3-1/2"`, `4-1/2"` | `production_tubing` | `src/three/models/completion/productionTubing.ts` → `createProductionTubing` | API EUE threaded tubing joint scaled parametrically per OD (`wallThickness` increases with nominal OD) | `18.63` (2-7/8") | `false` |
| 19 | `well-safety-barriers` | `storm-choke-sscsv` | `storm_choke_sscsv` | `src/three/models/completion/stormChokeSscsv.ts` → `createStormChokeSscsv` | Velocity-actuated subsurface safety valve: bean/orifice choke, coiled spring, seat, seal stack | `6.03` | `false` |
| 19 | `well-safety-barriers` | `bpv-wellhead-plug` | `bpv_wellhead_plug` | `src/three/models/completion/bpvWellheadPlug.ts` → `createBpvWellheadPlug` | Compact threaded tubing-hanger back-pressure valve plug with spring-loaded check poppet & O-ring seals | `1.92` | `false` |
| 20 | `perforating-gun` | `hollow-carrier-60deg-phasing` | `perforating_gun` | `src/three/models/completion/perforatingGun.ts` → `createPerforatingGun` | Hollow steel carrier with 60° spiral-phased scallops/ports and copper-lined shaped-charge cones | `13.73` | `true` |

**Manifest Variant Resolution Order (`src/services/equipmentModelLoader.ts`):**
1. Exact `(equipmentId, variantId)` match in `public/models/equipment_manifest.json`.
2. Direct `modelKey` match.
3. Base `equipmentId` entry (when no conflicting `variantId` is defined).
4. Legacy static `MODEL_KEY_TO_MANIFEST_ID` map (`v1.0.0` compatibility).
5. Graceful fallback to procedural **Code 3D** mesh with toolbar badge: `قيد التجهيز في بلندر — عرض كود 3D`.

---

### 2.2 Integrated Blender `.glb` Models (`public/models/equipment_manifest.json` v1.0.0)

| Manifest ID | App Key | File Size | ~Tris | Nodes | Real Size (W × H × D m) | `Snap_Top` Y (m) | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `bop_stack` | `bop_stack` | 491.6 KB | 11,848 | 185 | `2.9100 × 2.9639 × 1.1600` | `2.9639` | All nodes present |
| `xmas_tree` | `xmas_tree` | 604.5 KB | 17,916 | 151 | `1.4715 × 1.7280 × 0.4693` | `1.7280` | All nodes present |
| `drill_bit_pdc` | `pdc_bit` | 583.5 KB | 17,524 | 135 | `0.2098 × 0.4322 × 0.2159` | `0.4322` | All nodes present |
| `packer` | `permanent_packer` | 365.9 KB | 7,156 | 97 | `0.1460 × 1.3500 × 0.1460` | `1.3500` | All nodes present |
| `spm` | `spm_gas_lift` | 163.3 KB | 5,096 | 43 | `0.1416 × 1.7500 × 0.1140` | `1.7500` | All nodes present |
| `ssd` | `ssd_sleeve` | 142.2 KB | 4,384 | 38 | `0.1160 × 1.1500 × 0.1160` | `1.1500` | All nodes present |

**Required Interactive Nodes & Animation Pivot Rules:**
- **`bop_stack`:** `BOP_Drilling_Spool`, `BOP_Ram_Lower_Body`, `BOP_Ram_Lower_Actuator_L/R`, `BOP_Ram_Upper_Body`, `BOP_Ram_Upper_Actuator_L/R`, `BOP_Choke_Outlet`, `BOP_Kill_Outlet`, `BOP_Annular_Body`, `Snap_Bottom`, `Snap_Top`. Actuator pivots centered on horizontal cylinder axis; slide along local `±X`.
- **`xmas_tree`:** `Tree_Adapter_Flange`, `Tree_Master_Lower`, `Tree_Master_Lower_Wheel`, `Tree_Master_Upper`, `Tree_Master_Upper_Actuator`, `Tree_Flow_Cross`, `Tree_Cross_Pressure_Port`, `Tree_Wing_Prod`, `Tree_Wing_Prod_Wheel`, `Tree_Choke_Angled`, `Tree_Choke_Wheel`, `Tree_Flow_Elbow`, `Tree_Wing_Kill`, `Tree_Wing_Kill_Wheel`, `Tree_Swab_Valve`, `Tree_Swab_Wheel`, `Tree_Cap`, `Tree_Pressure_Gauge`, `Snap_Bottom`, `Snap_Top`. Wheel pivots sit at their hub centers; the hydraulic actuator pivot is centered on its horizontal translation axis.
- **`drill_bit_pdc`:** `Bit_API_Pin`, `Bit_Shank`, `Bit_Body`, `Bit_Blades`, `Bit_Cutters`, `Bit_Nozzles`, `Bit_Gauge_Pads`, `Snap_Bottom`, `Snap_Top`. Spins around root `+Y`.
- **`packer`:** `Packer_Outer_Cage`, `Packer_Mandrel`, `Packer_Slips_Upper`, `Packer_Slips_Lower`, `Packer_Cones`, `Packer_Backup_Rings`, `Packer_Elements`, `Snap_Bottom`, `Snap_Top`.
- **`spm`:** `SPM_Body`, `SPM_Side_Pocket`, `SPM_GasLift_Valve`, `SPM_Orienting_Sleeve`, `Snap_Bottom`, `Snap_Top`.
- **`ssd`:** `SSD_Outer_Housing`, `SSD_Flow_Ports`, `SSD_Sliding_Sleeve`, `SSD_Seal_Rings`, `Snap_Bottom`, `Snap_Top`. Sleeve translates vertically along local `Y`.

**Manifest Physics Fields (`EquipmentPhysicalSpec`):**
- `bop_stack`: `massKg`, `maxWorkingPressurePsi`, `testPressurePsi`, `maxTemperatureC`, `boreDiameterIn`, `materialGrade`, `yieldStrengthPsi`, `maxTensileLoadKips`, `operatingLimits.{ramClosingTimeSec, annularClosingPressurePsi}`, `confidence`.
- `xmas_tree`: `massKg`, `maxWorkingPressurePsi`, `testPressurePsi`, `maxTemperatureC`, `boreDiameterIn`, `materialGrade`, `yieldStrengthPsi`, `operatingLimits.{chokeSize64thsMin, chokeSize64thsMax}`, `confidence`.
- `drill_bit_pdc`: `massKg`, `bitDiameterIn`, `nozzleCount`, `cutterCount`, `maxWobKips`, `maxRpm`, `maxTorqueFtLbs`, `maxTemperatureC`, `materialGrade`, `confidence`.
- `packer`: `massKg`, `odIn`, `idIn`, `maxDifferentialPressurePsi`, `maxTemperatureC`, `yieldStrengthPsi`, `maxTensileLoadKips`, `settingForceLbs`, `confidence`.
- `spm`: `massKg`, `odIn`, `idIn`, `maxWorkingPressurePsi`, `maxTemperatureC`, `yieldStrengthPsi`, `maxTensileLoadKips`, `valvePocketSizeIn`, `confidence`.
- `ssd`: `massKg`, `odIn`, `idIn`, `maxDifferentialPressurePsi`, `maxTemperatureC`, `yieldStrengthPsi`, `shiftingForceLbs`, `flowAreaSqIn`, `confidence`.

---

## 3. Blender Export & Future Asset Rules
- Export only the model root hierarchy as `.glb` with `export_yup=True`, `export_apply=True`, `export_extras=True`.
- Target `< 18,000` triangles per asset; `24–32` radial segments for primary cylinders/flanges.
- Keep flange faces flat-shaded and cylindrical walls smooth-shaded (subtle edge bevels only).
- **Match Three.js Procedural Reference Anatomy:** Every future Blender `.glb` model must inspect and match the exact proportions, component layout, and industrial steel color language of its corresponding Three.js procedural model in `src/`, upgrading only mesh detail, bevels, bolting, and PBR realism. Record any model-key/source anatomy mismatch rather than silently claiming a one-to-one match.
- **Cutaway & Outer-Housing Naming Convention:** Name removable outer pressure shells/cages with `*_Outer_Housing`, `*_Outer_Cage`, or `*_Housing` (e.g., `SSD_Outer_Housing`, `Packer_Outer_Cage`). The viewer's **Cutaway / Strip Housing** toggle (`src/modules/equipment-library/viewerCutawayHelper.ts`) applies a local clipping plane across housings/bodies while keeping dedicated internal hero parts (`SSD_Sliding_Sleeve`, `SSD_Seal_Rings`, `SPM_GasLift_Valve`, `SPM_Orienting_Sleeve`, `Packer_Mandrel`, `Packer_Elements`, `Packer_Cones`, `Packer_Slips_*`) solid and unclipped.
- **NO Baked Cutaways:** Even if a Three.js procedural reference slices a downhole tool open to show internal parts, EVERY Blender `.glb` model MUST have a complete, closed 360-degree outer cylindrical housing (`*_Outer_Housing`) so it renders solid in the full 3D wellbore scene. Keep all authentic internal parts (flapper, springs, poppets, honed bores, valves) modeled inside the closed shell so the app's dynamic Cutaway toggle reveals them on demand.
- **Downhole Reference Casing:** Assets in category `completion_downhole` (e.g., `packer`, `spm`, `ssd`) automatically receive a translucent auto-sized reference casing cylinder in the 3D viewer, controlled by the **Show/Hide Reference Casing** toggle in both `Blender GLB` and `Code 3D` modes.
- Planned future assets: **X/XN Landing Nipple**, **SCSSV**, **Pup Joint**, **Tricone Bit** (3 distinct rotating cones).

---

## 4. Revision & Adjustment Queue (For Codex)

### Completed in this pass
- [x] Rebuilt `xmas_tree.glb` to follow `src/three/models/completion/xmasTree.ts`: tall gray vertical stack, bolted tubing adapter and valve flanges, left manual master wheel, red upper-master actuator, 4-way cross and front pressure tap, opposed kill/production wings, yellow top wheels, right choke, swept flow elbow, swab valve, domed cap, lifting eye, and gauge.
- [x] Seated the PDC steel shank into its matrix crown with an overlapping neck collar, refined the tapered API pin/thread ridges, embedded cutter rows along the swept blade faces, and added the central underside pocket around six recessed nozzles.
- [x] Set `Packer_Elements` to linear base color `0.015`, metallic `0.0`, roughness `0.88`; separated rubber elements and steel backup rings; added `Packer_Outer_Cage` for the outer housing/slip/cone grouping.
- [x] Refreshed generated previews and manifest dimensions, then verified required GLB nodes and triangle budgets.

### Follow-up
- [ ] `src/three/models/drillBit.ts` is currently a three-cone roller/Tricone assembly despite the `pdc_bit` key. Align the procedural key/model identity before claiming one-to-one PDC anatomy parity.

### Automated Integration Diagnostics (Detected While Wiring `.glb` Models)
- [ ] **Dark material legibility in the app:** Under `ACESFilmicToneMapping` (`exposure = 1.25`) and dark viewport background `#111113`, recessed bore and cutter materials need visual review under the actual runtime lighting:
  - `bop_stack.glb`: `Dark gunmetal bore and piston` (`[0.04, 0.05, 0.05]`)
  - `drill_bit_pdc.glb`: `Dark PDC diamond table` (`[0.01, 0.02, 0.02]`), `Recessed hydraulic nozzle steel` (`[0.04, 0.05, 0.05]`)
  - `packer.glb`: `Matte dark nitrile elastomer` is deliberately `[0.015, 0.015, 0.015]`, metallic `0.0`, roughness `0.88` per the requested deep matte black specification.
  - `spm.glb`: `Port window and main bore` (`[0.03, 0.03, 0.04]`)
  - `ssd.glb`: `Flow port recess` (`[0.02, 0.03, 0.03]`), `High-temperature seal ring` (`[0.03, 0.04, 0.04]`)
  - *Review note:* Keep the packer rubber at the specified black value; assess its rib detail in the target viewer before considering lighting changes.
- [x] **`xmas_tree.glb` layout:** The gray SSV tree now follows the procedural reference with a left hydraulic actuator, opposed wings, and a right downturned flowline elbow; expected lateral asymmetry is part of the represented production routing.
- [x] **`drill_bit_pdc.glb` triangle budget:** Rebuilt with seated cutters and crown pocket at `17,524` triangles, below the `18,000` cap.
- [ ] **Localized Parts Structure tab for `.glb` models:** Currently procedural models populate the Inspector's *Parts Structure* tab via `partId` + `partNameKey` + `partRoleKey`. GLB models populate `userData.interactiveParts` (`Map<string, THREE.Object3D>`) and `userData.glbPartName`, so adding a clean mapping table (GLB node name → i18n key) is a good follow-up if interactive picking in the Structure tab is desired.
- [x] **Zero missing nodes & verified anchors:** All 6 `.glb` files contain every interactive node listed in `equipment_manifest.json`; `Snap_Bottom` is the origin and `Snap_Top` matches `scaleMeters.height` after the GLB Y-up conversion.

### User Visual Inspection Checklist (Add Notes Here)
- [ ] `bop_stack.glb`: ___________________________________________
- [ ] `xmas_tree.glb`: ___________________________________________
- [ ] `drill_bit_pdc.glb`: _______________________________________
- [ ] `packer.glb`: ______________________________________________
- [ ] `spm.glb`: _________________________________________________
- [ ] `ssd.glb`: _________________________________________________

---

## 5. Missing 3D Scene Assets Audit (Action List for Codex)

All **20 Equipment Library families** and **30 sub-variants** now have `.glb` entries in `public/models/equipment_manifest.json` (`33` manifest records / `30` unique `.glb` files). The table below audits every **remaining procedural-only 3D structure** across the active simulation scenes (`Drilling 3D`, `Bit Cam`, `Well Control`, `Completion 3D`):

| Priority | Scene | Current Source File & Builder Function | Recommended `equipmentId` | Target `.glb` Filename | Approx. Real-World Dimensions (m) | Required Anchors | Interactive / Animated Nodes |
| :---: | --- | --- | --- | --- | --- | --- | --- |
| **High** | Drilling 3D | `src/three/models/derrick.ts` → `createDerrickAssembly` | `derrick-mast` | `derrick_mast.glb` | `8.0 × 20.0 × 8.0` (mast + substructure + monkey board) | `Snap_Bottom` (ground `y=0`), `Snap_Crown` | `Derrick_Traveling_Track`, `Derrick_Pipe_Stand_Rack` |
| **High** | Drilling 3D | `src/three/models/derrick.ts` → `createDerrickAssembly` | `crown-block` | `crown_block.glb` | `2.6 × 1.6 × 1.8` | `Snap_Bottom` (mast top) | `Crown_Sheaves` (rotate with hook speed) |
| **High** | Drilling 3D | `src/three/models/rigFloor.ts` → `createRigFloorAssembly` | `rig-floor-substructure` | `rig_floor_substructure.glb` | `10.5 × 4.2 × 8.5` | `Snap_Bottom` (`y=0`), `Snap_Floor` (`y=4.2`) | `Rotary_Table_Bushing`, `Iron_Roughneck`, `Slips_Assembly` |
| **High** | Drilling 3D | `src/three/models/rigFloor.ts` → `createRigFloorAssembly` | `drawworks` | `drawworks.glb` | `3.8 × 2.1 × 2.4` | `Snap_Bottom` (rig floor) | `Drawworks_Drum` (rotate during hoisting/tripping) |
| **Medium** | Drilling 3D / Well Control | `src/three/models/bopStack.ts` → `createBopAssembly` | `koomey-accumulator` | `koomey_accumulator.glb` | `3.2 × 2.2 × 1.5` | `Snap_Bottom` (ground) | `Accumulator_Bottles`, `Accumulator_Gauge_Bank` |
| **Medium** | Well Control / Drilling 3D | *(new supporting unit)* | `mud-gas-separator` | `mud_gas_separator.glb` | `1.4 × 5.8 × 1.4` | `Snap_Bottom` (ground), `Gas_Vent_Top` | `MGS_Vessel_Body`, `MGS_Sight_Glass` |
| **Medium** | Drilling 3D | `src/three/models/rigFloor.ts` → `createRigFloorAssembly` | `standpipe-manifold` | `standpipe_manifold.glb` | `1.2 × 11.5 × 0.8` | `Snap_Bottom` (rig floor), `Snap_Hose_Top` | `Standpipe_Valves`, `Standpipe_Pressure_Gauge` |
| **Medium** | Bit Cam / Drilling 3D | `src/three/SubsurfaceWellbore.ts` → `createSubsurfaceWellbore` | `bha-stabilizer` | `bha_stabilizer.glb` | `0.26 × 1.6 × 0.26` | `Snap_Bottom`, `Snap_Top` | `Stabilizer_Blades` (rotates with bit RPM) |
| **Medium** | Completion 3D | `src/three/completion/CompletionScene.ts` → `buildCasings` | `casing-head-housing` | `casing_head_housing.glb` | `0.55 × 0.65 × 0.55` | `Snap_Bottom`, `Snap_Top` | `Casing_Head_Flange`, `Casing_Head_Outlets` |
| **Low** | Drilling 3D / Well Control | *(surface safety unit)* | `flare-stack` | `flare_stack.glb` | `1.2 × 8.5 × 1.2` | `Snap_Bottom`, `Flare_Tip` | `Flare_Flame_Anchor` |
| **Low** | Drilling 3D | `src/three/models/rigFloor.ts` → `createRigFloorAssembly` | `iron-roughneck` | `iron_roughneck.glb` | `1.4 × 2.6 × 0.9` | `Snap_Bottom` (rig floor) | `Roughneck_Arm` (extend/retract on connection) |

