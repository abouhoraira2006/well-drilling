import * as THREE from "three";
import {
  createBoltCircle,
  createCompletionMaterials,
  createHandwheel,
  createRevolvedBody,
  cylinderBetween,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
  type CompletionMaterials,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — xmas_tree
 * Configuration: conventional vertical production tree; manual LMV (-X handwheel), hydraulic UMV (-X actuator), swab valve (+Z handwheel), top cap.
 * Wings: +X production wing (manual PWV + choke interface); -X kill/injection wing (manual KWV + connector); two pressure-tap ports on tree body.
 * Dimensions (representative): 1740 x 1280 mm envelope; body OD 270; bore 78; flange OD 340 x 70; tubing ref 73 OD.
 * Interfaces: flanged vertical stack, +X choke interface flange, -X kill flange, flanged wing outlets, side taps (representative, bolt counts illustrative).
 * State: static illustrative valve/actuator positions (not simulated); excluded: horizontal/monobore/dual trees, pressure class, hydraulic circuit, API compliance claims.
 * Confidence: representative educational model (no manufacturer drawing used).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

function addBoltsAlongX(
  parent: THREE.Group,
  x: number,
  y: number,
  ringRadius: number,
  count: number,
  boltRadius: number,
  length: number,
  material: THREE.Material
): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(boltRadius, boltRadius, length, 6),
      material
    );
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(x, y + Math.sin(a) * ringRadius, Math.cos(a) * ringRadius);
    parent.add(bolt);
  }
}

function xCylinder(
  radius: number,
  length: number,
  x: number,
  y: number,
  material: THREE.Material,
  segments = 22
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, segments),
    material
  );
  mesh.rotation.z = Math.PI / 2;
  mesh.position.set(x, y, 0);
  return mesh;
}

function buildWingValve(
  mats: CompletionMaterials,
  side: 1 | -1,
  centerX: number,
  y: number
): THREE.Group {
  const group = new THREE.Group();
  group.add(xCylinder(112, 28, side * (centerX - 80), y, mats.galvSteel));
  group.add(xCylinder(98, 160, side * centerX, y, mats.steelGrey));
  group.add(xCylinder(112, 28, side * (centerX + 80), y, mats.galvSteel));
  addBoltsAlongX(group, side * (centerX - 80), y, 92, 8, 7, 44, mats.steelGrey);
  addBoltsAlongX(group, side * (centerX + 80), y, 92, 8, 7, 44, mats.steelGrey);

  const bonnet = new THREE.Mesh(
    new THREE.CylinderGeometry(46, 56, 66, 18),
    mats.steelGrey
  );
  bonnet.position.set(side * centerX, y + 126, 0);
  const cover = new THREE.Mesh(
    new THREE.CylinderGeometry(64, 64, 16, 18),
    mats.galvSteel
  );
  cover.position.set(side * centerX, y + 167, 0);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 54, 12),
    mats.machined
  );
  stem.position.set(side * centerX, y + 200, 0);
  const wheel = createHandwheel(92, 11, mats.safetyYellow, mats.galvSteel, 3);
  wheel.position.set(side * centerX, y + 236, 0);
  group.add(bonnet, cover, stem, wheel);
  return group;
}

