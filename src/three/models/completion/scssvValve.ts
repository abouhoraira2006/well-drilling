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
 * Model Definition Card — scssv_valve
 * Configuration: representative tubing-retrievable, fail-safe-closed flapper safety valve (SCSSV / DHSV) shown in the open state (control pressure present); partial cutaway.
 * Geometry: outer housing with stepped internal chamber, through-bore end connections, sliding flow tube, hinged flapper held open, hardened seat ring, closing spring, external hydraulic control-line port stub and line.
 * Dimensions (representative): 880 mm length; body OD 146; through bore 62; connections 154 x 75; control-line stub envelope 188 wide; casing reference ID 178. No fixed control-line diameter is asserted.
 * Interfaces: upper/lower threaded tubing connections; external hydraulic control-line stub (representative); fail-safe closing spring returns the flapper on loss of control pressure (shown in 2D schematic).
 * State/confidence: static open state; matching 2D schematic contrasts control pressure present (open) vs. pressure lost (fail-safe closed); representative educational model (no manufacturer drawing or pressure/temperature/material rating claimed).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root); unused palette materials disposed by finalizeCompletionMaterials.
 */

export function createScssvValve(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.scssv_valve.referenceDimensions;
  const root = new THREE.Group();
  const len = dims.overallLength;
  const boreR = dims.throughBoreId / 2;
  const bodyR = dims.bodyOd / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Safety valve outer housing with internal chamber
  const safetyValveHousing = createRevolvedBody(
    [
      [boreR + 8, connLen],
      [bodyR, connLen],
      [bodyR, len - connLen],
      [boreR + 8, len - connLen],
      [boreR + 8, 620],
      [52, 588],
      [52, 250],
      [boreR + 8, 218],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 42)
  );
  tagCompletionPart(safetyValveHousing, "scssv_valve", "safetyValveHousing");
  root.add(safetyValveHousing);

  // 2) Sliding flow tube (open position, shifted downward)
  const flowTube = createRevolvedBody(
    [
      [boreR, 150],
      [42, 150],
      [42, 560],
      [46, 570],
      [46, 600],
      [boreR, 600],
    ],
    mats.machined,
    cut(mats.machined, 32)
  );
  tagCompletionPart(flowTube, "scssv_valve", "flowTube");
  root.add(flowTube);

  // 3) Hardened flapper seat ring
  const flapperSeat = createRevolvedBody(
    [
      [boreR - 2, 630],
      [52, 630],
      [52, 654],
      [boreR - 2, 654],
    ],
    mats.carbide,
    cut(mats.machined, 32)
  );
  tagCompletionPart(flapperSeat, "scssv_valve", "flapperSeat");
  root.add(flapperSeat);

  // 4) Hinged flapper shown open (swung downward about a tangential hinge)
  const hingeX = -50;
  const hingeY = 646;
  const flapperRadius = 39;
  const flapper = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(hingeX, hingeY, 0);
  pivot.rotation.z = THREE.MathUtils.degToRad(-78);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(flapperRadius, flapperRadius, 6, 30),
    mats.machined
  );
  disc.position.x = flapperRadius - 1;
  pivot.add(disc);
  // Raised sealing boss on the flapper face
  const flapperBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(flapperRadius * 0.62, flapperRadius * 0.62, 8, 24),
    mats.carbide
  );
  flapperBoss.position.x = flapperRadius - 1;
  pivot.add(flapperBoss);
  flapper.add(pivot);
  tagCompletionPart(flapper, "scssv_valve", "flapper");
  root.add(flapper);

  // 5) Hinge pin and knuckle
  const hingePin = new THREE.Group();
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(4.5, 4.5, 30, 14),
    mats.carbide
  );
  pin.rotation.x = Math.PI / 2;
  pin.position.set(hingeX, hingeY, 0);
  hingePin.add(pin);
  const knuckle = new THREE.Mesh(
    new THREE.CylinderGeometry(8, 8, 16, 16),
    mats.galvSteel
  );
  knuckle.rotation.x = Math.PI / 2;
  knuckle.position.set(hingeX, hingeY, 0);
  hingePin.add(knuckle);
  tagCompletionPart(hingePin, "scssv_valve", "hingePin");
  root.add(hingePin);

  // 6) Closing spring (fail-safe return coil above the seat)
  const closingSpring = new THREE.Group();
  const coilPoints: THREE.Vector3[] = [];
  const turns = 6;
  const samples = 120;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = t * Math.PI * 2 * turns;
    const y = 662 + t * 118;
    coilPoints.push(new THREE.Vector3(Math.cos(angle) * 41, y, Math.sin(angle) * 41));
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPoints);
  const coil = new THREE.Mesh(
    new THREE.TubeGeometry(coilCurve, 180, 2.7, 8, false),
    mats.machined
  );
  closingSpring.add(coil);
  const springSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(46, 46, 8, 24),
    mats.galvSteel
  );
  springSeat.position.y = 784;
  closingSpring.add(springSeat);
  tagCompletionPart(closingSpring, "scssv_valve", "closingSpring");
  root.add(closingSpring);

  // 7) External hydraulic control-line port stub and line
  const controlLineY = 760;
  const controlLinePort = new THREE.Group();
  const boss = new THREE.Mesh(
    new THREE.CylinderGeometry(19, 21, 24, 20),
    mats.galvSteel
  );
  boss.rotation.z = Math.PI / 2;
  boss.position.set(bodyR + 9, controlLineY, 0);
  controlLinePort.add(boss);
  const hexNut = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 18, 6),
    mats.machined
  );
  hexNut.rotation.z = Math.PI / 2;
  hexNut.position.set(bodyR + 30, controlLineY, 0);
  controlLinePort.add(hexNut);
  const portBore = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 5, 4, 12),
    mats.boreDark
  );
  portBore.rotation.z = Math.PI / 2;
  portBore.position.set(bodyR + 40, controlLineY, 0);
  controlLinePort.add(portBore);
  tagCompletionPart(controlLinePort, "scssv_valve", "controlLinePort");
  root.add(controlLinePort);

  const controlLine = new THREE.Group();
  const line = new THREE.Mesh(
    new THREE.CylinderGeometry(8, 8, 42, 16),
    mats.steelGrey
  );
  line.rotation.z = Math.PI / 2;
  line.position.set(bodyR + 60, controlLineY, 0);
  controlLine.add(line);
  const lineBore = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 4, 12),
    mats.boreDark
  );
  lineBore.rotation.z = Math.PI / 2;
  lineBore.position.set(bodyR + 82, controlLineY, 0);
  controlLine.add(lineBore);
  tagCompletionPart(controlLine, "scssv_valve", "controlLine");
  root.add(controlLine);

  // 8) Lower and upper threaded connections
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 18],
      [connectionR - 3, 24],
      [connectionR - 3, 54],
      [connectionR, 60],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(lowerThreadedConnection, "scssv_valve", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 60],
      [connectionR - 3, len - 54],
      [connectionR - 3, len - 24],
      [connectionR, len - 18],
      [connectionR, len],
      [boreR, len],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "scssv_valve", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
