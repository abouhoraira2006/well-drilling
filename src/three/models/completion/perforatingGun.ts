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
 * Model Definition Card — perforating_gun
 * Configuration: representative hollow-carrier perforating gun section with 60° spiral phasing, carrier tube, phased ports, tandem sub connections, and shallow opaque machined cutaway showing inert diagrammatic shaped-charge cases/liners and detonating cord.
 * Geometry: cylindrical carrier tube with through-bore, six phased ports per charge station (60° spiral), tandem sub end connections, internal shaped-charge case envelopes with restrained copper liner accents, central detonating cord, casing reference context.
 * Dimensions (representative): 1400 mm length; body OD 102; through-bore ID 76; connections 110 x 80; casing reference ID 178. Port count, phasing, charge envelope, and penetration performance are illustrative; no manufacturer drawing, job design, or explosive specification is asserted.
 * Interfaces: upper/lower tandem sub threaded connections; phased ports through carrier wall; internal charge case envelopes positioned at port stations; central detonating cord running through bore.
 * State/confidence: static representative educational model with inert diagrammatic shaped charges (no explosive recipe, firing instructions, or performance data); representative educational model (no manufacturer drawing, job design, or penetration claim).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root); unused palette materials disposed by finalizeCompletionMaterials.
 */

export function createPerforatingGun(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.perforating_gun.referenceDimensions;
  const root = new THREE.Group();
  const len = dims.overallLength;
  const boreR = dims.throughBoreId / 2;
  const bodyR = dims.bodyOd / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const casingIdR = (dims.referenceCasingId ?? 178) / 2;
  const casingOuterR = casingIdR + 12;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Casing reference wall (partial cutaway annulus context)
  const casingReference = createRevolvedBody(
    [
      [casingIdR, -20],
      [casingOuterR, -20],
      [casingOuterR, len + 20],
      [casingIdR, len + 20],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 44)
  );
  tagCompletionPart(casingReference, "perforating_gun", "casingReference");
  root.add(casingReference);

  // 2) Carrier tube with through-bore
  const carrierTube = createRevolvedBody(
    [
      [boreR, connLen],
      [bodyR, connLen],
      [bodyR, len - connLen],
      [boreR, len - connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 40)
  );
  tagCompletionPart(carrierTube, "perforating_gun", "carrierTube");
  root.add(carrierTube);

  // 3) Phased ports (60° spiral phasing - 6 ports per station)
  const phasedPorts = new THREE.Group();
  const portStations = [340, 540, 740, 940]; // 4 charge stations
  const portRadius = bodyR;
  
  for (const stationY of portStations) {
    for (let i = 0; i < 6; i++) {
      const angle = (i * 60) * (Math.PI / 180); // 60° phasing
      const port = new THREE.Mesh(
        new THREE.CylinderGeometry(5, 5, 14, 12),
        mats.boreDark
      );
      port.rotation.z = Math.PI / 2;
      port.position.set(
        Math.cos(angle) * portRadius,
        stationY,
        Math.sin(angle) * portRadius
      );
      phasedPorts.add(port);
      
      // Port cap/retainer ring
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(8, 8, 4, 14),
        mats.machined
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.set(
        Math.cos(angle) * (portRadius + 7),
        stationY,
        Math.sin(angle) * (portRadius + 7)
      );
      phasedPorts.add(cap);
    }
  }
  tagCompletionPart(phasedPorts, "perforating_gun", "phasedPorts");
  root.add(phasedPorts);

  // 4) Shaped charge cases with copper liners (diagrammatic, inert)
  const shapedChargeCases = new THREE.Group();
  for (const stationY of portStations) {
    // Create charge case envelope at each station (visible in cutaway)
    // Position charges at 0°, 120°, 240° for cutaway visibility
    const chargeAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    for (const angle of chargeAngles) {
      const chargeCase = new THREE.Mesh(
        new THREE.CylinderGeometry(12, 8, 32, 14),
        mats.carbide
      );
      chargeCase.rotation.z = Math.PI / 2;
      chargeCase.position.set(
        Math.cos(angle) * (boreR + 8),
        stationY,
        Math.sin(angle) * (boreR + 8)
      );
      shapedChargeCases.add(chargeCase);

      // Copper liner accent (restrained, diagrammatic)
      const liner = new THREE.Mesh(
        new THREE.ConeGeometry(6, 18, 12),
        mats.copper
      );
      liner.rotation.z = Math.PI / 2;
      liner.position.set(
        Math.cos(angle) * (boreR + 18),
        stationY,
        Math.sin(angle) * (boreR + 18)
      );
      shapedChargeCases.add(liner);
    }
  }
  tagCompletionPart(shapedChargeCases, "perforating_gun", "shapedChargeCases");
  root.add(shapedChargeCases);

  // 5) Copper liners (separate tagged part for inspection)
  const copperLiners = new THREE.Group();
  for (const stationY of portStations) {
    const chargeAngles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    for (const angle of chargeAngles) {
      const liner = new THREE.Mesh(
        new THREE.ConeGeometry(5, 14, 10),
        mats.copper
      );
      liner.rotation.z = Math.PI / 2;
      liner.position.set(
        Math.cos(angle) * (boreR + 16),
        stationY,
        Math.sin(angle) * (boreR + 16)
      );
      copperLiners.add(liner);
    }
  }
  tagCompletionPart(copperLiners, "perforating_gun", "copperLiners");
  root.add(copperLiners);

  // 6) Detonating cord running through the bore
  const detonatingCord = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 3, len - connLen * 2, 12),
    mats.safetyOrange
  );
  detonatingCord.position.y = len / 2;
  tagCompletionPart(detonatingCord, "perforating_gun", "detonatingCord");
  root.add(detonatingCord);

  // 7) Tandem sub lower connection
  const tandemSubLower = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 12],
      [connectionR - 4, 20],
      [connectionR - 4, 48],
      [connectionR, 56],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(tandemSubLower, "perforating_gun", "tandemSubLower");
  root.add(tandemSubLower);

  // 8) Tandem sub upper connection
  const tandemSubUpper = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 56],
      [connectionR - 4, len - 48],
      [connectionR - 4, len - 20],
      [connectionR, len - 12],
      [connectionR, len],
      [boreR, len],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(tandemSubUpper, "perforating_gun", "tandemSubUpper");
  root.add(tandemSubUpper);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
