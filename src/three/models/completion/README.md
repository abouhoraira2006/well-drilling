# Completion Equipment 3D & 2D Models

Representative educational completion hardware for the Equipment Library (currently **Batch 1: Surface Wellhead & Tree**, **Batch 2: Completion & Downhole**, and **Batch 3: Upper Completion Accessories — Downhole Flow Control & Jewelry**).

## Shared contracts

- `types.ts` — `CompletionModelDimensions`, `EquipmentModelMetadata`, part definitions, and 2D schematic data contracts.
- `metadata.ts` — single source of truth for reference dimensions (mm), configuration IDs, part roles/name keys, source/confidence, and localized metadata keys.
- `helpers.ts` — per-call completion materials (based on `createRigMaterials()`), localized part tagging (`equipmentId`, `partId`, `partNameKey`, `partRoleKey`), cutaway lathe builder with section caps, handwheels, and envelope normalization.
- `schematics.ts` — data-driven SVG geometry/label builders consumed by `CompletionSchematic.vue` (Dark/Light CSS-variable theming).

## Implemented models

| Model key | Configuration | Confidence |
| --- | --- | --- |
| `wellhead_spool` | Vertical tubing-head spool, one hanger, two opposed valved annulus outlets, partial cutaway. | Representative |
| `xmas_tree` | Conventional vertical tree: manual LMV, hydraulic UMV, swab valve + cap, production wing + choke interface, opposite kill/injection wing. | Representative |
| `prod_choke` | Angle-pattern adjustable needle-and-seat choke, partial cutaway (not a fixed/positive bean choke). | Representative |
| `permanent_packer` | Hydraulic-set sealbore-style permanent packer, set state: central mandrel, setting piston, opposing slips/cones, 3-element elastomer stack with backup rings, upper sealbore/locator (no retrievable release). | Representative |
| `retrievable_packer` | Hydraulic-set retrievable packer with straight-pull shear-release ring/pins, through-bore mandrel, opposing slips/cones, 2-element packing stack, bypass/equalization sleeve and ports (J-slot/drag blocks excluded). | Representative |
| `slotted_liner` | Base slotted liner: threaded ends, clean staggered axial slot pattern, optional bow-spring centralizer (wire wrap excluded). | Representative |
| `wire_wrapped_screen` | Separate subtype/model variant of the slotted liner catalog item: perforated base pipe, longitudinal support ribs, helical wire wrap with open gaps, end rings, threaded ends. | Representative |
| `swellable_packer` | Passive oil-swellable open-hole packer shown expanded in contact with an irregular open-hole reference: base pipe, bonded elastomer sleeve, end retainers (no hydraulic inflation/control lines). | Representative |
| `spm_gas_lift` | Eccentric side-pocket mandrel (SPM) with full-bore main passage, seated gas-lift valve, orienting sleeve, and annulus-to-bore communication ports; representative pocket/valve envelope (no fixed valve size or OEM pocket profile). | Representative |
| `scssv_valve` | Tubing-retrievable fail-safe-closed flapper safety valve (SCSSV / DHSV) shown open: outer housing, sliding flow tube, hinged flapper and seat, closing spring, external hydraulic control-line stub (no fixed control-line size). | Representative |
| `ssd_sleeve` | Sliding side-door (SSD) circulation sleeve shown open: housing with annular ports, inner shifting sleeve with representative profile, upper/lower elastomer seal stacks. | Representative |
| `landing_nipple` | Landing nipple with tubing body, honed seal bore, single representative lock profile, and visible landing shoulder; X+R superimposed profiles excluded. Sub-variant of the grouped `landing-nipple-mule` catalog item. | Representative |
| `mule_shoe` | Lower-tubing wireline re-entry guide with beveled lead-in nose profile (illustrative angle, not fixed 45°). Sub-variant of the grouped `landing-nipple-mule` catalog item. | Representative |

All dimensions are representative reference values (millimetres) for visual proportion only. No pressure/temperature/material ratings or API compliance are claimed. Geometry is normalized to the Equipment Viewer envelope while preserving proportions. Each factory creates its own geometries/materials per call; release via `disposeObject3D(root)` (or `EquipSideCamScene` / `EquipmentViewer3D` disposal paths). Unused materials from the per-call palette are released in `finalizeCompletionMaterials()`.

## Adding future batches

1. Add metadata and part definitions in `metadata.ts` / `types.ts`.
2. Add the geometry factory and Model Definition Card header comment.
3. Register the key in `src/three/models/registry.ts` and `src/modules/equipment-library/catalog.ts`.
4. Add matching localized keys in `ar` / `en` / `fr` and a 2D schematic builder.
