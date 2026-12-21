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
 * Model Definition Card — bpv_wellhead_plug
 * Configuration: representative back-pressure valve (BPV) wellhead protection plug, one-way check valve.
 * Geometry: body, external threads for tubing hanger profile, elastomer seal rings, spring-loaded check dart/poppet, cutaway.
 * Dimensions (representative): overall length 280 mm; body OD 146; bore 62; thread OD 154; spring housing OD 90.
 * Interfaces: external threaded profile for tubing hanger; spring-loaded check dart; elastomer seals; partial cutaway reveals mechanism.
 * State/confidence: static representative BPV in closed (check) state; representative educational model (no manufacturer drawing used).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createBpvWellheadPlug(): THREE.Group {
  const mats = createCompletionMaterials();
  const root = new THREE.Group();

  const bodyOdR = 73;
  const boreR = 31;
  const threadOdR = 77;
  const len = 280;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Lower external threaded connection (for tubing hanger profile)
  const lowerThread = createRevolvedBody(
    [
      [boreR, 0],
      [threadOdR, 0],
      [threadOdR, 40],
      [threadOdR - 3, 45],
      [threadOdR - 3, 65],
      [threadOdR, 70],
      [bodyOdR, 70],
      [boreR, 70],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(lowerThread, "bpv_wellhead_plug", "externalThreadedConnection");
  root.add(lowerThread);

  // 2) Main body
  const body = createRevolvedBody(
    [
      [boreR, 70],
      [bodyOdR, 70],
      [bodyOdR, len - 70],
      [boreR, len - 70],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(body, "bpv_wellhead_plug", "valveBody");
  root.add(body);

  // 3) Upper external thread (for retrieval/installation)
  const upperThread = createRevolvedBody(
    [
      [boreR, len - 70],
      [bodyOdR, len - 70],
      [threadOdR, len - 70],
      [threadOdR, len - 65],
      [threadOdR - 3, len - 45],
      [threadOdR - 3, len - 25],
      [threadOdR, len - 20],
      [threadOdR, len],
      [boreR, len],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(upperThread, "bpv_wellhead_plug", "upperRetrievalThread");
  root.add(upperThread);

  // 4) Elastomer seal rings (upper and lower)
  const sealRings = new THREE.Group();
  const sealPositions = [50, len - 50];
  for (const y of sealPositions) {
    const sealRing = createRevolvedBody(
      [
        [boreR + 2, y],
        [bodyOdR - 2, y],
        [bodyOdR - 2, y + 8],
        [boreR + 2, y + 8],
      ],
      mats.elastomer,
      cut(mats.elastomer, 24)
    );
    sealRings.add(sealRing);
  }
  tagCompletionPart(sealRings, "bpv_wellhead_plug", "elastomerSealRings");
  root.add(sealRings);

  // 5) Spring-loaded check dart/poppet (shown in closed position)
  const dartY = len / 2;
  const dart = createRevolvedBody(
    [
      [boreR + 3, dartY - 20],
      [boreR + 12, dartY - 20],
      [boreR + 12, dartY + 10],
      [boreR + 3, dartY + 10],
    ],
    mats.machined,
    cut(mats.machined, 24)
  );
  tagCompletionPart(dart, "bpv_wellhead_plug", "checkDartPoppet");
  root.add(dart);

  // 6) Closing spring
  const springY = dartY + 20;
  const spring = createRevolvedBody(
    [
      [boreR + 5, springY],
      [boreR + 18, springY],
      [boreR + 18, springY + 40],
      [boreR + 5, springY + 40],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 24)
  );
  tagCompletionPart(spring, "bpv_wellhead_plug", "closingSpring");
  root.add(spring);

  // 7) Spring seat/retainer
  const springSeat = createRevolvedBody(
    [
      [boreR + 19, springY - 5],
      [bodyOdR - 5, springY - 5],
      [bodyOdR - 5, springY + 45],
      [boreR + 19, springY + 45],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(springSeat, "bpv_wellhead_plug", "springSeat");
  root.add(springSeat);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
