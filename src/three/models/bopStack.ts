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

  // Flanged API Wellhead Spool
  const wellhead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.88, 0.56, 20),
    steelGrey
  );
  wellhead.position.set(0, 0.28, 0);
  bopGroup.add(wellhead);

  // Cylindrical central Ram Preventer Core + 3 Ram Cavity Housings
  const ramsCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 2.1, 20),
    safetyRed
  );
  ramsCore.position.set(0, 1.6, 0);
  bopGroup.add(ramsCore);

  // Bolted API Flanges (with 12 hex stud bolts per flange)
  for (const fy of [0.58, 1.24, 1.92, 2.58]) {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.11, 24),
      galvSteel
    );
    flange.position.set(0, fy, 0);
    bopGroup.add(flange);

    for (let b = 0; b < 12; b++) {
      const ba = (b / 12) * Math.PI * 2;
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6),
        steelGrey
      );
      bolt.position.set(Math.cos(ba) * 0.82, fy, Math.sin(ba) * 0.82);
      bopGroup.add(bolt);
    }
  }

  // 3 Ram Preventers: Rectangular Bonnets + Hydraulic Actuator Cylinders + Chrome Rods + Lock Handwheels
  for (const ry of [0.92, 1.6, 2.26]) {
    const bonnet = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.44, 0.96),
      safetyRed
    );
    bonnet.position.set(0, ry, 0);
    bopGroup.add(bonnet);

    for (const side of [-1, 1]) {
      const actBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.95, 16),
        safetyRed
      );
      actBody.rotation.z = Math.PI / 2;
      actBody.position.set(side * 1.28, ry, 0);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16),
        galvSteel
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * 1.76, ry, 0);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.36, 10),
        galvSteel
      );
      stem.rotation.z = Math.PI / 2;
      stem.position.set(side * 1.94, ry, 0);

      const lockWheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.028, 8, 16),
        safetyYellow
      );
      lockWheel.rotation.y = Math.PI / 2;
      lockWheel.position.set(side * 2.12, ry, 0);

      bopGroup.add(actBody, cap, stem, lockWheel);
    }

    const tieRodF = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 3.6, 8),
      galvSteel
    );
    tieRodF.rotation.z = Math.PI / 2;
    tieRodF.position.set(0, ry + 0.16, 0.34);
    const tieRodB = tieRodF.clone();
    tieRodB.position.set(0, ry + 0.16, -0.34);
    bopGroup.add(tieRodF, tieRodB);
  }

  // Kill & Choke Side Outlet Spool Flanges
  for (const side of [-1, 1]) {
    const outlet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.55, 12),
      steelGrey
    );
    outlet.rotation.z = Math.PI / 2;
    outlet.position.set(side * 0.92, 1.26, 0.42);
    const outFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.07, 14),
      galvSteel
    );
    outFlange.rotation.z = Math.PI / 2;
    outFlange.position.set(side * 1.18, 1.26, 0.42);
    bopGroup.add(outlet, outFlange);
  }

  const bopLeftRam = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.48),
    safetyYellow
  );
  bopLeftRam.position.set(-0.55, 1.6, 0);
  const bopRightRam = bopLeftRam.clone();
  bopRightRam.position.set(0.55, 1.6, 0);
  bopGroup.add(bopLeftRam, bopRightRam);

  // Tapered Spherical Annular Preventer Housing + Top Collar
  const annularBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.84, 0.92, 22),
    safetyRed
  );
  annularBody.position.set(0, 3.08, 0);
  const annularTopCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.62, 0.22, 20),
    galvSteel
  );
  annularTopCap.position.set(0, 3.64, 0);
  const bopAnnularRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.11, 10, 20),
    safetyYellow
  );
  bopAnnularRing.rotation.x = Math.PI / 2;
  bopAnnularRing.position.set(0, 3.12, 0);
  bopGroup.add(annularBody, annularTopCap, bopAnnularRing);

  tagEquipment(annularBody, "annular_preventer");
  tagEquipment(ramsCore, "pipe_rams");

  return { group: bopGroup, bopAnnularRing, bopLeftRam, bopRightRam };
}

export function createChokeManifoldMesh(mats: RigMaterials): THREE.Group {
  const { galvSteel, steelGrey, darkDeck, safetyYellow, safetyRed } = mats;
  const chokeGroup = new THREE.Group();

  // Welded Steel Skid Base with Side Rails
  const chokeSkid = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.2, 1.75),
    darkDeck
  );
  chokeSkid.position.set(0, 0.1, 0);
  chokeGroup.add(chokeSkid);

  // High-pressure Manifold Cross-Headers + Flanges
  for (const hz of [-0.42, 0.42]) {
    const header = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.2, 14),
      safetyRed
    );
    header.rotation.z = Math.PI / 2;
    header.position.set(0, 0.62, hz);
    chokeGroup.add(header);

    for (const fx of [-1.05, 0, 1.05]) {
      const fl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14),
        galvSteel
      );
      fl.rotation.z = Math.PI / 2;
      fl.position.set(fx, 0.62, hz);
      chokeGroup.add(fl);
    }
  }

  // Main Buffer Chamber
  const chokeBuffer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 1.5, 16),
    safetyRed
  );
  chokeBuffer.rotation.z = Math.PI / 2;
  chokeBuffer.position.set(0, 0.88, 0);
  chokeGroup.add(chokeBuffer);

  // 3 Gate Valves with Bonnets & Handwheels + Pressure Gauge
  for (const vx of [-0.72, 0, 0.72]) {
    const bonnet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.35, 10),
      steelGrey
    );
    bonnet.position.set(vx, 0.96, 0.42);
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.035, 8, 16),
      safetyYellow
    );
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(vx, 1.18, 0.42);
    chokeGroup.add(bonnet, wheel);
  }

  const gauge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16),
    galvSteel
  );
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(0, 1.32, 0);
  chokeGroup.add(gauge);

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
