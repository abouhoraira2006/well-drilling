import * as THREE from "three";
import {
  CUTAWAY_WINDOW_LENGTH,
  CUTAWAY_WINDOW_START,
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
 * Model Definition Card — wellhead_spool
 * Configuration: vertical tubing-head spool, one tubing hanger, two opposed valved annulus outlets, partial cutaway.
 * Geometry: body, top/bottom flanges, hanger bowl/landing shoulder, hanger, two seals, two lockdown screws, outlets, reference stubs.
 * Dimensions (representative): 1280 x 1060 mm envelope; body OD 360; bore 62; flange OD 460 x 80; casing ref 220 ID.
 * Interfaces: flanged top/bottom and annulus outlets (representative, bolt count illustrative); opposed radial lockdown screws.
 * State: static landed hanger on shoulder with seals separating tubing bore from annulus; excluded: multi-hanger, control-line ports, pressure/API claims.
 * Confidence: representative educational model (no manufacturer drawing used).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

function boltsAlongX(
  parent: THREE.Group,
  x: number,
  y: number,
  ringRadius: number,
  count: number,
  boltRadius: number,
  material: THREE.Material
): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(boltRadius, boltRadius, 34, 6),
      material
    );
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(x, y + Math.sin(a) * ringRadius, Math.cos(a) * ringRadius);
    parent.add(bolt);
  }
}

function buildAnnulusOutlet(
  mats: CompletionMaterials,
  side: 1 | -1,
  y: number
): THREE.Group {
  const group = new THREE.Group();
  const cyl = (radius: number, length: number, x: number, mat: THREE.Material, seg = 20) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, seg), mat);
    m.rotation.z = Math.PI / 2;
    m.position.set(side * x, y, 0);
    return m;
  };

  // Outlet neck from spool wall
  group.add(cyl(46, 130, 241, mats.steelGrey));
  // Valve body with inlet/outlet end flanges
  group.add(cyl(68, 124, 390, mats.steelGrey, 22));
  group.add(cyl(82, 26, 316, mats.galvSteel));
  group.add(cyl(82, 26, 464, mats.galvSteel));
  boltsAlongX(group, side * 322, y, 66, 8, 8, mats.steelGrey);
  boltsAlongX(group, side * 458, y, 66, 8, 8, mats.steelGrey);
  // End connector flange + dark bore face
  group.add(cyl(78, 30, 500, mats.galvSteel));
  boltsAlongX(group, side * 512, y, 60, 8, 7, mats.steelGrey);
  const boreFace = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 4, 18),
    mats.boreDark
  );
  boreFace.rotation.z = Math.PI / 2;
  boreFace.position.set(side * 517, y, 0);
  group.add(boreFace);

  // Top-entry gate valve bonnet, stem, and handwheel
  const bonnet = new THREE.Mesh(
    new THREE.CylinderGeometry(38, 46, 86, 18),
    mats.steelGrey
  );
  bonnet.position.set(side * 390, y + 104, 0);
  const bonnetCap = new THREE.Mesh(
    new THREE.CylinderGeometry(30, 30, 18, 16),
    mats.galvSteel
  );
  bonnetCap.position.set(side * 390, y + 156, 0);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(10, 10, 128, 12),
    mats.machined
  );
  stem.position.set(side * 390, y + 186, 0);
  const wheel = createHandwheel(76, 9, mats.safetyYellow, mats.galvSteel, 3);
  wheel.position.set(side * 390, y + 252, 0);
  group.add(bonnet, bonnetCap, stem, wheel);

  return group;
}

