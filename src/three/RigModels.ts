import * as THREE from "three";

export interface RigModelRefs {
  root: THREE.Group;
  travelingAssembly: THREE.Group;
  rotaryBushing: THREE.Group;
  slipsGroup: THREE.Group;
  ironRoughneck: THREE.Group;
  pipeStandInTransit: THREE.Group;
  bopAnnularRing: THREE.Mesh;
  bopLeftRam: THREE.Mesh;
  bopRightRam: THREE.Mesh;
  shakerDecks: THREE.Group[];
  pumpPistons: THREE.Mesh[];
  agitatorShafts: THREE.Mesh[];
  mudPitFluid: THREE.Mesh;
  flowPulses: THREE.Mesh[];
  blowoutPlume: THREE.Mesh;
  update(params: {
    dt: number;
    rpm: number;
    spm: number;
    flowOutLpm: number;
    blockNormalizedY: number;
    slipsSet: boolean;
    roughneckExtended: boolean;
    standInTransitProgress: number;
    bopClosed: boolean;
    pitGainM3: number;
    lostCirculationActive: boolean;
    isBlowout: boolean;
  }): void;
}

function tagEquipment(obj: THREE.Object3D, id: string) {
  obj.userData.equipmentId = id;
  obj.traverse((child) => {
    child.userData.equipmentId = id;
  });
}

