/**
 * surface.ts — Surface Wellhead / X-mas Tree / Production Choke Schematics
 * ------------------------------------------------------------------------
 * Split into focused per-model schematic builders:
 *  - wellhead.ts  (buildWellheadSchematic)
 *  - xmasTree.ts  (buildXmasTreeSchematic)
 *  - prodChoke.ts (buildProdChokeSchematic)
 * Re-exported here to preserve existing public imports.
 */
export { buildWellheadSchematic } from "./wellhead";
export { buildXmasTreeSchematic } from "./xmasTree";
export { buildProdChokeSchematic } from "./prodChoke";