export function createWellheadSpool(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.wellhead_spool.referenceDimensions;
  const root = new THREE.Group();

  const bodyR = dims.bodyOd / 2;
  const bowlR = 150;
  const casingIdR = (dims.referenceCasingId ?? 220) / 2;
  const casingOuterR = casingIdR + 12.25;
  const boreR = (dims.throughBoreId ?? 62) / 2;
  const tubingOuterR = (dims.referenceTubingOd ?? 73) / 2;
  const flangeR = dims.connectionOd / 2;
  const flangeT = dims.connectionLength;

  const casingStubH = 180;
  const bottomFlangeBottom = casingStubH;
  const bottomFlangeTop = bottomFlangeBottom + flangeT;
  const topFlangeTop = dims.overallLength;
  const topFlangeBottom = topFlangeTop - flangeT;

  const shoulderY = 680;
  const bowlStraightY = shoulderY + 60;
  const outletY = 860;

  // Spool body with partial cutaway
  const spoolBody = createRevolvedBody(
    [
      [casingIdR, bottomFlangeTop],
      [bodyR, bottomFlangeTop],
      [bodyR, topFlangeBottom],
      [bowlR, topFlangeBottom],
      [bowlR, bowlStraightY],
      [casingIdR, shoulderY],
    ],
    mats.steelGrey,
    {
      phiStart: CUTAWAY_WINDOW_START,
      phiLength: CUTAWAY_WINDOW_LENGTH,
      segments: 48,
      capMaterial: mats.galvSteel,
    }
  );
  tagCompletionPart(spoolBody, "wellhead_spool", "spoolBody");
  root.add(spoolBody);

  // Hanger bowl / landing shoulder insert (conical seat lining the bowl cone)
  const hangerBowl = createRevolvedBody(
    [
      [casingIdR, shoulderY],
      [bowlR, shoulderY + 60],
      [bowlR - 3, shoulderY + 60],
      [casingIdR - 3, shoulderY],
    ],
    mats.machined,
    {
      phiStart: CUTAWAY_WINDOW_START,
      phiLength: CUTAWAY_WINDOW_LENGTH,
      segments: 48,
      capMaterial: mats.machined,
    }
  );
  tagCompletionPart(hangerBowl, "wellhead_spool", "hangerBowl");
  root.add(hangerBowl);

  // Lower connection flange + bolts
  const lowerConnection = new THREE.Group();
  lowerConnection.add(
    createRevolvedBody(
      [
        [casingIdR, bottomFlangeBottom],
        [flangeR, bottomFlangeBottom],
        [flangeR, bottomFlangeTop],
        [casingIdR, bottomFlangeTop],
      ],
      mats.galvSteel,
      { segments: 48 }
    )
  );
  lowerConnection.add(
    (() => {
      const bolts = new THREE.Group();
      const instGeo = new THREE.CylinderGeometry(9, 9, flangeT + 28, 6);
      const inst = new THREE.InstancedMesh(instGeo, mats.steelGrey, 12);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        m.makeTranslation(
          Math.sin(a) * (flangeR - 34),
          (bottomFlangeBottom + bottomFlangeTop) / 2,
          Math.cos(a) * (flangeR - 34)
        );
        inst.setMatrixAt(i, m);
      }
      bolts.add(inst);
      return bolts;
    })()
  );
  tagCompletionPart(lowerConnection, "wellhead_spool", "lowerConnection");
  root.add(lowerConnection);

  // Upper connection flange + bolts
  const upperConnection = new THREE.Group();
  upperConnection.add(
    createRevolvedBody(
      [
        [bowlR, topFlangeBottom],
        [flangeR, topFlangeBottom],
        [flangeR, topFlangeTop],
        [bowlR, topFlangeTop],
      ],
      mats.galvSteel,
      { segments: 48 }
    )
  );
  {
    const instGeo = new THREE.CylinderGeometry(9, 9, flangeT + 28, 6);
    const inst = new THREE.InstancedMesh(instGeo, mats.steelGrey, 12);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      m.makeTranslation(
        Math.sin(a) * (flangeR - 32),
        (topFlangeBottom + topFlangeTop) / 2,
        Math.cos(a) * (flangeR - 32)
      );
      inst.setMatrixAt(i, m);
    }
    upperConnection.add(inst);
  }
  tagCompletionPart(upperConnection, "wellhead_spool", "upperConnection");
  root.add(upperConnection);

  // Tubing hanger with partial cutaway matching the bowl window
  const hangerProfile: Array<[number, number]> = [
    [boreR, 432],
    [95, 432],
    [95, 660],
    [143, 738],
    [143, 782],
    [85, 782],
    [85, 900],
    [boreR, 900],
  ];
  const tubingHanger = createRevolvedBody(hangerProfile, mats.galvSteel, {
    phiStart: CUTAWAY_WINDOW_START,
    phiLength: CUTAWAY_WINDOW_LENGTH,
    segments: 48,
    capMaterial: mats.machined,
  });
  tagCompletionPart(tubingHanger, "wellhead_spool", "tubingHanger");
  root.add(tubingHanger);

  // Hanger seals (two elastomer rings seated in the gap between hanger and spool bore)
  const hangerSeals = new THREE.Group();
  for (const sealY of [500, 592]) {
    hangerSeals.add(
      createRevolvedBody(
        [
          [95.5, sealY],
          [casingIdR - 0.5, sealY],
          [casingIdR - 0.5, sealY + 20],
          [95.5, sealY + 20],
        ],
        mats.elastomer,
        {
          phiStart: CUTAWAY_WINDOW_START,
          phiLength: CUTAWAY_WINDOW_LENGTH,
          segments: 48,
          capMaterial: mats.elastomer,
        }
      )
    );
  }
  tagCompletionPart(hangerSeals, "wellhead_spool", "hangerSeals");
  root.add(hangerSeals);

  // Lockdown screws: 2 opposed representative radial screws at 90 deg to outlets
  const lockdownScrews = new THREE.Group();
  for (const deg of [0, 180]) {
    const a = THREE.MathUtils.degToRad(deg);
    const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const base = dir.clone().multiplyScalar(bodyR - 6);
    const bossEnd = dir.clone().multiplyScalar(238);
    const stemEnd = dir.clone().multiplyScalar(252);
    const headEnd = dir.clone().multiplyScalar(270);
    const boss = cylinderBetween(
      new THREE.Vector3(base.x, 760, base.z),
      new THREE.Vector3(bossEnd.x, 760, bossEnd.z),
      26,
      mats.steelGrey,
      16
    );
    const stem = cylinderBetween(
      new THREE.Vector3(bossEnd.x * 0.66, 760, bossEnd.z * 0.66),
      new THREE.Vector3(stemEnd.x, 760, stemEnd.z),
      11,
      mats.machined,
      10
    );
    const head = cylinderBetween(
      new THREE.Vector3(stemEnd.x, 760, stemEnd.z),
      new THREE.Vector3(headEnd.x, 760, headEnd.z),
      21,
      mats.safetyYellow,
      6
    );
    lockdownScrews.add(boss, stem, head);
  }
  tagCompletionPart(lockdownScrews, "wellhead_spool", "lockdownScrews");
  root.add(lockdownScrews);

  // Opposed annulus outlets with individual valves
  const leftOutlet = buildAnnulusOutlet(mats, -1, outletY);
  tagCompletionPart(leftOutlet, "wellhead_spool", "annulusOutletLeft");
  const rightOutlet = buildAnnulusOutlet(mats, 1, outletY);
  tagCompletionPart(rightOutlet, "wellhead_spool", "annulusOutletRight");
  root.add(leftOutlet, rightOutlet);

  // Reference casing stub below the spool
  const casingStub = createRevolvedBody(
    [
      [casingIdR, 0],
      [casingOuterR, 0],
      [casingOuterR, casingStubH],
      [casingIdR, casingStubH],
    ],
    mats.steelGrey,
    { segments: 40 }
  );
  tagCompletionPart(casingStub, "wellhead_spool", "casingStub");
  root.add(casingStub);

  // Reference tubing stub inside the bore
  const tubingStub = createRevolvedBody(
    [
      [boreR, 0],
      [tubingOuterR, 0],
      [tubingOuterR, 430],
      [boreR, 430],
    ],
    mats.galvSteel,
    { segments: 32 }
  );
  tagCompletionPart(tubingStub, "wellhead_spool", "tubingStub");
  root.add(tubingStub);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
