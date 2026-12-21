import * as THREE from "three";
import {
  CUTAWAY_WINDOW_LENGTH,
  CUTAWAY_WINDOW_START,
  createCompletionMaterials,
  createHandwheel,
  createRevolvedBody,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — prod_choke
 * Configuration: angle-pattern forged body with adjustable needle-and-seat trim (globe principle), partial cutaway; fixed/positive bean internals excluded.
 * Flow path: vertical bottom inlet -> lower chamber -> seat throat (annular throttling zone around needle) -> upper chamber -> +X horizontal outlet; top bonnet/stem/handwheel.
 * Dimensions (representative): 660 mm vertical envelope (-280..+382); width ~410; body OD 190; nominal bore 52; inlet/outlet flange OD 165 x 40; seat throat radius 18.
 * Interfaces: bottom vertical inlet flange, +X horizontal outlet flange, two pressure-tap ports (upstream/downstream), top adjusting stem/handwheel.
 * State: static partially open needle exposes throttling gap; not simulated; no pressure/temperature/material rating or API compliance claim.
 * Confidence: representative educational model (no manufacturer drawing used).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

function cutOptions(capMaterial: THREE.Material) {
  return {
    phiStart: CUTAWAY_WINDOW_START,
    phiLength: CUTAWAY_WINDOW_LENGTH,
    segments: 44,
    capMaterial,
  };
}

export function createProdChoke(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.prod_choke.referenceDimensions;
  const root = new THREE.Group();

  const flangeR = dims.connectionOd / 2;
  const boreR = dims.throughBoreId / 2;
  const flangeT = dims.connectionLength;
  const inletFaceY = -280;
  const inletFlangeTop = inletFaceY + flangeT; // -240

  // 1) Bottom inlet connection: vertical flange + neck with bore into lower chamber
  const inletConnection = createRevolvedBody(
    [
      [boreR, inletFaceY],
      [flangeR, inletFaceY],
      [flangeR, inletFlangeTop],
      [58, inletFlangeTop],
      [58, -130],
      [boreR, -130],
    ],
    mats.steelGrey,
    cutOptions(mats.galvSteel)
  );
  tagCompletionPart(inletConnection, "prod_choke", "inletConnection");
  root.add(inletConnection);

  // 2) Forged choke body: barrels around lower chamber, seat pocket, upper chamber, bonnet bore
  const chokeBody = createRevolvedBody(
    [
      [58, -130],
      [95, -110],
      [95, 110],
      [58, 130],
      [58, 190],
      [30, 190],
      [30, 95],
      [50, 90],
      [50, 18],
      [47, 18],
      [47, -10],
      [50, -10],
      [50, -95],
      [boreR, -100],
      [boreR, -130],
    ],
    mats.steelGrey,
    cutOptions(mats.galvSteel)
  );
  tagCompletionPart(chokeBody, "prod_choke", "chokeBody");
  root.add(chokeBody);

  // 3) Hardened seat ring with throat radius 18, sectioned with the same window
  const seat = createRevolvedBody(
    [
      [18, -10],
      [46, -10],
      [46, 16],
      [18, 16],
    ],
    mats.machined,
    cutOptions(mats.machined)
  );
  tagCompletionPart(seat, "prod_choke", "seat");
  root.add(seat);

  // 4) Tapered adjustable needle (shown partially open within the seat throat)
  const needle = createRevolvedBody(
    [
      [0.6, -4],
      [3, -1],
      [11, 14],
      [15, 30],
      [15, 58],
      [11, 84],
      [12, 96],
    ],
    mats.machined,
    { segments: 32, closed: false, caps: false }
  );
  tagCompletionPart(needle, "prod_choke", "needle");
  root.add(needle);

  // 5) Adjusting stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(12, 12, 264, 20),
    mats.machined
  );
  stem.position.y = 96 + 132;
  tagCompletionPart(stem, "prod_choke", "stem");
  root.add(stem);

  // 6) Bonnet with bolted lower flange and packing bore
  const bonnet = createRevolvedBody(
    [
      [28, 190],
      [75, 190],
      [75, 214],
      [64, 214],
      [64, 295],
      [18, 295],
      [18, 232],
      [28, 232],
    ],
    mats.steelGrey,
    cutOptions(mats.galvSteel)
  );
  tagCompletionPart(bonnet, "prod_choke", "bonnet");
  root.add(bonnet);

  // 7) Stem packing stack (cut) + gland nut
  const packing = new THREE.Group();
  for (const py of [236, 256, 276]) {
    packing.add(
      createRevolvedBody(
        [
          [12, py],
          [18, py],
          [18, py + 18],
          [12, py + 18],
        ],
        mats.elastomer,
        cutOptions(mats.elastomer)
      )
    );
  }
  packing.add(
    createRevolvedBody(
      [
        [14, 295],
        [44, 295],
        [44, 314],
        [36, 314],
        [36, 330],
        [14, 330],
      ],
      mats.galvSteel,
      cutOptions(mats.machined)
    )
  );
  tagCompletionPart(packing, "prod_choke", "packing");
  root.add(packing);

  // 8) Handwheel assembly with collar
  const handwheel = new THREE.Group();
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(22, 22, 20, 20),
    mats.steelGrey
  );
  collar.position.y = 340;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 26, 18),
    mats.galvSteel
  );
  hub.position.y = 360;
  const wheel = createHandwheel(102, 12, mats.safetyYellow, mats.galvSteel, 4);
  wheel.position.y = 372;
  handwheel.add(collar, hub, wheel);
  tagCompletionPart(handwheel, "prod_choke", "handwheel");
  root.add(handwheel);

  // 9) Side outlet (+X) from the upper chamber: open neck + flange + dark bore face
  const outletConnection = new THREE.Group();
  const outletY = 54;
  const outletNeck = createRevolvedBody(
    [
      [24, 86],
      [44, 86],
      [44, 190],
      [24, 190],
    ],
    mats.steelGrey,
    { segments: 28 }
  );
  outletNeck.rotation.z = -Math.PI / 2;
  outletNeck.position.y = outletY;
  outletConnection.add(outletNeck);

  const outletFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(flangeR, flangeR, flangeT, 30),
    mats.galvSteel
  );
  outletFlange.rotation.z = Math.PI / 2;
  outletFlange.position.set(210, outletY, 0);
  outletConnection.add(outletFlange);

  const outletBoreFace = new THREE.Mesh(
    new THREE.CylinderGeometry(boreR, boreR, 4, 20),
    mats.boreDark
  );
  outletBoreFace.rotation.z = Math.PI / 2;
  outletBoreFace.position.set(231, outletY, 0);
  outletConnection.add(outletBoreFace);
  tagCompletionPart(outletConnection, "prod_choke", "outletConnection");
  root.add(outletConnection);

  // 10) Pressure-tap ports: upstream on lower body (-X), downstream on outlet neck (+Y)
  const upstreamTap = new THREE.Group();
  const upBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(20, 20, 56, 14),
    mats.steelGrey
  );
  upBoss.rotation.z = Math.PI / 2;
  upBoss.position.set(-118, -55, 0);
  const upPlug = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14, 26, 6),
    mats.galvSteel
  );
  upPlug.rotation.z = Math.PI / 2;
  upPlug.position.set(-158, -55, 0);
  upstreamTap.add(upBoss, upPlug);
  tagCompletionPart(upstreamTap, "prod_choke", "upstreamTap");
  root.add(upstreamTap);

  const downstreamTap = new THREE.Group();
  const downBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 18, 40, 14),
    mats.steelGrey
  );
  downBoss.position.set(150, outletY + 60, 0);
  const downPlug = new THREE.Mesh(
    new THREE.CylinderGeometry(13, 13, 22, 6),
    mats.galvSteel
  );
  downPlug.position.set(150, outletY + 90, 0);
  downstreamTap.add(downBoss, downPlug);
  tagCompletionPart(downstreamTap, "prod_choke", "downstreamTap");
  root.add(downstreamTap);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
