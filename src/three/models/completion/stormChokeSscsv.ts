import * as THREE from "three";
import {
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";

/*
 * Model Definition Card — storm_choke_sscsv
 * Configuration: representative velocity-actuated subsurface-controlled safety valve (SSCSV/Storm Choke), fail-safe closed.
 * Geometry: outer housing, orifice/bean restriction, spring-loaded poppet/flapper closing mechanism, cutaway showing auto-closure.
 * Dimensions (representative): overall length 880 mm; body OD 146; bore 62; connection OD 154; orifice ID 38.
 * Interfaces: threaded upper/lower connections; velocity-actuated poppet with spring; partial cutaway reveals closing mechanism.
 * State/confidence: static representative storm choke in closed state; representative educational model (no manufacturer drawing used).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createStormChokeSscsv(): THREE.Group {
  const mats = createCompletionMaterials();
  const root = new THREE.Group();

  const bodyOdR = 73;
  const boreR = 31;
  const orificeR = 19;
  const connectionR = 77;
  const len = 880;
  const connLen = 75;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Lower threaded connection
  const lowerConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 15],
      [connectionR - 3, 20],
      [connectionR - 3, 55],
      [connectionR, 60],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(lowerConnection, "storm_choke_sscsv", "lowerConnection");
  root.add(lowerConnection);

  // 2) Outer housing body
  const housingBody = createRevolvedBody(
    [
      [boreR, connLen],
      [bodyOdR, connLen],
      [bodyOdR, len - connLen],
      [boreR, len - connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(housingBody, "storm_choke_sscsv", "housingBody");
  root.add(housingBody);

  // 3) Upper threaded connection
  const upperConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 60],
      [connectionR - 3, len - 55],
      [connectionR - 3, len - 20],
      [connectionR, len - 15],
      [connectionR, len],
      [boreR, len],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(upperConnection, "storm_choke_sscsv", "upperConnection");
  root.add(upperConnection);

  // 4) Orifice/bean restriction (velocity-sensing element)
  const orificeY = len / 2;
  const orifice = createRevolvedBody(
    [
      [boreR, orificeY - 20],
      [orificeR, orificeY - 20],
      [orificeR, orificeY + 20],
      [boreR, orificeY + 20],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(orifice, "storm_choke_sscsv", "orificeBean");
  root.add(orifice);

  // 5) Spring-loaded poppet/flapper (shown in closed position)
  const poppet = createRevolvedBody(
    [
      [orificeR + 2, orificeY - 15],
      [orificeR + 8, orificeY - 15],
      [orificeR + 8, orificeY - 5],
      [orificeR + 2, orificeY - 5],
    ],
    mats.elastomer,
    cut(mats.elastomer, 24)
  );
  tagCompletionPart(poppet, "storm_choke_sscsv", "springLoadedPoppet");
  root.add(poppet);

  // 6) Closing spring (helical representation)
  const springY = orificeY + 40;
  const spring = createRevolvedBody(
    [
      [boreR + 5, springY],
      [boreR + 15, springY],
      [boreR + 15, springY + 50],
      [boreR + 5, springY + 50],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 24)
  );
  tagCompletionPart(spring, "storm_choke_sscsv", "closingSpring");
  root.add(spring);

  // 7) Spring housing/seal
  const springHousing = createRevolvedBody(
    [
      [boreR + 16, springY - 10],
      [bodyOdR - 5, springY - 10],
      [bodyOdR - 5, springY + 60],
      [boreR + 16, springY + 60],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(springHousing, "storm_choke_sscsv", "springHousing");
  root.add(springHousing);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
