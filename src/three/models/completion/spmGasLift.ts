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
 * Model Definition Card — spm_gas_lift
 * Configuration: representative eccentric side-pocket mandrel (SPM) with a seated gas-lift valve, orienting sleeve, and pocket communication ports; partial cutaway.
 * Geometry: ovalized mandrel body with full-bore main tubing passage, offset eccentric pocket shell, internal valve body with stem/bellows/check dart, orienting sleeve/key, inlet and discharge ports, casing reference.
 * Dimensions (representative): 1050 mm length; body OD 124; main bore 62; connections 124 x 70; pocket offset envelope 186 wide; casing reference ID 178. No manufacturer pocket profile or fixed valve size is asserted.
 * Interfaces: upper/lower threaded tubing connections; annulus-to-pocket inlet port and pocket-to-bore discharge port shown in section; orienting sleeve/key interface for wireline or kickover tool alignment.
 * State/confidence: static with valve seated and ports open for illustrative annulus-to-tubing gas lift; representative educational model (no manufacturer drawing, valve size, or pressure/temperature rating claimed).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root); unused palette materials disposed by finalizeCompletionMaterials.
 */

export function createSpmGasLift(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.spm_gas_lift.referenceDimensions;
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
  tagCompletionPart(casingReference, "spm_gas_lift", "casingReference");
  root.add(casingReference);

  // 2) Ovalized / eccentric side-pocket mandrel body with full-bore passage
  const sidePocketMandrel = createRevolvedBody(
    [
      [boreR, connLen],
      [bodyR, connLen],
      [bodyR, len - connLen],
      [boreR, len - connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 40)
  );
  tagCompletionPart(sidePocketMandrel, "spm_gas_lift", "sidePocketMandrel");
  root.add(sidePocketMandrel);

  // 3) Eccentric pocket shell offset to +X side of the mandrel
  const pocketCenterX = 48;
  const pocketY0 = 410;
  const pocketY1 = 770;
  const eccentricPocket = createRevolvedBody(
    [
      [18, pocketY0],
      [27, pocketY0],
      [27, pocketY1],
      [18, pocketY1],
    ],
    mats.steelGrey,
    cut(mats.machined, 32)
  );
  eccentricPocket.position.x = pocketCenterX;
  tagCompletionPart(eccentricPocket, "spm_gas_lift", "eccentricPocket");
  root.add(eccentricPocket);

  // 4) Seated gas-lift valve body inside the eccentric pocket
  const gasLiftValve = createRevolvedBody(
    [
      [9, 438],
      [19, 438],
      [19, 472],
      [16, 486],
      [16, 716],
      [20, 728],
      [20, 752],
      [9, 752],
    ],
    mats.machined,
    cut(mats.galvSteel, 28)
  );
  gasLiftValve.position.x = pocketCenterX;
  tagCompletionPart(gasLiftValve, "spm_gas_lift", "gasLiftValve");
  root.add(gasLiftValve);

  // 5) Valve stem, bellows stack, and check dart internals
  const valveStemBellows = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 238, 14),
    mats.carbide
  );
  stem.position.set(pocketCenterX, 582, 0);
  valveStemBellows.add(stem);
  const dart = new THREE.Mesh(
    new THREE.ConeGeometry(8, 26, 16),
    mats.carbide
  );
  dart.rotation.x = Math.PI;
  dart.position.set(pocketCenterX, 462, 0);
  valveStemBellows.add(dart);
  for (let i = 0; i < 6; i++) {
    const bellows = new THREE.Mesh(
      new THREE.TorusGeometry(9.5, 2.2, 8, 20),
      mats.machined
    );
    bellows.rotation.x = Math.PI / 2;
    bellows.position.set(pocketCenterX, 660 + i * 14, 0);
    valveStemBellows.add(bellows);
  }
  tagCompletionPart(valveStemBellows, "spm_gas_lift", "valveStemBellows");
  root.add(valveStemBellows);

  // 6) Orienting / keying sleeve inside the main bore near the upper end
  const orientingSleeve = createRevolvedBody(
    [
      [boreR, 210],
      [boreR + 7, 210],
      [boreR + 7, 330],
      [boreR, 330],
    ],
    mats.galvSteel,
    cut(mats.machined, 32)
  );
  // Internal orienting key / chute visible in the cutaway
  const keyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(12, 64, 11),
    mats.machined
  );
  keyMesh.position.set(-(boreR - 5), 270, 0);
  keyMesh.rotation.z = 0.22;
  orientingSleeve.add(keyMesh);
  tagCompletionPart(orientingSleeve, "spm_gas_lift", "orientingSleeve");
  root.add(orientingSleeve);

  // 7) Pocket communication ports: annulus-to-pocket inlet and pocket-to-bore discharge
  const pocketPorts = new THREE.Group();
  // Annulus injection-gas inlet ports (representative)
  for (const y of [690, 724]) {
    const inlet = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.5, 42, 14),
      mats.boreDark
    );
    inlet.rotation.z = Math.PI / 2;
    inlet.position.set(pocketCenterX + 34, y, 0);
    pocketPorts.add(inlet);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(10, 10, 10, 16),
      mats.machined
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.set(pocketCenterX + 55, y, 0);
    pocketPorts.add(collar);
  }
  // Discharge ports from pocket lower end into the main tubing bore
  for (const y of [440, 468]) {
    const discharge = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.5, 30, 14),
      mats.boreDark
    );
    discharge.rotation.z = Math.PI / 2;
    discharge.position.set(pocketCenterX - 20, y, 0);
    pocketPorts.add(discharge);
  }
  tagCompletionPart(pocketPorts, "spm_gas_lift", "pocketPorts");
  root.add(pocketPorts);

  // 8) Lower and upper threaded connections
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 16],
      [connectionR - 3, 22],
      [connectionR - 3, 52],
      [connectionR, 58],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(lowerThreadedConnection, "spm_gas_lift", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 58],
      [connectionR - 3, len - 52],
      [connectionR - 3, len - 22],
      [connectionR, len - 16],
      [connectionR, len],
      [boreR, len],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "spm_gas_lift", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
