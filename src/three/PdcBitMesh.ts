import * as THREE from "three";

export interface PdcBitAssembly {
  group: THREE.Group;
  jetCones: THREE.Mesh[];
  updateJets(spm: number, phase: number): void;
}

/**
 * Shared high-detail 3D PDC Drill Bit assembly used in both
 * SubsurfaceWellbore and the BIT CAM Picture-in-Picture viewport.
 */
export function createPdcBitMesh(scale = 1.0): PdcBitAssembly {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.22,
  });
  const matrixMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.65,
    roughness: 0.32,
  });
  const socketMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.75,
    roughness: 0.25,
  });
  const cutterMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.95,
    roughness: 0.12,
  });

  // 1. Threaded API Pin Collar & Grooved Gauge Pads
  const pinCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.44, 0.48, 16),
    steelMat
  );
  pinCollar.position.set(0, 0.72, 0);
  group.add(pinCollar);

  const bitBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.42, 0.56, 16),
    matrixMat
  );
  bitBody.position.set(0, 0.2, 0);
  group.add(bitBody);

  // 2. 6 Curved Spiral Matrix Blades + Gold Sockets + Tungsten-Carbide PDC Cutters
  for (let b = 0; b < 6; b++) {
    const ang = (b / 6) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.45, 0.58), matrixMat);
    blade.position.set(Math.cos(ang) * 0.34, -0.15, Math.sin(ang) * 0.34);
    blade.rotation.y = -ang + 0.3;
    group.add(blade);

    // Steel Gauge Pad on upper blade outer edge
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), steelMat);
    pad.position.set(Math.cos(ang) * 0.52, 0.15, Math.sin(ang) * 0.52);
    pad.rotation.y = -ang;
    group.add(pad);

    // 3 PDC Cutters in Gold/Brass Sockets along each blade
    for (let r = 0; r < 3; r++) {
      const rad = 0.2 + r * 0.15;
      const yPos = -0.36 + r * 0.045;
      const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.078, 0.04, 10),
        socketMat
      );
      socket.position.set(Math.cos(ang) * rad, yPos + 0.01, Math.sin(ang) * rad);
      socket.rotation.x = Math.PI / 2;
      group.add(socket);

      const cutter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.062, 0.06, 10),
        cutterMat
      );
      cutter.position.set(Math.cos(ang) * rad, yPos, Math.sin(ang) * rad);
      cutter.rotation.x = Math.PI / 2;
      group.add(cutter);
    }
  }

  // 3. 3 Recessed Hydraulic Jet Nozzles + Dynamic Mud Jet Cones
  const jetCones: THREE.Mesh[] = [];
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.72,
  });

  for (let j = 0; j < 3; j++) {
    const ang = (j / 3) * Math.PI * 2 + 0.35;
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8),
      steelMat
    );
    nozzle.position.set(Math.cos(ang) * 0.3, -0.18, Math.sin(ang) * 0.3);
    group.add(nozzle);

    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 10), jetMat);
    jet.position.set(Math.cos(ang) * 0.3, -0.52, Math.sin(ang) * 0.3);
    jet.rotation.x = Math.PI;
    group.add(jet);
    jetCones.push(jet);
  }

  group.scale.setScalar(scale);

  return {
    group,
    jetCones,
    updateJets(spm: number, phase: number) {
      const active = spm > 1;
      const spmNorm = Math.min(1.4, spm / 120);
      for (const jet of jetCones) {
        jet.visible = active;
        if (active) {
          const pulse = 0.85 + Math.sin(phase * 20) * 0.15;
          jet.scale.set(1, spmNorm * pulse, 1);
          (jet.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, 0.35 + spmNorm * 0.4);
        }
      }
    },
  };
}
