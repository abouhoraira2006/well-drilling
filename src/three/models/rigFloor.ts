import * as THREE from "three";
import { FLOOR_Y, tagEquipment, type RigMaterials } from "./shared";

export interface RigFloorAssembly {
  group: THREE.Group;
  travelingAssembly: THREE.Group;
  wirelines: THREE.Mesh[];
  standpipeTop: THREE.Vector3;
  rotaryHoseMesh: THREE.Mesh;
  rotaryBushing: THREE.Group;
  slipsGroup: THREE.Group;
  ironRoughneck: THREE.Group;
  setRotaryHoseMesh(mesh: THREE.Mesh): void;
}

export function createTopDriveMesh(mats: RigMaterials): THREE.Group {
  const { galvSteel, steelGrey, safetyYellow, safetyOrange } = mats;
  const tds = new THREE.Group();

  // Multi-Sheave Traveling Block + Side Plates
  const tBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.18, 0.78),
    safetyYellow
  );
  tBlock.position.set(0, 1.45, 0);
  tds.add(tBlock);

  for (const sz of [-0.18, 0, 0.18]) {
    const sheave = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.09, 16),
      steelGrey
    );
    sheave.rotation.x = Math.PI / 2;
    sheave.position.set(0, 1.45, sz);
    tds.add(sheave);
  }

  // Heavy Swivel Bail + Gooseneck
  for (const bx of [-0.42, 0.42]) {
    const bail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.38, 10),
      galvSteel
    );
    bail.position.set(bx, 0.25, 0);
    tds.add(bail);
  }
  const gooseneck = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.08, 8, 14, Math.PI),
    safetyOrange
  );
  gooseneck.position.set(0.36, 0.85, 0);
  tds.add(gooseneck);

  // Main Gearbox & Ribbed AC Drive Motor
  const tdsMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.62, 1.35, 18),
    safetyOrange
  );
  tds.add(tdsMotor);

  for (let fy = -0.48; fy <= 0.48; fy += 0.22) {
    const fin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.66, 0.06, 18),
      steelGrey
    );
    fin.position.set(0, fy, 0);
    tds.add(fin);
  }

  // Pipe Handler Collar + Elevator Links
  const ibopCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.24, 14),
    safetyYellow
  );
  ibopCollar.position.set(0, -0.78, 0);
  const tdsQuill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.92, 14),
    galvSteel
  );
  tdsQuill.position.set(0, -1.12, 0);
  tds.add(ibopCollar, tdsQuill);

  for (const lx of [-0.32, 0.32]) {
    const link = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.88, 8),
      galvSteel
    );
    link.position.set(lx, -1.1, 0);
    tds.add(link);
  }

  tagEquipment(tds, "top_drive");
  return tds;
}

