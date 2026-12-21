import * as THREE from "three";
import {
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — ssd_sleeve
 * Configuration: representative sliding-side-door (SSD) circulation sleeve shown open, connecting tubing bore and casing annulus; partial cutaway.
 * Geometry: outer housing with annular communication ports, inner shifting sleeve with aligned ports, representative shifting profile grooves, upper/lower elastomer seal stacks, threaded end connections.
 * Dimensions (representative): 720 mm length; body OD 146; through bore 76; connections 154 x 72; casing reference ID 178. Shifting profile, port count, and seal dimensions are illustrative only (no universal wireline profile claimed).
 * Interfaces: upper/lower threaded tubing connections; radial communication ports between tubing bore and annulus (aligned in open state); internal shifting profile for wireline/slickline shifting tool.
 * State/confidence: static open state; matching 2D schematic contrasts open vs. closed communication (flow arrows appear only in the open state); representative educational model (no manufacturer drawing or pressure/temperature/material rating claimed).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root); unused palette materials disposed by finalizeCompletionMaterials.
 */

export function createSsdSleeve(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.ssd_sleeve.referenceDimensions;
  const root = new THREE.Group();
  const len = dims.overallLength;
  const boreR = dims.throughBoreId / 2;
  const bodyR = dims.bodyOd / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Outer sliding-sleeve housing (inner wall clears the shifting sleeve)
  const housingInnerR = 54;
  const slidingSleeveHousing = createRevolvedBody(
    [
      [housingInnerR, connLen],
      [bodyR, connLen],
      [bodyR, len - connLen],
      [housingInnerR, len - connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 42)
  );
  tagCompletionPart(slidingSleeveHousing, "ssd_sleeve", "slidingSleeveHousing");
  root.add(slidingSleeveHousing);

  // 2) Inner shifting sleeve (partial cutaway, shown shifted to open position)
  const shiftingSleeve = createRevolvedBody(
    [
      [boreR, 108],
      [48, 108],
      [48, 612],
      [boreR, 612],
    ],
    mats.machined,
    cut(mats.machined, 36)
  );
  // Representative shifting profile grooves near the upper sleeve end
  const shiftingProfile = new THREE.Group();
  for (const y of [148, 184, 220]) {
    const groove = new THREE.Mesh(
      new THREE.TorusGeometry(boreR + 1.5, 3.2, 8, 26),
      mats.carbide
    );
    groove.rotation.x = Math.PI / 2;
    groove.position.y = y;
    shiftingProfile.add(groove);
  }
  tagCompletionPart(shiftingProfile, "ssd_sleeve", "shiftingProfile");
  shiftingSleeve.add(shiftingProfile);
  tagCompletionPart(shiftingSleeve, "ssd_sleeve", "shiftingSleeve");
  // Re-tag shifting profile after attaching to keep its own part ID/name.
  tagCompletionPart(shiftingProfile, "ssd_sleeve", "shiftingProfile");
  root.add(shiftingSleeve);

  // 3) Annular communication ports (representative radial ports around the housing and sleeve)
  const communicationPorts = new THREE.Group();
  const portAngles = [180, 215, 250, 285, 320, 0];
  for (const angleDeg of portAngles) {
    const a = THREE.MathUtils.degToRad(angleDeg);
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    for (const y of [330, 370]) {
      const housingPort = new THREE.Mesh(
        new THREE.CylinderGeometry(6, 6, 50, 12),
        mats.boreDark
      );
      housingPort.position.set(sx * ((48 + bodyR) / 2), y, sz * ((48 + bodyR) / 2));
      housingPort.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(sx, 0, sz)
      );
      communicationPorts.add(housingPort);

      const sleevePort = new THREE.Mesh(
        new THREE.CylinderGeometry(5.4, 5.4, 14, 12),
        mats.boreDark
      );
      sleevePort.position.set(sx * 43, y, sz * 43);
      sleevePort.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(sx, 0, sz)
      );
      communicationPorts.add(sleevePort);
    }
  }
  tagCompletionPart(communicationPorts, "ssd_sleeve", "communicationPorts");
  root.add(communicationPorts);

  // 4) Upper and lower elastomer seal stacks on the shifting sleeve
  const upperSealStack = new THREE.Group();
  for (const y of [260, 292]) {
    const seal = createRevolvedBody(
      [
        [48.5, y - 10],
        [53.5, y - 10],
        [53.5, y + 10],
        [48.5, y + 10],
      ],
      mats.elastomer,
      cut(mats.elastomer, 32)
    );
    upperSealStack.add(seal);
  }
  tagCompletionPart(upperSealStack, "ssd_sleeve", "upperSealStack");
  root.add(upperSealStack);

  const lowerSealStack = new THREE.Group();
  for (const y of [482, 514, 546]) {
    const seal = createRevolvedBody(
      [
        [48.5, y - 10],
        [53.5, y - 10],
        [53.5, y + 10],
        [48.5, y + 10],
      ],
      mats.elastomer,
      cut(mats.elastomer, 32)
    );
    lowerSealStack.add(seal);
  }
  tagCompletionPart(lowerSealStack, "ssd_sleeve", "lowerSealStack");
  root.add(lowerSealStack);

  // 5) Lower and upper threaded connections
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 16],
      [connectionR - 3, 22],
      [connectionR - 3, 50],
      [connectionR, 56],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(lowerThreadedConnection, "ssd_sleeve", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 56],
      [connectionR - 3, len - 50],
      [connectionR - 3, len - 22],
      [connectionR, len - 16],
      [connectionR, len],
      [boreR, len],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "ssd_sleeve", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
