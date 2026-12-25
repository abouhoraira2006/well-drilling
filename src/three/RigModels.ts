import * as THREE from "three";
import { createRigMaterials, FLOOR_Y, MAST_HEIGHT } from "./models/shared";
import { createDerrickAssembly } from "./models/derrick";
import { createRigFloorAssembly } from "./models/rigFloor";
import { createBopAssembly } from "./models/bopStack";
import { createMudSystemAssembly } from "./models/mudSystem";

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
  setProceduralSurfaceVisible(visibleMap: {
    bop?: boolean;
    choke?: boolean;
    mudPump?: boolean;
    shaker?: boolean;
    mudPits?: boolean;
  }): void;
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

export function createRigModels(): RigModelRefs {
  const root = new THREE.Group();
  const mats = createRigMaterials();

  // 1. Ground Horizon Grid (strict y = 0)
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

  // 2. Compose Modular Assemblies
  const derrick = createDerrickAssembly(mats);
  const rigFloor = createRigFloorAssembly(mats);
  const bop = createBopAssembly(mats);
  const mudSys = createMudSystemAssembly(mats);

  root.add(derrick.group, rigFloor.group, bop.group, mudSys.group);

  // 3. Blowout Plume
  const blowoutPlume = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 10.0, 14),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.72,
    })
  );
  blowoutPlume.rotation.x = Math.PI;
  blowoutPlume.position.set(0, FLOOR_Y + 5.0, 0);
  blowoutPlume.visible = false;
  root.add(blowoutPlume);

  let phase = 0;

  return {
    root,
    travelingAssembly: rigFloor.travelingAssembly,
    rotaryBushing: rigFloor.rotaryBushing,
    slipsGroup: rigFloor.slipsGroup,
    ironRoughneck: rigFloor.ironRoughneck,
    pipeStandInTransit: derrick.pipeStandInTransit,
    bopAnnularRing: bop.bopAnnularRing,
    bopLeftRam: bop.bopLeftRam,
    bopRightRam: bop.bopRightRam,
    shakerDecks: mudSys.shakerDecks,
    pumpPistons: mudSys.pumpPistons,
    agitatorShafts: mudSys.agitatorShafts,
    mudPitFluid: mudSys.mudPitFluid,
    flowPulses: mudSys.flowPulses,
    blowoutPlume,
    setProceduralSurfaceVisible(visibleMap) {
      if (visibleMap.bop !== undefined) bop.group.visible = visibleMap.bop;
      if (visibleMap.mudPump !== undefined) {
        mudSys.group.visible =
          visibleMap.mudPump !== false &&
          visibleMap.shaker !== false &&
          visibleMap.mudPits !== false;
      }
    },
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
      if (dt > 0) {
        phase += dt;
        if (rpm > 0) {
          rigFloor.rotaryBushing.rotation.y += (rpm / 60) * Math.PI * 2 * dt;
        }
        for (const sh of mudSys.agitatorShafts) {
          sh.rotation.y += dt * 3.5;
        }
      }

      const targetBlockY =
        FLOOR_Y + 2.6 + Math.min(1, Math.max(0, blockNormalizedY)) * 8.8;
      if (dt > 0) {
        rigFloor.travelingAssembly.position.y +=
          (targetBlockY - rigFloor.travelingAssembly.position.y) *
          Math.min(1, dt * 5);
      }

      const crownY = FLOOR_Y + MAST_HEIGHT + 0.2;
      const tbTopY = rigFloor.travelingAssembly.position.y + 1.8;
      const wireLen = Math.max(0.5, crownY - tbTopY);
      for (const wl of rigFloor.wirelines) {
        wl.scale.y = wireLen;
        wl.position.y = tbTopY + wireLen / 2;
      }

      const tdsPos = new THREE.Vector3(
        rigFloor.travelingAssembly.position.x + 0.55,
        rigFloor.travelingAssembly.position.y + 0.35,
        rigFloor.travelingAssembly.position.z
      );
      const midSagY = Math.min(rigFloor.standpipeTop.y, tdsPos.y) - 1.6;
      const midPt = rigFloor.standpipeTop.clone().lerp(tdsPos, 0.5);
      midPt.y = midSagY;
      const curve = new THREE.CatmullRomCurve3([
        rigFloor.standpipeTop,
        midPt,
        tdsPos,
      ]);
      rigFloor.rotaryHoseMesh.geometry.dispose();
      rigFloor.rotaryHoseMesh.geometry = new THREE.TubeGeometry(
        curve,
        14,
        0.08,
        8,
        false
      );

      const targetSlipsY = slipsSet ? FLOOR_Y + 0.38 : FLOOR_Y + 0.9;
      const targetRnX = roughneckExtended ? 1.35 : 2.5;
      if (dt > 0) {
        rigFloor.slipsGroup.position.y +=
          (targetSlipsY - rigFloor.slipsGroup.position.y) *
          Math.min(1, dt * 8);
        rigFloor.ironRoughneck.position.x +=
          (targetRnX - rigFloor.ironRoughneck.position.x) *
          Math.min(1, dt * 6);
      }

      if (standInTransitProgress > 0.01) {
        derrick.pipeStandInTransit.visible = true;
        const p = Math.min(1, Math.max(0, standInTransitProgress));
        derrick.pipeStandInTransit.position.set(
          -1.65 * (1 - p),
          FLOOR_Y + 4.5 + Math.sin(p * Math.PI) * 2.5,
          -0.65 * (1 - p)
        );
      } else {
        derrick.pipeStandInTransit.visible = false;
      }

      const ramTargetX = bopClosed ? 0.22 : 0.58;
      if (dt > 0) {
        bop.bopLeftRam.position.x +=
          (-ramTargetX - bop.bopLeftRam.position.x) * Math.min(1, dt * 9);
        bop.bopRightRam.position.x +=
          (ramTargetX - bop.bopRightRam.position.x) * Math.min(1, dt * 9);
        const ringScale = bopClosed ? 0.65 : 1.0;
        bop.bopAnnularRing.scale.lerp(
          new THREE.Vector3(ringScale, ringScale, 1),
          Math.min(1, dt * 9)
        );
      }

      const lcDrop = lostCirculationActive ? -0.35 : 0;
      const pitScale = Math.min(
        1.38,
        Math.max(0.35, 1 + pitGainM3 * 0.08 + lcDrop)
      );
      mudSys.mudPitFluid.scale.y = pitScale;
      mudSys.mudPitFluid.position.y = 0.22 + 0.68 * pitScale;

      const activeFlow = spm > 1 && !bopClosed;
      mudSys.flowPulses.forEach((fp, idx) => {
        fp.visible = activeFlow;
        if (activeFlow) {
          const t = ((idx / mudSys.flowPulses.length) + phase * (spm / 140)) % 1;
          if (idx < 3) {
            fp.position.set(6.0 - t * 2.4, 0.8, -0.8);
          } else {
            fp.position.set(-0.5 - t * 6.0, 2.0, 0);
          }
        }
      });

      if (dt > 0 && spm > 1) {
        const w = (spm / 60) * Math.PI * 2;
        mudSys.pumpPistons.forEach((p, idx) => {
          p.position.x =
            6.5 + Math.sin(phase * w + (idx * 2 * Math.PI) / 3) * 0.24;
        });
      }

      if (dt > 0 && flowOutLpm > 10 && !bopClosed) {
        for (const sd of mudSys.shakerDecks) {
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
