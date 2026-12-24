/**
 * packersAndLower.ts — Packers, Liners & Production Tubing Schematics
 * -------------------------------------------------------------------
 * Split into focused per-model schematic builders:
 *  - permanentPacker.ts   (buildPermanentPackerSchematic)
 *  - retrievablePacker.ts (buildRetrievablePackerSchematic)
 *  - slottedLiner.ts      (buildSlottedLinerSchematic)
 *  - wireWrappedScreen.ts (buildWireWrappedScreenSchematic)
 *  - swellablePacker.ts   (buildSwellablePackerSchematic)
 *  - productionTubing.ts  (buildProductionTubingSchematic)
 * Re-exported here to preserve existing public imports.
 */
export { buildPermanentPackerSchematic } from "./permanentPacker";
export { buildRetrievablePackerSchematic } from "./retrievablePacker";
export { buildSlottedLinerSchematic } from "./slottedLiner";
export { buildWireWrappedScreenSchematic } from "./wireWrappedScreen";
export { buildSwellablePackerSchematic } from "./swellablePacker";
export { buildProductionTubingSchematic } from "./productionTubing";
