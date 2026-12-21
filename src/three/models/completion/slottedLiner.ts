import * as THREE from "three";
import {
  CUTAWAY_WINDOW_LENGTH,
  CUTAWAY_WINDOW_START,
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — slotted_liner
 * Configuration: base slotted liner only; staggered axial slots, threaded pin/box ends, bow-spring centralizer; no wire wrap.
 * Geometry: partial-cutaway base pipe with recessed dark slot pattern, stepped threaded connections, two collars and 6 bow springs, casing reference.
 * Dimensions (representative): 1500 mm length; body OD 140; bore 118; connections 154 x 80; casing reference ID 158.
 * Interfaces: threaded upper box / lower pin ends, optional centralizer contact toward casing; open slots communicate annulus and bore.
 * State/confidence: static assembled; representative educational model (no manufacturer drawing); slot pattern is illustrative.
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createSlottedLiner(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.slotted_liner.referenceDimensions;
  const root = new THREE.Group();

  const casingIdR = (dims.referenceCasingId ?? 158) / 2;
  const casingOuterR = casingIdR + 12;
  const pipeOuterR = dims.bodyOd / 2;
  const boreR = dims.throughBoreId / 2;
  const connectionR = dims.connectionOd / 2;
  const len = dims.overallLength;
  const connLen = dims.connectionLength;
  const cut = (cap: THREE.Material, segments = 32) => cutawayOptions(cap, segments);

  // 1) Casing reference
  const casingReference = createRevolvedBody(
    [
      [casingIdR, -20],
      [casingOuterR, -20],
      [casingOuterR, len + 20],
      [casingIdR, len + 20],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 40)
  );
  tagCompletionPart(casingReference, "slotted_liner", "casingReference");
  root.add(casingReference);

  // 2) Base pipe body (slotted interval, partial cutaway)
  const bodyStart = connLen;
  const bodyEnd = len - connLen;
  const basePipe = createRevolvedBody(
    [
      [boreR, bodyStart],
      [pipeOuterR, bodyStart],
      [pipeOuterR, bodyEnd],
      [boreR, bodyEnd],
    ],
    mats.galvSteel,
    cut(mats.machined, 36)
  );
  tagCompletionPart(basePipe, "slotted_liner", "basePipe");
  root.add(basePipe);

  // 3) Lower threaded pin connection
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR - 3, 0],
      [connectionR - 3, 12],
      [connectionR, 18],
      [connectionR, connLen - 18],
      [connectionR - 4, connLen - 12],
      [connectionR - 4, connLen],
      [boreR, connLen],
    ],
    mats.steelGrey,
    cut(mats.machined, 30)
  );
  tagCompletionPart(lowerThreadedConnection, "slotted_liner", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  // 4) Upper threaded box connection
  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 18],
      [connectionR - 4, len - 12],
      [connectionR - 4, len - 4],
      [connectionR, len - 4],
      [connectionR, len],
      [boreR, len],
    ],
    mats.steelGrey,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "slotted_liner", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  // 5) Staggered axial slots (clean, non-overlapping rows)
  const slotPattern = new THREE.Group();
  const slotGeo = new THREE.BoxGeometry(5.4, 58, 2.2);
  const rows = 9;
  const columns = 10;
  const slotStartY = 250;
  const rowPitch = 105;
  const arcStart = CUTAWAY_WINDOW_START + THREE.MathUtils.degToRad(7);
  const arcEnd =
    CUTAWAY_WINDOW_START + CUTAWAY_WINDOW_LENGTH - THREE.MathUtils.degToRad(7);
  const colStep = (arcEnd - arcStart) / columns;
  for (let r = 0; r < rows; r++) {
    const y = slotStartY + r * rowPitch;
    const offset = r % 2 === 0 ? 0.5 : 0;
    for (let c = 0; c < columns; c++) {
      const phi = arcStart + (c + offset) * colStep;
      if (phi < arcStart || phi > arcEnd) continue;
      const slot = new THREE.Mesh(slotGeo, mats.boreDark);
      const radius = pipeOuterR - 0.6;
      slot.position.set(Math.sin(phi) * radius, y, Math.cos(phi) * radius);
      slot.rotation.y = phi;
      slotPattern.add(slot);
    }
  }
  tagCompletionPart(slotPattern, "slotted_liner", "slotPattern");
  root.add(slotPattern);

  // 6) Optional bow-spring centralizer near upper end
  const centralizer = new THREE.Group();
  const collarY0 = 1190;
  const collarY1 = 1330;
  centralizer.add(
    createRevolvedBody(
      [
        [pipeOuterR, collarY0],
        [pipeOuterR + 7, collarY0],
        [pipeOuterR + 7, collarY0 + 16],
        [pipeOuterR, collarY0 + 16],
      ],
      mats.machined,
      cut(mats.machined, 30)
    ),
    createRevolvedBody(
      [
        [pipeOuterR, collarY1 - 16],
        [pipeOuterR + 7, collarY1 - 16],
        [pipeOuterR + 7, collarY1],
        [pipeOuterR, collarY1],
      ],
      mats.machined,
      cut(mats.machined, 30)
    )
  );
  const bowStart = CUTAWAY_WINDOW_START + 0.18;
  const bowEnd =
    CUTAWAY_WINDOW_START + CUTAWAY_WINDOW_LENGTH - 0.18;
  const bowCount = 6;
  for (let i = 0; i < bowCount; i++) {
    const phi = bowStart + ((bowEnd - bowStart) * (i + 0.5)) / bowCount;
    const rNorm = pipeOuterR + 7;
    const rBulge = casingIdR - 0.6;
    const p0 = new THREE.Vector3(
      Math.sin(phi) * rNorm,
      collarY0 + 12,
      Math.cos(phi) * rNorm
    );
    const p2 = new THREE.Vector3(
      Math.sin(phi) * rNorm,
      collarY1 - 12,
      Math.cos(phi) * rNorm
    );
    const p1 = new THREE.Vector3(
      Math.sin(phi) * rBulge,
      (collarY0 + collarY1) / 2,
      Math.cos(phi) * rBulge
    );
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const bow = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 3, 5, false),
      mats.galvSteel
    );
    centralizer.add(bow);
  }
  tagCompletionPart(centralizer, "slotted_liner", "centralizer");
  root.add(centralizer);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
