import * as THREE from "three";
import { tagEquipment, type RigMaterials } from "./shared";

export interface BopAssembly {
  group: THREE.Group;
  bopAnnularRing: THREE.Mesh;
  bopLeftRam: THREE.Mesh;
  bopRightRam: THREE.Mesh;
}

export function createBopStackOnly(mats: RigMaterials): BopAssembly {
  const { galvSteel, steelGrey, safetyYellow, safetyRed } = mats;
  const bopGroup = new THREE.Group();

  const wellhead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.85, 0.55, 16),
    steelGrey
  );
  wellhead.position.set(0, 0.275, 0);
  bopGroup.add(wellhead);

  const ramsBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 2.05, 1.2),
    safetyRed
  );
  ramsBody.position.set(0, 1.6, 0);
  bopGroup.add(ramsBody);

  for (const fy of [0.6, 1.25, 1.9, 2.55]) {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.1, 16),
      galvSteel
    );
    flange.position.set(0, fy, 0);
    bopGroup.add(flange);
  }

  for (const ry of [0.95, 1.6, 2.25]) {
    const actL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 1.05, 12),
      safetyRed
    );
    actL.rotation.z = Math.PI / 2;
    actL.position.set(-1.25, ry, 0);
    const actR = actL.clone();
    actR.position.set(1.25, ry, 0);
    const tieRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 3.6, 6),
      galvSteel
    );
    tieRod.rotation.z = Math.PI / 2;
    tieRod.position.set(0, ry + 0.16, 0.35);
    bopGroup.add(actL, actR, tieRod);
  }

  const bopLeftRam = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.48),
    safetyYellow
  );
  bopLeftRam.position.set(-0.55, 1.6, 0);
  const bopRightRam = bopLeftRam.clone();
  bopRightRam.position.set(0.55, 1.6, 0);
  bopGroup.add(bopLeftRam, bopRightRam);

  const annularBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.78, 0.88, 16),
    safetyRed
  );
  annularBody.position.set(0, 3.1, 0);
  const bopAnnularRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.11, 8, 16),
    safetyYellow
  );
  bopAnnularRing.rotation.x = Math.PI / 2;
  bopAnnularRing.position.set(0, 3.1, 0);
  bopGroup.add(annularBody, bopAnnularRing);

  tagEquipment(annularBody, "annular_preventer");
  tagEquipment(ramsBody, "pipe_rams");

  return { group: bopGroup, bopAnnularRing, bopLeftRam, bopRightRam };
}

export function createChokeManifoldMesh(mats: RigMaterials): THREE.Group {
  const { darkDeck, safetyYellow, safetyRed } = mats;
  const chokeGroup = new THREE.Group();
  const chokeSkid = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.24, 1.6),
    darkDeck
  );
  chokeSkid.position.set(0, 0.12, 0);
  const chokeBuffer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1.6, 12),
    safetyRed
  );
  chokeBuffer.rotation.z = Math.PI / 2;
  chokeBuffer.position.set(0, 0.72, 0);
  chokeGroup.add(chokeSkid, chokeBuffer);

  for (const vx of [-0.7, 0, 0.7]) {
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.04, 8, 12),
      safetyYellow
    );
    wheel.position.set(vx, 1.15, 0);
    chokeGroup.add(wheel);
  }
  tagEquipment(chokeGroup, "choke_manifold");
  return chokeGroup;
}

export function createBopAssembly(mats: RigMaterials): BopAssembly {
  const { safetyRed } = mats;
  const root = new THREE.Group();
  const bop = createBopStackOnly(mats);
  root.add(bop.group);

  const chokeManifold = createChokeManifoldMesh(mats);
  chokeManifold.position.set(-6.2, 0, 3.4);
  const chokeFeed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 6.2, 8),
    safetyRed
  );
  chokeFeed.rotation.z = Math.PI / 2;
  chokeFeed.position.set(-3.1, 1.15, 1.7);
  chokeFeed.rotation.y = -0.5;
  tagEquipment(chokeFeed, "choke_manifold");
  root.add(chokeManifold, chokeFeed);

  return {
    group: root,
    bopAnnularRing: bop.bopAnnularRing,
    bopLeftRam: bop.bopLeftRam,
    bopRightRam: bop.bopRightRam,
  };
}