export function createXmasTree(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.xmas_tree.referenceDimensions;
  const root = new THREE.Group();

  const boreR = dims.throughBoreId / 2;
  const flangeR = dims.connectionOd / 2;
  const flangeT = dims.connectionLength;
  const bodyR = 120;
  const neckR = 95;
  const teeR = 135;
  const valveY = 215;
  const umvY = 545;
  const wingY = 950;

  // 1) Wellhead connection flange
  const wellheadConnection = new THREE.Group();
  wellheadConnection.add(
    createRevolvedBody(
      [
        [boreR, 0],
        [flangeR, 0],
        [flangeR, flangeT],
        [boreR, flangeT],
      ],
      mats.galvSteel,
      { segments: 44 }
    )
  );
  wellheadConnection.add(
    createBoltCircle(12, flangeR - 34, flangeT / 2, 9, flangeT + 30, mats.steelGrey)
  );
  tagCompletionPart(wellheadConnection, "xmas_tree", "wellheadConnection");
  root.add(wellheadConnection);

  // 2) Lower Master Valve (manual handwheel on -X)
  const lmv = new THREE.Group();
  lmv.add(
    createRevolvedBody(
      [
        [boreR, 70],
        [150, 70],
        [150, 100],
        [boreR, 100],
      ],
      mats.galvSteel,
      { segments: 40 }
    ),
    createRevolvedBody(
      [
        [boreR, 100],
        [bodyR, 100],
        [bodyR, 330],
        [boreR, 330],
      ],
      mats.steelGrey,
      { segments: 40 }
    ),
    createRevolvedBody(
      [
        [boreR, 330],
        [150, 330],
        [150, 360],
        [boreR, 360],
      ],
      mats.galvSteel,
      { segments: 40 }
    )
  );
  const lmvBonnet = xCylinder(72, 86, -163, valveY, mats.steelGrey);
  const lmvCover = xCylinder(88, 24, -218, valveY, mats.galvSteel);
  const lmvStem = xCylinder(16, 104, -282, valveY, mats.machined, 14);
  const lmvWheel = createHandwheel(128, 13, mats.safetyYellow, mats.galvSteel, 3);
  lmvWheel.rotation.z = Math.PI / 2;
  lmvWheel.position.set(-345, valveY, 0);
  addBoltsAlongX(lmv, -218, valveY, 74, 8, 7, 36, mats.steelGrey);
  lmv.add(lmvBonnet, lmvCover, lmvStem, lmvWheel);
  tagCompletionPart(lmv, "xmas_tree", "lowerMasterValve");
  root.add(lmv);

  // 3) Spool neck between master valves
  const bodyGroup = new THREE.Group();
  const neckBetween = new THREE.Mesh(
    new THREE.CylinderGeometry(neckR, neckR, 40, 28),
    mats.steelGrey
  );
  neckBetween.position.y = 380;
  bodyGroup.add(neckBetween);

  // 4) Upper Master Valve (manual body + hydraulic actuator on -X)
  const umv = new THREE.Group();
  umv.add(
    createRevolvedBody(
      [
        [boreR, 400],
        [150, 400],
        [150, 430],
        [boreR, 430],
      ],
      mats.galvSteel,
      { segments: 40 }
    ),
    createRevolvedBody(
      [
        [boreR, 430],
        [bodyR, 430],
        [bodyR, 660],
        [boreR, 660],
      ],
      mats.steelGrey,
      { segments: 40 }
    ),
    createRevolvedBody(
      [
        [boreR, 660],
        [150, 660],
        [150, 690],
        [boreR, 690],
      ],
      mats.galvSteel,
      { segments: 40 }
    )
  );
  umv.add(xCylinder(74, 86, -163, umvY, mats.steelGrey));
  umv.add(xCylinder(90, 24, -218, umvY, mats.galvSteel));
  tagCompletionPart(umv, "xmas_tree", "upperMasterValve");
  root.add(umv);

  const actuator = new THREE.Group();
  actuator.add(xCylinder(98, 200, -337, umvY, mats.safetyRed, 28));
  actuator.add(xCylinder(106, 24, -449, umvY, mats.galvSteel, 28));
  actuator.add(xCylinder(58, 22, -472, umvY, mats.steelGrey, 22));
  actuator.add(xCylinder(14, 58, -512, umvY, mats.machined, 12));
  actuator.add(xCylinder(20, 12, -544, umvY, mats.machined, 12));
  // Hydraulic supply ports (illustrative connections)
  for (const px of [-295, -395]) {
    const port = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 14, 36, 12),
      mats.galvSteel
    );
    port.position.set(px, umvY + 108, 0);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 14, 12),
      mats.hoseMat
    );
    cap.position.set(px, umvY + 132, 0);
    actuator.add(port, cap);
  }
  for (const py of [-110, 110]) {
    const tieRod = cylinderBetween(
      new THREE.Vector3(-228, umvY + py, 0),
      new THREE.Vector3(-462, umvY + py, 0),
      6,
      mats.galvSteel,
      8
    );
    actuator.add(tieRod);
  }
  tagCompletionPart(actuator, "xmas_tree", "upperMasterActuator");
  root.add(actuator);

  // 5) Tree body: necks, production tee, wing necks/flanges
  const neckToTee = new THREE.Mesh(
    new THREE.CylinderGeometry(neckR, neckR, 50, 28),
    mats.steelGrey
  );
  neckToTee.position.y = 715;
  bodyGroup.add(neckToTee);

  const tee = createRevolvedBody(
    [
      [boreR, 740],
      [160, 740],
      [160, 770],
      [teeR, 770],
      [teeR, 1130],
      [160, 1130],
      [160, 1160],
      [boreR, 1160],
    ],
    mats.steelGrey,
    { segments: 40 }
  );
  bodyGroup.add(tee);
  bodyGroup.add(createBoltCircle(10, 138, 755, 8, 46, mats.steelGrey));
  bodyGroup.add(createBoltCircle(10, 138, 1145, 8, 46, mats.steelGrey));

  for (const side of [-1, 1] as const) {
    bodyGroup.add(xCylinder(72, 95, side * 182.5, wingY, mats.steelGrey, 22));
    bodyGroup.add(xCylinder(112, 26, side * 243, wingY, mats.galvSteel, 24));
    addBoltsAlongX(bodyGroup, side * 243, wingY, 92, 8, 7, 40, mats.steelGrey);
  }
  const neckTop = new THREE.Mesh(
    new THREE.CylinderGeometry(neckR, neckR, 40, 28),
    mats.steelGrey
  );
  neckTop.position.y = 1180;
  bodyGroup.add(neckTop);
  tagCompletionPart(bodyGroup, "xmas_tree", "treeBody");
  root.add(bodyGroup);

  // 6) Swab valve + manual handwheel on +Z
  const swab = new THREE.Group();
  swab.add(
    createRevolvedBody(
      [
        [boreR, 1200],
        [150, 1200],
        [150, 1230],
        [boreR, 1230],
      ],
      mats.galvSteel,
      { segments: 40 }
    ),
    createRevolvedBody(
      [
        [boreR, 1230],
        [bodyR, 1230],
        [bodyR, 1460],
        [boreR, 1460],
      ],
      mats.steelGrey,
      { segments: 40 }
    ),
    createRevolvedBody(
      [
        [boreR, 1460],
        [150, 1460],
        [150, 1490],
        [boreR, 1490],
      ],
      mats.galvSteel,
      { segments: 40 }
    )
  );
  const swabBonnet = new THREE.Mesh(
    new THREE.CylinderGeometry(66, 66, 84, 20),
    mats.steelGrey
  );
  swabBonnet.rotation.x = Math.PI / 2;
  swabBonnet.position.set(0, 1345, 160);
  const swabCover = new THREE.Mesh(
    new THREE.CylinderGeometry(82, 82, 22, 20),
    mats.galvSteel
  );
  swabCover.rotation.x = Math.PI / 2;
  swabCover.position.set(0, 1345, 210);
  const swabStem = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14, 74, 12),
    mats.machined
  );
  swabStem.rotation.x = Math.PI / 2;
  swabStem.position.set(0, 1345, 260);
  const swabWheel = createHandwheel(118, 12, mats.safetyYellow, mats.galvSteel, 3);
  swabWheel.rotation.x = Math.PI / 2;
  swabWheel.position.set(0, 1345, 320);
  swab.add(swabBonnet, swabCover, swabStem, swabWheel);
  tagCompletionPart(swab, "xmas_tree", "swabValve");
  root.add(swab);

  // 7) Tree cap + lifting eye
  const treeCap = new THREE.Group();
  treeCap.add(
    createRevolvedBody(
      [
        [boreR, 1490],
        [160, 1490],
        [160, 1520],
        [boreR, 1520],
      ],
      mats.galvSteel,
      { segments: 40 }
    )
  );
  treeCap.add(createBoltCircle(12, 136, 1505, 8, 44, mats.steelGrey));
  treeCap.add(
    createRevolvedBody(
      [
        [boreR, 1520],
        [125, 1520],
        [125, 1620],
        [82, 1655],
        [boreR, 1655],
      ],
      mats.steelGrey,
      { segments: 40 }
    )
  );
  const topPlug = new THREE.Mesh(
    new THREE.CylinderGeometry(42, 42, 26, 6),
    mats.galvSteel
  );
  topPlug.position.y = 1668;
  const eye = new THREE.Mesh(
    new THREE.TorusGeometry(26, 7, 8, 20),
    mats.galvSteel
  );
  eye.position.y = 1705;
  treeCap.add(topPlug, eye);
  tagCompletionPart(treeCap, "xmas_tree", "treeCap");
  root.add(treeCap);

  // 8) Production wing valve (+X) -> Production Choke body -> downward flowline elbow
  const pwv = buildWingValve(mats, 1, 350, wingY);
  tagCompletionPart(pwv, "xmas_tree", "productionWingValve");
  root.add(pwv);

  const chokeInterface = new THREE.Group();
  // Connecting spool from PWV (+444) to Production Choke body
  chokeInterface.add(xCylinder(56, 86, 487, wingY, mats.steelGrey, 18));
  chokeInterface.add(xCylinder(96, 26, 542, wingY, mats.galvSteel, 20));
  addBoltsAlongX(chokeInterface, 542, wingY, 78, 8, 6, 40, mats.steelGrey);

  // Production Choke body (angled/vertical bonnet + needle stem + safetyYellow adjuster wheel)
  chokeInterface.add(xCylinder(68, 120, 615, wingY, mats.steelGrey, 20));
  const chokeBonnet = new THREE.Mesh(
    new THREE.CylinderGeometry(42, 52, 68, 16),
    mats.galvSteel
  );
  chokeBonnet.position.set(615, wingY + 86, 0);
  const chokeStem = new THREE.Mesh(
    new THREE.CylinderGeometry(11, 11, 48, 12),
    mats.machined
  );
  chokeStem.position.set(615, wingY + 140, 0);
  const chokeWheel = createHandwheel(82, 10, mats.safetyYellow, mats.galvSteel, 3);
  chokeWheel.position.set(615, wingY + 172, 0);
  chokeInterface.add(chokeBonnet, chokeStem, chokeWheel);

  // Downstream choke flange & bent downward flowline elbow pipe
  chokeInterface.add(xCylinder(92, 24, 686, wingY, mats.galvSteel, 20));
  const elbowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(698, wingY, 0),
    new THREE.Vector3(770, wingY, 0),
    new THREE.Vector3(818, wingY - 26, 0),
    new THREE.Vector3(832, wingY - 82, 0),
    new THREE.Vector3(832, wingY - 210, 0),
  ]);
  const flowlineElbow = new THREE.Mesh(
    new THREE.TubeGeometry(elbowCurve, 16, 46, 16, false),
    mats.steelGrey
  );
  const flowlineOutletFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(82, 82, 26, 20),
    mats.galvSteel
  );
  flowlineOutletFlange.position.set(832, wingY - 222, 0);
  const chokeBore = new THREE.Mesh(
    new THREE.CylinderGeometry(32, 32, 4, 16),
    mats.boreDark
  );
  chokeBore.position.set(832, wingY - 236, 0);
  chokeInterface.add(flowlineElbow, flowlineOutletFlange, chokeBore);
  tagCompletionPart(chokeInterface, "xmas_tree", "chokeInterface");
  root.add(chokeInterface);

  // 9) Kill / injection wing valve (-X) and straight blind flanged cap
  const kwv = buildWingValve(mats, -1, 350, wingY);
  tagCompletionPart(kwv, "xmas_tree", "killWingValve");
  root.add(kwv);

  const killConn = new THREE.Group();
  killConn.add(xCylinder(58, 130, -509, wingY, mats.steelGrey, 18));
  killConn.add(xCylinder(96, 30, -588, wingY, mats.galvSteel, 20));
  addBoltsAlongX(killConn, -588, wingY, 78, 8, 7, 44, mats.steelGrey);
  // Blind flange cap on Kill Wing
  killConn.add(xCylinder(96, 22, -616, wingY, mats.steelGrey, 20));
  tagCompletionPart(killConn, "xmas_tree", "killWingConnection");
  root.add(killConn);

  // 10) Pressure-tap ports on the tree body
  const pressureTaps = new THREE.Group();
  const addTap = (y: number, zSign: 1 | -1, withGauge: boolean) => {
    const boss = cylinderBetween(
      new THREE.Vector3(0, y, zSign * (teeR - 6)),
      new THREE.Vector3(0, y, zSign * (teeR + 56)),
      24,
      mats.steelGrey,
      14
    );
    const plug = cylinderBetween(
      new THREE.Vector3(0, y, zSign * (teeR + 56)),
      new THREE.Vector3(0, y, zSign * (teeR + 84)),
      18,
      mats.galvSteel,
      6
    );
    pressureTaps.add(boss, plug);
    if (withGauge) {
      const stem = cylinderBetween(
        new THREE.Vector3(0, y, zSign * (teeR + 84)),
        new THREE.Vector3(0, y, zSign * (teeR + 112)),
        10,
        mats.machined,
        10
      );
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(38, 7, 8, 24),
        mats.galvSteel
      );
      rim.position.set(0, y, zSign * (teeR + 122));
      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(34, 34, 8, 24),
        mats.wireMat
      );
      face.rotation.x = Math.PI / 2;
      face.position.set(0, y, zSign * (teeR + 121));
      pressureTaps.add(stem, rim, face);
    }
  };
  addTap(1040, 1, true);
  addTap(860, -1, false);
  tagCompletionPart(pressureTaps, "xmas_tree", "pressureTaps");
  root.add(pressureTaps);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
