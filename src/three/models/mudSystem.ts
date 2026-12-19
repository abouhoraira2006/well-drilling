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
  const { galvSteel, steelGrey, darkDeck, safetyYellow, safetyOrange } = mats;
  const pitsGroup = new THREE.Group();

  const tankSkid = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 2.95), darkDeck);
  tankSkid.position.set(0, 0.11, 0);

  const tankWalls = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 1.9, 2.7),
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      transparent: true,
      opacity: 0.45,
      metalness: 0.55,
      roughness: 0.35,
    })
  );
  tankWalls.position.set(0, 1.17, 0);

  const mudPitFluid = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.35, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45 })
  );
  mudPitFluid.position.set(0, 0.9, 0);
  pitsGroup.add(tankSkid, tankWalls, mudPitFluid);

  // Ribbed Vertical Tank Stiffeners
  for (const rx of [-2.0, -1.0, 0, 1.0, 2.0]) {
    for (const rz of [-1.36, 1.36]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), steelGrey);
      rib.position.set(rx, 1.17, rz);
      pitsGroup.add(rib);
    }
  }

  // Top Catwalk Grating & Safety Handrails
  const catwalk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, 0.65), galvSteel);
  catwalk.position.set(0, 2.15, 0);
  pitsGroup.add(catwalk);

  for (const rz of [-1.32, 1.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.05, 0.05), safetyYellow);
    rail.position.set(0, 2.62, rz);
    pitsGroup.add(rail);
  }

  // 4 Top-Mounted Mud Agitator Motors + Gearboxes + Shafts
  const agitatorShafts: THREE.Mesh[] = [];
  for (const ax of [-1.5, -0.5, 0.5, 1.5]) {
    const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.38), steelGrey);
    gearbox.position.set(ax, 2.26, 0);
    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.46, 14),
      safetyOrange
    );
    motor.position.set(ax, 2.58, 0);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.6, 10),
      galvSteel
    );
    shaft.position.set(ax, 1.35, 0);
    pitsGroup.add(gearbox, motor, shaft);
    agitatorShafts.push(shaft);
  }
  tagEquipment(pitsGroup, "active_mud_pits");
  return { group: pitsGroup, mudPitFluid, agitatorShafts };
}

export function createTriplexPumpUnit(mats: RigMaterials): {
  group: THREE.Group;
  pumpPistons: THREE.Mesh[];
} {
  const { galvSteel, steelGrey, darkDeck, safetyYellow, safetyOrange, safetyRed, industrialBlue } = mats;
  const pumpGroup = new THREE.Group();
  const pumpPistons: THREE.Mesh[] = [];

  // Heavy I-beam Skid
  const skid = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 2.2), darkDeck);
  skid.position.set(0, 0.11, 0);

  // Power-End Crankcase Housing + Drive Motor + Belt Guard
  const power = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.3, 1.75), industrialBlue);
  power.position.set(0.68, 0.88, 0);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 16), steelGrey);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(1.15, 1.75, -0.35);
  const beltGuard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.1, 0.55), safetyYellow);
  beltGuard.position.set(1.52, 1.35, -0.35);

  // Pulsation Dampener Sphere + Neck Flange
  const dampNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.35, 12), galvSteel);
  dampNeck.position.set(-1.05, 1.42, 0);
  const damp = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), safetyOrange);
  damp.position.set(-1.05, 1.85, 0);

  // Suction & Discharge Manifolds
  const dischPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.8, 12), safetyRed);
  dischPipe.rotation.x = Math.PI / 2;
  dischPipe.position.set(-1.05, 1.24, 0);

  pumpGroup.add(skid, power, motor, beltGuard, dampNeck, damp, dischPipe);

  // 3 Independent Fluid-End Cylinders + Valve Pots + Chrome Pistons
  for (let i = -1; i <= 1; i++) {
    const fBlock = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.42), safetyRed);
    fBlock.position.set(-1.05, 0.65, i * 0.54);
    const potCap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12), galvSteel);
    potCap.position.set(-1.05, 1.08, i * 0.54);

    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.85, 12),
      safetyYellow
    );
    p.rotation.z = Math.PI / 2;
    p.position.set(-0.48, 0.72, i * 0.54);
    pumpGroup.add(fBlock, potCap, p);
    pumpPistons.push(p);
  }
  tagEquipment(pumpGroup, "mud_pumps");
  return { group: pumpGroup, pumpPistons };
}

export function createShaleShakerUnit(mats: RigMaterials): {
  group: THREE.Group;
  shakerDeck: THREE.Group;
} {
  const { galvSteel, steelGrey, darkDeck, safetyYellow, safetyOrange } = mats;
  const shakerGroup = new THREE.Group();

  const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.72, 1.9), darkDeck);
  sBase.position.set(0, 0.36, 0);

  // Possum-Belly Mud Feed Tank at Rear
  const possumBelly = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 1.7), steelGrey);
  possumBelly.position.set(-1.12, 0.95, 0);
  shakerGroup.add(sBase, possumBelly);

  // 4 Coil Suspension Springs
  for (const sx of [-1.0, 1.05]) {
    for (const spz of [-0.72, 0.72]) {
      const spring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.42, 12),
        safetyYellow
      );
      spring.position.set(sx, 0.92, spz);
      shakerGroup.add(spring);
    }
  }

  const shakerDeck = new THREE.Group();
  const basket = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 1.62), galvSteel);
  basket.rotation.z = -0.14;
  const meshScreen = new THREE.Mesh(
    new THREE.BoxGeometry(2.28, 0.04, 1.48),
    safetyYellow
  );
  meshScreen.rotation.z = -0.14;
  meshScreen.position.y = 0.18;

  // Dual Eccentric Vibrator Motors on Overhead Bridge
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 1.66), steelGrey);
  bridge.position.set(0, 0.36, 0);
  const vibMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.92, 14),
    safetyOrange
  );
  vibMotor.rotation.x = Math.PI / 2;
  vibMotor.position.set(0, 0.52, 0);

  shakerDeck.add(basket, meshScreen, bridge, vibMotor);
  shakerDeck.position.set(0.1, 1.24, 0);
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
