import * as THREE from "three";
import { tagEquipment, type RigMaterials } from "./shared";

export interface MudSystemAssembly {
  group: THREE.Group;
  shakerDecks: THREE.Group[];
  pumpPistons: THREE.Mesh[];
  agitatorShafts: THREE.Mesh[];
  mudPitFluid: THREE.Mesh;
  flowPulses: THREE.Mesh[];
}

export function createMudPitsUnit(mats: RigMaterials): {
  group: THREE.Group;
  mudPitFluid: THREE.Mesh;
  agitatorShafts: THREE.Mesh[];
} {
  const { galvSteel, darkDeck, safetyOrange } = mats;
  const pitsGroup = new THREE.Group();
  const tankSkid = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 2.9), darkDeck);
  tankSkid.position.set(0, 0.11, 0);
  const tankWalls = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 1.9, 2.7),
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      transparent: true,
      opacity: 0.42,
      metalness: 0.5,
    })
  );
  tankWalls.position.set(0, 1.17, 0);
  const mudPitFluid = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.35, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45 })
  );
  mudPitFluid.position.set(0, 0.9, 0);
  pitsGroup.add(tankSkid, tankWalls, mudPitFluid);

  const agitatorShafts: THREE.Mesh[] = [];
  for (const ax of [-1.5, -0.5, 0.5, 1.5]) {
    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10),
      safetyOrange
    );
    motor.position.set(ax, 2.38, 0);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8),
      galvSteel
    );
    shaft.position.set(ax, 1.35, 0);
    pitsGroup.add(motor, shaft);
    agitatorShafts.push(shaft);
  }
  tagEquipment(pitsGroup, "active_mud_pits");
  return { group: pitsGroup, mudPitFluid, agitatorShafts };
}

export function createTriplexPumpUnit(mats: RigMaterials): {
  group: THREE.Group;
  pumpPistons: THREE.Mesh[];
} {
  const { darkDeck, safetyYellow, safetyOrange, safetyRed, industrialBlue } = mats;
  const pumpGroup = new THREE.Group();
  const pumpPistons: THREE.Mesh[] = [];

  const skid = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.1), darkDeck);
  skid.position.set(0, 0.12, 0);
  const power = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.35, 1.75), industrialBlue);
  power.position.set(0.6, 0.92, 0);
  const fluid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 1.65), safetyRed);
  fluid.position.set(-1.0, 0.78, 0);
  const damp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), safetyOrange);
  damp.position.set(-1.0, 1.7, 0);
  pumpGroup.add(skid, power, fluid, damp);

  for (let i = -1; i <= 1; i++) {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.85, 10),
      safetyYellow
    );
    p.rotation.z = Math.PI / 2;
    p.position.set(-0.5, 0.82, i * 0.48);
    pumpGroup.add(p);
    pumpPistons.push(p);
  }
  tagEquipment(pumpGroup, "mud_pumps");
  return { group: pumpGroup, pumpPistons };
}

export function createShaleShakerUnit(mats: RigMaterials): {
  group: THREE.Group;
  shakerDeck: THREE.Group;
} {
  const { galvSteel, darkDeck, safetyYellow, safetyOrange } = mats;
  const shakerGroup = new THREE.Group();
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.75, 1.85), darkDeck);
  sBase.position.set(0, 0.375, 0);
  shakerGroup.add(sBase);

  for (const sx of [-1.1, 1.1]) {
    for (const spz of [-0.7, 0.7]) {
      const spring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.38, 10),
        safetyYellow
      );
      spring.position.set(sx, 0.92, spz);
      shakerGroup.add(spring);
    }
  }

  const shakerDeck = new THREE.Group();
  const basket = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.34, 1.55), galvSteel);
  basket.rotation.z = -0.14;
  const meshScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.04, 1.45),
    safetyYellow
  );
  meshScreen.rotation.z = -0.14;
  meshScreen.position.y = 0.18;
  const vibMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.85, 10),
    safetyOrange
  );
  vibMotor.rotation.x = Math.PI / 2;
  vibMotor.position.set(0, 0.42, 0);
  shakerDeck.add(basket, meshScreen, vibMotor);
  shakerDeck.position.set(0, 1.22, 0);
  shakerGroup.add(shakerDeck);
  tagEquipment(shakerGroup, "shale_shaker");
  return { group: shakerGroup, shakerDeck };
}

export function createMudSystemAssembly(mats: RigMaterials): MudSystemAssembly {
  const { safetyYellow, industrialBlue } = mats;
  const root = new THREE.Group();

  // Active Mud Pits at x = 11.8
  const pits = createMudPitsUnit(mats);
  pits.group.position.set(11.8, 0, 0);
  root.add(pits.group);

  // 2x Triplex Mud Pumps at x = 7.0, z = ±1.4
  const pumpPistons: THREE.Mesh[] = [];
  for (const pz of [-1.4, 1.4]) {
    const pump = createTriplexPumpUnit(mats);
    pump.group.position.set(7.0, 0, pz);
    root.add(pump.group);
    pumpPistons.push(...pump.pumpPistons);
  }

  // 2x Shale Shakers at x = -6.8, z = ±1.25
  const shakerDecks: THREE.Group[] = [];
  for (const sz of [-1.25, 1.25]) {
    const shaker = createShaleShakerUnit(mats);
    shaker.group.position.set(-6.8, 0, sz);
    root.add(shaker.group);
    shakerDecks.push(shaker.shakerDeck);
  }

  // Connecting Steel Manifolds
  const suctionPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 3.2, 10),
    industrialBlue
  );
  suctionPipe.rotation.z = Math.PI / 2;
  suctionPipe.position.set(9.2, 0.65, 0);

  const dischPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 3.0, 10),
    industrialBlue
  );
  dischPipe.rotation.z = Math.PI / 2;
  dischPipe.position.set(4.8, 0.8, -0.8);

  const returnPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 6.2, 10),
    safetyYellow
  );
  returnPipe.rotation.z = Math.PI / 2;
  returnPipe.position.set(-3.4, 2.0, 0);
  root.add(suctionPipe, dischPipe, returnPipe);

  const flowPulses: THREE.Mesh[] = [];
  const pulseGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 6; i++) {
    const fp = new THREE.Mesh(pulseGeo, pulseMat);
    root.add(fp);
    flowPulses.push(fp);
  }

  return {
    group: root,
    shakerDecks,
    pumpPistons,
    agitatorShafts: pits.agitatorShafts,
    mudPitFluid: pits.mudPitFluid,
    flowPulses,
  };
}
