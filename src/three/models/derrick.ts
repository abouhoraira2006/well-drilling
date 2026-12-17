import * as THREE from "three";
import { FLOOR_Y, MAST_HEIGHT, tagEquipment, type RigMaterials } from "./shared";

export interface DerrickAssembly {
  group: THREE.Group;
  pipeStandInTransit: THREE.Group;
}

export function createDerrickAssembly(mats: RigMaterials): DerrickAssembly {
  const group = new THREE.Group();
  const { galvSteel, steelGrey, darkDeck, safetyYellow } = mats;

  const mastGroup = new THREE.Group();
  const baseHalf = 2.3;
  const topHalf = 0.85;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (const [cx, cz] of corners) {
    const p1 = new THREE.Vector3(cx * baseHalf, FLOOR_Y + 0.15, cz * baseHalf);
    const p2 = new THREE.Vector3(cx * topHalf, FLOOR_Y + MAST_HEIGHT, cz * topHalf);
    const len = p1.distanceTo(p2);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, len, 8),
      galvSteel
    );
    leg.position.copy(p1).lerp(p2, 0.5);
    leg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      p2.clone().sub(p1).normalize()
    );
    leg.castShadow = true;
    mastGroup.add(leg);
  }

  const levels = 7;
  for (let i = 1; i <= levels; i++) {
    const t = i / levels;
    const tPrev = (i - 1) / levels;
    const y = FLOOR_Y + 0.15 + t * (MAST_HEIGHT - 0.15);
    const yPrev = FLOOR_Y + 0.15 + tPrev * (MAST_HEIGHT - 0.15);
    const hw = baseHalf + t * (topHalf - baseHalf);
    const hwPrev = baseHalf + tPrev * (topHalf - baseHalf);

    const barX = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2, 0.09, 0.09),
      galvSteel
    );
    barX.position.set(0, y, -hw);
    const barX2 = barX.clone();
    barX2.position.set(0, y, hw);
    const barZ = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, hw * 2),
      galvSteel
    );
    barZ.position.set(-hw, y, 0);
    const barZ2 = barZ.clone();
    barZ2.position.set(hw, y, 0);
    mastGroup.add(barX, barX2, barZ, barZ2);

    const diagLen = Math.hypot(hw + hwPrev, y - yPrev);
    const diag = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, diagLen, 6),
      galvSteel
    );
    diag.position.set(0, (y + yPrev) / 2, -(hw + hwPrev) / 2);
    diag.rotation.z = Math.atan2(hw + hwPrev, y - yPrev);
    mastGroup.add(diag);
  }

  const monkeyBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.14, 1.3),
    safetyYellow
  );
  monkeyBoard.position.set(-0.65, FLOOR_Y + 9.4, -0.5);
  mastGroup.add(monkeyBoard);

  for (let ly = FLOOR_Y + 0.5; ly < FLOOR_Y + MAST_HEIGHT - 1; ly += 0.55) {
    const rung = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.04, 0.04),
      safetyYellow
    );
    rung.position.set(2.1 - ((ly - FLOOR_Y) / MAST_HEIGHT) * 1.1, ly, -1.8);
    mastGroup.add(rung);
  }

  for (const gx of [-0.68, 0.68]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, MAST_HEIGHT - 0.8, 0.12),
      steelGrey
    );
    rail.position.set(gx, FLOOR_Y + MAST_HEIGHT / 2, -0.35);
    mastGroup.add(rail);
  }
  tagEquipment(mastGroup, "derrick_mast");
  group.add(mastGroup);

  const crown = new THREE.Group();
  const crownFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.55, 2.2),
    safetyYellow
  );
  crownFrame.position.set(0, FLOOR_Y + MAST_HEIGHT + 0.2, 0);
  crown.add(crownFrame);
  for (const sx of [-0.36, 0, 0.36]) {
    const sheave = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.12, 16),
      steelGrey
    );
    sheave.rotation.z = Math.PI / 2;
    sheave.position.set(sx, FLOOR_Y + MAST_HEIGHT + 0.55, 0);
    crown.add(sheave);
  }
  tagEquipment(crown, "crown_block");
  group.add(crown);

  const setbackRack = new THREE.Group();
  const rackBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.12, 1.5),
    darkDeck
  );
  rackBase.position.set(-1.65, FLOOR_Y + 0.2, -0.65);
  setbackRack.add(rackBase);
  for (let rx = 0; rx < 3; rx++) {
    for (let rz = 0; rz < 2; rz++) {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 8.8, 8),
        galvSteel
      );
      stand.position.set(-2.0 + rx * 0.32, FLOOR_Y + 4.6, -0.85 + rz * 0.35);
      setbackRack.add(stand);
    }
  }
  group.add(setbackRack);

  const pipeStandInTransit = new THREE.Group();
  const transitPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 7.8, 10),
    safetyYellow
  );
  const transitJoint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.36, 10),
    steelGrey
  );
  transitJoint.position.set(0, -3.8, 0);
  pipeStandInTransit.add(transitPipe, transitJoint);
  pipeStandInTransit.position.set(-1.65, FLOOR_Y + 4.5, -0.65);
  pipeStandInTransit.visible = false;
  group.add(pipeStandInTransit);

  return { group, pipeStandInTransit };
}
