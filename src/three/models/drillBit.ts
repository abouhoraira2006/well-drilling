import * as THREE from "three";

export interface PdcBitAssembly {
  group: THREE.Group;
  jetCones: THREE.Mesh[];
  updateJets(spm: number, phase: number): void;
}

/**
 * Shared high-detail 3D Tricone (3-Cone Roller) Drill Bit assembly used in
 * SubsurfaceWellbore, BIT CAM Picture-in-Picture viewport, and the 3D Equipment Library.
 */
export function createPdcBitMesh(scale = 1.0): PdcBitAssembly {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.86,
    roughness: 0.24,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.68,
    roughness: 0.3,
  });
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.82,
    roughness: 0.28,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.94,
    roughness: 0.14,
  });
  const goldGaugeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.78,
    roughness: 0.24,
  });

  // 1. API Threaded Pin Collar & Shoulder
  const pinThread = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.34, 16),
    steelMat
  );
  pinThread.position.set(0, 0.96, 0);
  group.add(pinThread);

  const pinCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.38, 18),
    steelMat
  );
  pinCollar.position.set(0, 0.62, 0);
  group.add(pinCollar);

  // Upper bit crown / shank
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.46, 0.3, 18),
    bodyMat
  );
  crown.position.set(0, 0.3, 0);
  group.add(crown);

  // 2. Three Bit Legs + Three Angled Roller Cones (pointy tips inward/downward)
  const rollerCones: THREE.Group[] = [];

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const armGroup = new THREE.Group();
    armGroup.rotation.y = ang;

    // Forged steel bit leg (shirttail) angled smoothly toward journal
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.56, 0.24),
      bodyMat
    );
    leg.position.set(0.46, -0.02, 0);
    leg.rotation.z = -0.14;
    armGroup.add(leg);

    // Stabilizer gauge pad with tungsten carbide buttons on outer leg
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.3, 0.18),
      goldGaugeMat
    );
    pad.position.set(0.58, 0.05, 0);
    armGroup.add(pad);

    // Journal bearing pin: wide cone base sits on outer leg, pointy apex meets center-bottom
    const conePivot = new THREE.Group();
    conePivot.position.set(0.32, -0.22, 0);
    // Rotate +Y axis inward (-X) and downward (-Y) so cone tip points to center-bottom
    conePivot.rotation.z = 2.04;

    const coneSpin = new THREE.Group();
    const coneMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.27, 0.52, 16),
      coneMat
    );
    coneMesh.position.set(0, 0.04, 0);
    coneSpin.add(coneMesh);

    // 3 rings of tungsten-carbide insert (TCI) teeth around each roller cone
    const rowConfigs = [
      { y: -0.13, r: 0.23, count: 10, toothH: 0.075 },
      { y: 0.0, r: 0.17, count: 8, toothH: 0.07 },
      { y: 0.13, r: 0.1, count: 5, toothH: 0.065 },
    ];
    for (const row of rowConfigs) {
      for (let t = 0; t < row.count; t++) {
        const tAng = (t / row.count) * Math.PI * 2 + i * 0.4;
        const tooth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.032, row.toothH, 6),
          toothMat
        );
        tooth.position.set(
          Math.cos(tAng) * row.r,
          row.y,
          Math.sin(tAng) * row.r
        );
        tooth.rotation.z = -Math.cos(tAng) * 1.15;
        tooth.rotation.x = Math.sin(tAng) * 1.15;
        coneSpin.add(tooth);
      }
    }

    conePivot.add(coneSpin);
    armGroup.add(conePivot);
    group.add(armGroup);
    rollerCones.push(coneSpin);
  }

  // 3. Three Hydraulic Jet Nozzles between the 3 cones
  const jetCones: THREE.Mesh[] = [];
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.72,
  });

  for (let j = 0; j < 3; j++) {
    const ang = (j / 3) * Math.PI * 2 + Math.PI / 3;
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 0.16, 10),
      steelMat
    );
    nozzle.position.set(Math.cos(ang) * 0.28, 0.02, Math.sin(ang) * 0.28);
    group.add(nozzle);

    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.58, 10), jetMat);
    jet.position.set(Math.cos(ang) * 0.28, -0.34, Math.sin(ang) * 0.28);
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
      for (const cone of rollerCones) {
        if (active) {
          cone.rotation.y = phase * 3.8;
        }
      }
      for (const jet of jetCones) {
        jet.visible = active;
        if (active) {
          const pulse = 0.85 + Math.sin(phase * 22) * 0.15;
          jet.scale.set(
            0.85 + spmNorm * 0.25,
            (0.6 + spmNorm * 0.6) * pulse,
            0.85 + spmNorm * 0.25
          );
        }
      }
    },
  };
}

export function createDrillBitPreviewGroup(scale = 1.4): THREE.Group {
  const wrap = new THREE.Group();
  const bit = createPdcBitMesh(scale);
  bit.group.position.set(0, 0.25, 0);
  wrap.add(bit.group);
  return wrap;
}