export function createRigFloorAssembly(mats: RigMaterials): RigFloorAssembly {
  const group = new THREE.Group();
  const {
    galvSteel,
    steelGrey,
    darkDeck,
    safetyYellow,
    safetyOrange,
    safetyRed,
    industrialBlue,
    windowGlow,
    wireMat,
    hoseMat,
  } = mats;

  // Substructure & Deck
  const subGroup = new THREE.Group();
  for (const pz of [-3.5, 3.5]) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 0.22, 0.55),
      steelGrey
    );
    pad.position.set(0, 0.11, pz);
    subGroup.add(pad);
  }
  const legPositions = [
    [-3.6, -3.5],
    [3.6, -3.5],
    [-3.6, 3.5],
    [3.6, 3.5],
    [-1.8, -3.5],
    [1.8, -3.5],
  ];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, FLOOR_Y - 0.2, 0.32),
      steelGrey
    );
    leg.position.set(lx, 0.2 + (FLOOR_Y - 0.2) / 2, lz);
    leg.castShadow = true;
    subGroup.add(leg);
  }
  for (const bz of [-3.5, 3.5]) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.36, 0.3),
      steelGrey
    );
    beam.position.set(0, FLOOR_Y - 0.32, bz);
    subGroup.add(beam);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, 8.0), darkDeck);
  deck.position.set(0, FLOOR_Y, 0);
  deck.receiveShadow = true;
  subGroup.add(deck);

  const railGeoX = new THREE.BoxGeometry(8.2, 0.06, 0.06);
  const railGeoZ = new THREE.BoxGeometry(0.06, 0.06, 8.0);
  for (const ry of [FLOOR_Y + 0.55, FLOOR_Y + 1.08]) {
    const rBack = new THREE.Mesh(railGeoX, safetyRed);
    rBack.position.set(0, ry, -3.95);
    const rLeft = new THREE.Mesh(railGeoZ, safetyRed);
    rLeft.position.set(-4.05, ry, 0);
    const rRight = new THREE.Mesh(railGeoZ, safetyRed);
    rRight.position.set(4.05, ry, 0);
    subGroup.add(rBack, rLeft, rRight);
  }
  for (let sx = -4.0; sx <= 4.0; sx += 2.0) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.1, 0.06),
      safetyRed
    );
    post.position.set(sx, FLOOR_Y + 0.55, -3.95);
    subGroup.add(post);
  }

  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.1, 0.38),
      galvSteel
    );
    step.position.set(-4.65, 0.25 + i * 0.5, 3.4 - i * 0.44);
    subGroup.add(step);
  }
  for (const sideX of [-5.2, -4.1]) {
    const stringer = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.18, 5.4),
      safetyRed
    );
    stringer.position.set(sideX, FLOOR_Y / 2, 1.85);
    stringer.rotation.x = Math.atan2(FLOOR_Y, 3.6);
    subGroup.add(stringer);
  }

  const doghouse = new THREE.Group();
  const dhBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.2, 2.5),
    steelGrey
  );
  dhBody.position.set(-2.9, FLOOR_Y + 1.25, -2.5);
  const dhWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.75, 1.3),
    windowGlow
  );
  dhWin.position.set(-1.78, FLOOR_Y + 1.45, -2.4);
  doghouse.add(dhBody, dhWin);
  subGroup.add(doghouse);
  group.add(subGroup);

  // Top Drive & Traveling Block
  const travelingAssembly = createTopDriveMesh(mats);
  travelingAssembly.position.set(0, FLOOR_Y + 7.2, 0);
  group.add(travelingAssembly);

  const wirelinesGroup = new THREE.Group();
  const wirelines: THREE.Mesh[] = [];
  for (let w = 0; w < 6; w++) {
    const wl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1, 6),
      wireMat
    );
    const wx = -0.3 + (w % 3) * 0.3;
    const wz = w < 3 ? -0.14 : 0.14;
    wl.position.set(wx, FLOOR_Y + 12, wz);
    wirelinesGroup.add(wl);
    wirelines.push(wl);
  }
  group.add(wirelinesGroup);

  const standpipeTop = new THREE.Vector3(3.6, FLOOR_Y + 5.8, -1.2);
  const standpipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, FLOOR_Y + 5.8, 10),
    industrialBlue
  );
  standpipe.position.set(3.6, (FLOOR_Y + 5.8) / 2, -1.2);
  group.add(standpipe);

  let rotaryHoseMesh: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(), hoseMat);
  group.add(rotaryHoseMesh);

  // Drawworks
  const drawworks = new THREE.Group();
  const dwDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.7, 1.8, 16),
    steelGrey
  );
  dwDrum.rotation.z = Math.PI / 2;
  dwDrum.position.set(-2.3, FLOOR_Y + 0.85, -2.0);
  const dwMotor = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 1.0, 1.2),
    industrialBlue
  );
  dwMotor.position.set(-3.3, FLOOR_Y + 0.7, -2.0);
  drawworks.add(dwDrum, dwMotor);
  tagEquipment(drawworks, "drawworks");
  group.add(drawworks);

  // Rotary Table, Slips & Iron Roughneck
  const rotaryGroup = new THREE.Group();
  const rtHousing = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.34, 2.0),
    steelGrey
  );
  rtHousing.position.set(0, FLOOR_Y + 0.24, 0);
  rotaryGroup.add(rtHousing);

  const rotaryBushing = new THREE.Group();
  const bushingCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.24, 16),
    safetyYellow
  );
  const lug = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.14, 0.18),
    darkDeck
  );
  lug.position.set(0, 0.12, 0);
  rotaryBushing.add(bushingCyl, lug);
  rotaryBushing.position.set(0, FLOOR_Y + 0.36, 0);
  rotaryGroup.add(rotaryBushing);
  tagEquipment(rotaryGroup, "drill_pipe");
  group.add(rotaryGroup);

  const slipsGroup = new THREE.Group();
  const slipL = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.38, 0.42),
    safetyOrange
  );
  slipL.position.set(-0.26, 0, 0);
  const slipR = slipL.clone();
  slipR.position.set(0.26, 0, 0);
  slipsGroup.add(slipL, slipR);
  slipsGroup.position.set(0, FLOOR_Y + 0.8, 0);
  group.add(slipsGroup);

  const ironRoughneck = new THREE.Group();
  const rnBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.95, 0.75),
    darkDeck
  );
  rnBase.position.set(0, 0.47, 0);
  const rnArm = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.28, 0.36),
    safetyOrange
  );
  rnArm.position.set(-0.7, 0.88, 0);
  const rnJaws = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.52, 0.6),
    safetyYellow
  );
  rnJaws.position.set(-1.25, 0.88, 0);
  ironRoughneck.add(rnBase, rnArm, rnJaws);
  ironRoughneck.position.set(2.5, FLOOR_Y + 0.18, 0);
  group.add(ironRoughneck);

  return {
    group,
    travelingAssembly,
    wirelines,
    standpipeTop,
    get rotaryHoseMesh() {
      return rotaryHoseMesh;
    },
    setRotaryHoseMesh(mesh: THREE.Mesh) {
      rotaryHoseMesh = mesh;
    },
    rotaryBushing,
    slipsGroup,
    ironRoughneck,
  };
}