export function createRigModels(): RigModelRefs {
  const root = new THREE.Group();

  // High-Contrast CAD PBR Materials
  const galvSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.72,
    roughness: 0.28,
  });
  const steelGrey = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.75,
    roughness: 0.3,
  });
  const darkDeck = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.55,
    roughness: 0.48,
  });
  const safetyYellow = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.35,
    roughness: 0.28,
  });
  const safetyOrange = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    metalness: 0.35,
    roughness: 0.32,
  });
  const safetyRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.4,
    roughness: 0.3,
  });
  const industrialBlue = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    metalness: 0.45,
    roughness: 0.32,
  });
  const windowGlow = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // ================= 1. GROUND HORIZON GRID (STRICT y = 0) =================
  const grid = new THREE.GridHelper(40, 40, 0x334155, 0x1e293b);
  grid.position.y = 0.0;
  root.add(grid);

  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({
      color: 0x0b1120,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -0.01;
  root.add(groundPlane);

  // ================= 2. H-BEAM SUBSTRUCTURE & ELEVATED RIG FLOOR (y = 0 to +4.2) =================
  const floorY = 4.2;
  const subGroup = new THREE.Group();

  // Base Skid Pads sitting cleanly ON TOP OF y = 0
  for (const pz of [-3.5, 3.5]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.22, 0.55), steelGrey);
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
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, floorY - 0.2, 0.32), steelGrey);
    leg.position.set(lx, 0.2 + (floorY - 0.2) / 2, lz);
    leg.castShadow = true;
    subGroup.add(leg);
  }
  // Substructure cross H-beams
  for (const bz of [-3.5, 3.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.36, 0.3), steelGrey);
    beam.position.set(0, floorY - 0.32, bz);
    subGroup.add(beam);
  }
  // Dark Diamond-Plate Deck Floor
  const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, 8.0), darkDeck);
  deck.position.set(0, floorY, 0);
  deck.receiveShadow = true;
  subGroup.add(deck);

  // Red Safety Handrails with Vertical Stanchions
  const railGeoX = new THREE.BoxGeometry(8.2, 0.06, 0.06);
  const railGeoZ = new THREE.BoxGeometry(0.06, 0.06, 8.0);
  for (const ry of [floorY + 0.55, floorY + 1.08]) {
    const rBack = new THREE.Mesh(railGeoX, safetyRed);
    rBack.position.set(0, ry, -3.95);
    const rLeft = new THREE.Mesh(railGeoZ, safetyRed);
    rLeft.position.set(-4.05, ry, 0);
    const rRight = new THREE.Mesh(railGeoZ, safetyRed);
    rRight.position.set(4.05, ry, 0);
    subGroup.add(rBack, rLeft, rRight);
  }
  for (let sx = -4.0; sx <= 4.0; sx += 2.0) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), safetyRed);
    post.position.set(sx, floorY + 0.55, -3.95);
    subGroup.add(post);
  }

  // Inclined Steel Staircase anchored from y = 0 up to Rig Floor (front-left)
  for (let i = 0; i < 8; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.38), galvSteel);
    step.position.set(-4.65, 0.25 + i * 0.5, 3.4 - i * 0.44);
    subGroup.add(step);
  }
  for (const sideX of [-5.2, -4.1]) {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 5.4), safetyRed);
    stringer.position.set(sideX, floorY / 2, 1.85);
    stringer.rotation.x = Math.atan2(floorY, 3.6);
    subGroup.add(stringer);
  }

  // Doghouse (Driller's Cabin) on left-back of Rig Floor
  const doghouse = new THREE.Group();
  const dhBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.5), steelGrey);
  dhBody.position.set(-2.9, floorY + 1.25, -2.5);
  const dhWin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 1.3), windowGlow);
  dhWin.position.set(-1.78, floorY + 1.45, -2.4);
  doghouse.add(dhBody, dhWin);
  subGroup.add(doghouse);
  root.add(subGroup);

  // ================= 3. TAPERED DERRICK, CROWN BLOCK, WIRELINE & PIPE SETBACK =================
  const mastGroup = new THREE.Group();
  const mastH = 15.8;
  const baseHalf = 2.3;
  const topHalf = 0.85;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (const [cx, cz] of corners) {
    const p1 = new THREE.Vector3(cx * baseHalf, floorY + 0.15, cz * baseHalf);
    const p2 = new THREE.Vector3(cx * topHalf, floorY + mastH, cz * topHalf);
    const len = p1.distanceTo(p2);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, len, 8), galvSteel);
    leg.position.copy(p1).lerp(p2, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    leg.castShadow = true;
    mastGroup.add(leg);
  }
  const levels = 7;
  for (let i = 1; i <= levels; i++) {
    const t = i / levels;
    const tPrev = (i - 1) / levels;
    const y = floorY + 0.15 + t * (mastH - 0.15);
    const yPrev = floorY + 0.15 + tPrev * (mastH - 0.15);
    const hw = baseHalf + t * (topHalf - baseHalf);
    const hwPrev = baseHalf + tPrev * (topHalf - baseHalf);

    const barX = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 0.09, 0.09), galvSteel);
    barX.position.set(0, y, -hw);
    const barX2 = barX.clone();
    barX2.position.set(0, y, hw);
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, hw * 2), galvSteel);
    barZ.position.set(-hw, y, 0);
    const barZ2 = barZ.clone();
    barZ2.position.set(hw, y, 0);
    mastGroup.add(barX, barX2, barZ, barZ2);

    const diagLen = Math.hypot(hw + hwPrev, y - yPrev);
    const diag = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, diagLen, 6), galvSteel);
    diag.position.set(0, (y + yPrev) / 2, -(hw + hwPrev) / 2);
    diag.rotation.z = Math.atan2(hw + hwPrev, y - yPrev);
    mastGroup.add(diag);
  }

  // Monkey Board Platform + Guardrails
  const monkeyBoard = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.3), safetyYellow);
  monkeyBoard.position.set(-0.65, floorY + 9.4, -0.5);
  mastGroup.add(monkeyBoard);

  // Exterior Caged Ladder
  for (let ly = floorY + 0.5; ly < floorY + mastH - 1; ly += 0.55) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.04), safetyYellow);
    rung.position.set(2.1 - ((ly - floorY) / mastH) * 1.1, ly, -1.8);
    mastGroup.add(rung);
  }

  // Dual Vertical Guide Rails
  for (const gx of [-0.68, 0.68]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, mastH - 0.8, 0.12), steelGrey);
    rail.position.set(gx, floorY + mastH / 2, -0.35);
    mastGroup.add(rail);
  }
  tagEquipment(mastGroup, "derrick_mast");
  root.add(mastGroup);

  // Crown Block with Grooved Sheaves
  const crown = new THREE.Group();
  const crownFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 2.2), safetyYellow);
  crownFrame.position.set(0, floorY + mastH + 0.2, 0);
  crown.add(crownFrame);
  for (const sx of [-0.36, 0, 0.36]) {
    const sheave = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 16), steelGrey);
    sheave.rotation.z = Math.PI / 2;
    sheave.position.set(sx, floorY + mastH + 0.55, 0);
    crown.add(sheave);
  }
  tagEquipment(crown, "crown_block");
  root.add(crown);

  // Pipe Setback Rack
  const setbackRack = new THREE.Group();
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.5), darkDeck);
  rackBase.position.set(-1.65, floorY + 0.2, -0.65);
  setbackRack.add(rackBase);
  for (let rx = 0; rx < 3; rx++) {
    for (let rz = 0; rz < 2; rz++) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8.8, 8), galvSteel);
      stand.position.set(-2.0 + rx * 0.32, floorY + 4.6, -0.85 + rz * 0.35);
      setbackRack.add(stand);
    }
  }
  root.add(setbackRack);

  // Animated Pipe Stand in Transit
  const pipeStandInTransit = new THREE.Group();
  const transitPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7.8, 10), safetyYellow);
  const transitJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.36, 10), steelGrey);
  transitJoint.position.set(0, -3.8, 0);
  pipeStandInTransit.add(transitPipe, transitJoint);
  pipeStandInTransit.position.set(-1.65, floorY + 4.5, -0.65);
  pipeStandInTransit.visible = false;
  root.add(pipeStandInTransit);

  // ================= 4. TRAVELING BLOCK, WIRELINE CABLES, TOP DRIVE & ROTARY HOSE =================
  const travelingAssembly = new THREE.Group();
  const tBlock = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.75), safetyYellow);
  tBlock.position.set(0, 1.4, 0);
  travelingAssembly.add(tBlock);
  for (const bx of [-0.4, 0.4]) {
    const bail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.4, 8), galvSteel);
    bail.position.set(bx, 0.2, 0);
    travelingAssembly.add(bail);
  }
  const tdsMotor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.98), safetyOrange);
  travelingAssembly.add(tdsMotor);
  // Cooling Fins on TDS
  for (let fy = -0.45; fy <= 0.45; fy += 0.22) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 1.04), steelGrey);
    fin.position.set(0, fy, 0);
    travelingAssembly.add(fin);
  }
  const tdsQuill = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 12), galvSteel);
  tdsQuill.position.set(0, -1.05, 0);
  travelingAssembly.add(tdsQuill);
  travelingAssembly.position.set(0, floorY + 7.2, 0);
  tagEquipment(travelingAssembly, "top_drive");
  root.add(travelingAssembly);

  // 6 Taut Steel Wirelines from Crown Block to Traveling Block (dynamically scaled in update)
  const wirelinesGroup = new THREE.Group();
  const wirelines: THREE.Mesh[] = [];
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
  for (let w = 0; w < 6; w++) {
    const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), wireMat);
    const wx = -0.3 + (w % 3) * 0.3;
    const wz = w < 3 ? -0.14 : 0.14;
    wl.position.set(wx, floorY + 12, wz);
    wirelinesGroup.add(wl);
    wirelines.push(wl);
  }
  root.add(wirelinesGroup);

  // Standpipe & Continuously Flexing Rotary Hose (anchored to Standpipe top -> TDS Gooseneck)
  const standpipeTop = new THREE.Vector3(3.6, floorY + 5.8, -1.2);
  const standpipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, floorY + 5.8, 10),
    industrialBlue
  );
  standpipe.position.set(3.6, (floorY + 5.8) / 2, -1.2);
  root.add(standpipe);

  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35, metalness: 0.4 });
  let rotaryHoseMesh = new THREE.Mesh(new THREE.BufferGeometry(), hoseMat);
  root.add(rotaryHoseMesh);

  // Drawworks Drum with Wound Cable
  const drawworks = new THREE.Group();
  const dwDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.8, 16), steelGrey);
  dwDrum.rotation.z = Math.PI / 2;
  dwDrum.position.set(-2.3, floorY + 0.85, -2.0);
  const dwMotor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.2), industrialBlue);
  dwMotor.position.set(-3.3, floorY + 0.7, -2.0);
  drawworks.add(dwDrum, dwMotor);
  tagEquipment(drawworks, "drawworks");
  root.add(drawworks);

  // ================= 5. ROTARY TABLE, SLIPS & IRON ROUGHNECK =================
  const rotaryGroup = new THREE.Group();
  const rtHousing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 2.0), steelGrey);
  rtHousing.position.set(0, floorY + 0.24, 0);
  rotaryGroup.add(rtHousing);

  const rotaryBushing = new THREE.Group();
  const bushingCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 16), safetyYellow);
  const lug = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.18), darkDeck);
  lug.position.set(0, 0.12, 0);
  rotaryBushing.add(bushingCyl, lug);
  rotaryBushing.position.set(0, floorY + 0.36, 0);
  rotaryGroup.add(rotaryBushing);
  tagEquipment(rotaryGroup, "drill_pipe");
  root.add(rotaryGroup);

  const slipsGroup = new THREE.Group();
  const slipL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.42), safetyOrange);
  slipL.position.set(-0.26, 0, 0);
  const slipR = slipL.clone();
  slipR.position.set(0.26, 0, 0);
  slipsGroup.add(slipL, slipR);
  slipsGroup.position.set(0, floorY + 0.8, 0);
  root.add(slipsGroup);

  const ironRoughneck = new THREE.Group();
  const rnBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.75), darkDeck);
  rnBase.position.set(0, 0.47, 0);
  const rnArm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 0.36), safetyOrange);
  rnArm.position.set(-0.7, 0.88, 0);
  const rnJaws = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.6), safetyYellow);
  rnJaws.position.set(-1.25, 0.88, 0);
  ironRoughneck.add(rnBase, rnArm, rnJaws);
  ironRoughneck.position.set(2.5, floorY + 0.18, 0);
  root.add(ironRoughneck);

  // ================= 6. DETAILED 10,000 PSI BOP STACK & CHOKE MANIFOLD (y = 0 to +4.0) =================
  const bopGroup = new THREE.Group();
  const wellhead = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.55, 16), steelGrey);
  wellhead.position.set(0, 0.275, 0);
  bopGroup.add(wellhead);

  // Bolted Steel Flanges + 3 Stacked Ram Preventers + Opposing Hydraulic Bonnet Cylinders & Tie-Rods
  const ramsBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.05, 1.2), safetyRed);
  ramsBody.position.set(0, 1.6, 0);
  bopGroup.add(ramsBody);
  for (const fy of [0.6, 1.25, 1.9, 2.55]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.1, 16), galvSteel);
    flange.position.set(0, fy, 0);
    bopGroup.add(flange);
  }
  for (const ry of [0.95, 1.6, 2.25]) {
    const actL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.05, 12), safetyRed);
    actL.rotation.z = Math.PI / 2;
    actL.position.set(-1.25, ry, 0);
    const actR = actL.clone();
    actR.position.set(1.25, ry, 0);
    const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 6), galvSteel);
    tieRod.rotation.z = Math.PI / 2;
    tieRod.position.set(0, ry + 0.16, 0.35);
    bopGroup.add(actL, actR, tieRod);
  }
  const bopLeftRam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.48), safetyYellow);
  bopLeftRam.position.set(-0.55, 1.6, 0);
  const bopRightRam = bopLeftRam.clone();
  bopRightRam.position.set(0.55, 1.6, 0);
  bopGroup.add(bopLeftRam, bopRightRam);

  const annularBody = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.88, 16), safetyRed);
  annularBody.position.set(0, 3.1, 0);
  const bopAnnularRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 8, 16), safetyYellow);
  bopAnnularRing.rotation.x = Math.PI / 2;
  bopAnnularRing.position.set(0, 3.1, 0);
  bopGroup.add(annularBody, bopAnnularRing);
  tagEquipment(annularBody, "annular_preventer");
  tagEquipment(ramsBody, "pipe_rams");
  root.add(bopGroup);

  // Choke Manifold Skid on Ground (y = 0) + Rigid Choke Line from BOP
  const chokeGroup = new THREE.Group();
  const chokeSkid = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 1.6), darkDeck);
  chokeSkid.position.set(-6.2, 0.12, 3.4);
  const chokeBuffer = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 12), safetyRed);
  chokeBuffer.rotation.z = Math.PI / 2;
  chokeBuffer.position.set(-6.2, 0.72, 3.4);
  for (const vx of [-6.9, -6.2, -5.5]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 12), safetyYellow);
    wheel.position.set(vx, 1.15, 3.4);
    chokeGroup.add(wheel);
  }
  const chokeFeed = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.2, 8), safetyRed);
  chokeFeed.rotation.z = Math.PI / 2;
  chokeFeed.position.set(-3.1, 1.15, 1.7);
  chokeFeed.rotation.y = -0.5;
  chokeGroup.add(chokeSkid, chokeBuffer, chokeFeed);
  tagEquipment(chokeGroup, "choke_manifold");
  root.add(chokeGroup);

  // ================= 7. SURFACE MUD PITS, 2x TRIPLEX PUMPS, 2x SHALE SHAKERS (ALL ON y = 0) =================
  // Active Mud Pits (y = 0 to 2.2)
  const pitsGroup = new THREE.Group();
  const tankSkid = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 2.9), darkDeck);
  tankSkid.position.set(11.8, 0.11, 0);
  const tankWalls = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 1.9, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, transparent: true, opacity: 0.42, metalness: 0.5 })
  );
  tankWalls.position.set(11.8, 1.17, 0);
  const mudPitFluid = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.35, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45 })
  );
  mudPitFluid.position.set(11.8, 0.9, 0);
  pitsGroup.add(tankSkid, tankWalls, mudPitFluid);

  const agitatorShafts: THREE.Mesh[] = [];
  for (const ax of [10.3, 11.3, 12.3, 13.3]) {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10), safetyOrange);
    motor.position.set(ax, 2.38, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), galvSteel);
    shaft.position.set(ax, 1.35, 0);
    pitsGroup.add(motor, shaft);
    agitatorShafts.push(shaft);
  }
  tagEquipment(pitsGroup, "active_mud_pits");
  root.add(pitsGroup);

  // 2x Triplex Mud Pumps (y = 0)
  const pumpGroup = new THREE.Group();
  const pumpPistons: THREE.Mesh[] = [];
  for (const pz of [-1.4, 1.4]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.1), darkDeck);
    skid.position.set(7.0, 0.12, pz);
    const power = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.35, 1.75), industrialBlue);
    power.position.set(7.6, 0.92, pz);
    const fluid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 1.65), safetyRed);
    fluid.position.set(6.0, 0.78, pz);
    const damp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), safetyOrange);
    damp.position.set(6.0, 1.7, pz);
    pumpGroup.add(skid, power, fluid, damp);

    for (let i = -1; i <= 1; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 10), safetyYellow);
      p.rotation.z = Math.PI / 2;
      p.position.set(6.5, 0.82, pz + i * 0.48);
      pumpGroup.add(p);
      pumpPistons.push(p);
    }
  }
  tagEquipment(pumpGroup, "mud_pumps");
  root.add(pumpGroup);

  // 2x Shale Shakers on 4 Helical Coil Springs + Twin Orange Vibrator Motors
  const shakerGroup = new THREE.Group();
  const shakerDecks: THREE.Group[] = [];
  for (const sz of [-1.25, 1.25]) {
    const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.75, 1.85), darkDeck);
    sBase.position.set(-6.8, 0.375, sz);
    shakerGroup.add(sBase);

    // 4 Helical Coil Springs per Shaker
    for (const sx of [-7.9, -5.7]) {
      for (const spz of [sz - 0.7, sz + 0.7]) {
        const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 10), safetyYellow);
        spring.position.set(sx, 0.92, spz);
        shakerGroup.add(spring);
      }
    }

    const sDeck = new THREE.Group();
    const basket = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.34, 1.55), galvSteel);
    basket.rotation.z = -0.14;
    const meshScreen = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.04, 1.45), safetyYellow);
    meshScreen.rotation.z = -0.14;
    meshScreen.position.y = 0.18;
    const vibMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.85, 10), safetyOrange);
    vibMotor.rotation.x = Math.PI / 2;
    vibMotor.position.set(0, 0.42, 0);
    sDeck.add(basket, meshScreen, vibMotor);
    sDeck.position.set(-6.8, 1.22, sz);
    shakerGroup.add(sDeck);
    shakerDecks.push(sDeck);
  }
  tagEquipment(shakerGroup, "shale_shaker");
  root.add(shakerGroup);

  // Connecting Steel Manifolds (Suction, Discharge->Standpipe, Return->Shaker)
  const suctionPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 10), industrialBlue);
  suctionPipe.rotation.z = Math.PI / 2;
  suctionPipe.position.set(9.2, 0.65, 0);
  const dischPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.0, 10), industrialBlue);
  dischPipe.rotation.z = Math.PI / 2;
  dischPipe.position.set(4.8, 0.8, -0.8);
  const returnPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.2, 10), safetyYellow);
  returnPipe.rotation.z = Math.PI / 2;
  returnPipe.position.set(-3.4, 2.0, 0);
  root.add(suctionPipe, dischPipe, returnPipe);

  // Glowing Flow Pulses proportional to SPM
  const flowPulses: THREE.Mesh[] = [];
  const pulseGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 6; i++) {
    const fp = new THREE.Mesh(pulseGeo, pulseMat);
    root.add(fp);
    flowPulses.push(fp);
  }

  // Blowout Plume
  const blowoutPlume = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 10.0, 14),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.72 })
  );
  blowoutPlume.rotation.x = Math.PI;
  blowoutPlume.position.set(0, floorY + 5.0, 0);
  blowoutPlume.visible = false;
  root.add(blowoutPlume);

  let phase = 0;

  return {
    root,
    travelingAssembly,
    rotaryBushing,
    slipsGroup,
    ironRoughneck,
    pipeStandInTransit,
    bopAnnularRing,
    bopLeftRam,
    bopRightRam,
    shakerDecks,
    pumpPistons,
    agitatorShafts,
    mudPitFluid,
    flowPulses,
    blowoutPlume,
    update({
      dt,
      rpm,
      spm,
      flowOutLpm,
      blockNormalizedY,
      slipsSet,
      roughneckExtended,
      standInTransitProgress,
      bopClosed,
      pitGainM3,
      lostCirculationActive,
      isBlowout,
    }) {
      // Global Pause Freeze: if dt === 0, zero motion
      if (dt > 0) {
        phase += dt;
        if (rpm > 0) {
          rotaryBushing.rotation.y += (rpm / 60) * Math.PI * 2 * dt;
        }
        for (const sh of agitatorShafts) {
          sh.rotation.y += dt * 3.5;
        }
      }

      const targetBlockY = floorY + 2.6 + Math.min(1, Math.max(0, blockNormalizedY)) * 8.8;
      if (dt > 0) {
        travelingAssembly.position.y += (targetBlockY - travelingAssembly.position.y) * Math.min(1, dt * 5);
      }

      const crownY = floorY + mastH + 0.2;
      const tbTopY = travelingAssembly.position.y + 1.8;
      const wireLen = Math.max(0.5, crownY - tbTopY);
      for (const wl of wirelines) {
        wl.scale.y = wireLen;
        wl.position.y = tbTopY + wireLen / 2;
      }

      const tdsPos = new THREE.Vector3(
        travelingAssembly.position.x + 0.55,
        travelingAssembly.position.y + 0.35,
        travelingAssembly.position.z
      );
      const midSagY = Math.min(standpipeTop.y, tdsPos.y) - 1.6;
      const midPt = standpipeTop.clone().lerp(tdsPos, 0.5);
      midPt.y = midSagY;
      const curve = new THREE.CatmullRomCurve3([standpipeTop, midPt, tdsPos]);
      rotaryHoseMesh.geometry.dispose();
      rotaryHoseMesh.geometry = new THREE.TubeGeometry(curve, 14, 0.08, 8, false);

      const targetSlipsY = slipsSet ? floorY + 0.38 : floorY + 0.9;
      const targetRnX = roughneckExtended ? 1.35 : 2.5;
      if (dt > 0) {
        slipsGroup.position.y += (targetSlipsY - slipsGroup.position.y) * Math.min(1, dt * 8);
        ironRoughneck.position.x += (targetRnX - ironRoughneck.position.x) * Math.min(1, dt * 6);
      }

      if (standInTransitProgress > 0.01) {
        pipeStandInTransit.visible = true;
        const p = Math.min(1, Math.max(0, standInTransitProgress));
        pipeStandInTransit.position.set(
          -1.65 * (1 - p),
          floorY + 4.5 + Math.sin(p * Math.PI) * 2.5,
          -0.65 * (1 - p)
        );
      } else {
        pipeStandInTransit.visible = false;
      }

      const ramTargetX = bopClosed ? 0.22 : 0.58;
      if (dt > 0) {
        bopLeftRam.position.x += (-ramTargetX - bopLeftRam.position.x) * Math.min(1, dt * 9);
        bopRightRam.position.x += (ramTargetX - bopRightRam.position.x) * Math.min(1, dt * 9);
        const ringScale = bopClosed ? 0.65 : 1.0;
        bopAnnularRing.scale.lerp(new THREE.Vector3(ringScale, ringScale, 1), Math.min(1, dt * 9));
      }

      // Active Mud Pit level linked to Pit Gain / Lost Circulation
      const lcDrop = lostCirculationActive ? -0.35 : 0;
      const pitScale = Math.min(1.38, Math.max(0.35, 1 + pitGainM3 * 0.08 + lcDrop));
      mudPitFluid.scale.y = pitScale;
      mudPitFluid.position.y = 0.22 + 0.68 * pitScale;

      // Flow pulses strictly driven by SPM (0 SPM = hidden/stopped)
      const activeFlow = spm > 1 && !bopClosed;
      flowPulses.forEach((fp, idx) => {
        fp.visible = activeFlow;
        if (activeFlow) {
          const t = ((idx / flowPulses.length) + phase * (spm / 140)) % 1;
          if (idx < 3) {
            fp.position.set(6.0 - t * 2.4, 0.8, -0.8);
          } else {
            fp.position.set(-0.5 - t * 6.0, 2.0, 0);
          }
        }
      });

      if (dt > 0 && spm > 1) {
        const w = (spm / 60) * Math.PI * 2;
        pumpPistons.forEach((p, idx) => {
          p.position.x = 6.5 + Math.sin(phase * w + (idx * 2 * Math.PI) / 3) * 0.24;
        });
      }

      // Shale Shaker vibrates ONLY when Flow Out > 10 && !bopClosed && isRunning
      if (dt > 0 && flowOutLpm > 10 && !bopClosed) {
        for (const sd of shakerDecks) {
          sd.position.y = 1.22 + Math.sin(phase * 36) * 0.045;
        }
      }

      blowoutPlume.visible = isBlowout;
      if (dt > 0 && isBlowout) {
        blowoutPlume.scale.set(
          1 + Math.sin(phase * 18) * 0.15,
          1 + Math.cos(phase * 14) * 0.12,
          1 + Math.sin(phase * 18) * 0.15
        );
      }
    },
  };
}
