import * as THREE from "three";
import type { Formation } from "../types/physics";
import { createPdcBitMesh } from "./models/drillBit";
import { createHydraulicJetPlumes } from "./bitJetPlumes";
import { loadGlbByManifestId } from "../services/equipmentModelLoader";
import type { EquipmentModelController } from "../types/equipmentManifest";
import type { Render3DMode } from "../stores/renderModeStore";

export interface WellboreLabel2D {
  id: string;
  text: string;
  x: number;
  y: number;
  anchorY: number;
  visible: boolean;
  color: string;
}

export interface SubsurfaceWellboreRefs {
  root: THREE.Group;
  setRenderMode(mode: Render3DMode, onReady?: () => void): void;
  setBitType(type: "pdc" | "tricone", onReady?: () => void): void;
  dispose(): void;
  update(params: {
    dt: number;
    bitDepthM: number;
    holeDepthM: number;
    lastCasingShoeM: number;
    cementProgress: number;
    cementShoeM: number;
    isCasingOrCementing: boolean;
    rpm: number;
    spm: number;
    flowRateLpm: number;
    vaMinusVs: number;
    kickActive: boolean;
    influxVolumeM3: number;
    saltCreepActive: boolean;
  }): void;
  getLabels2D(
    camera: THREE.Camera,
    width: number,
    height: number,
    currentFormationName: string,
    bitDepthM: number
  ): WellboreLabel2D[];
}

export const WELLBORE_CUBE_H = 21.0;
const CUBE_W = 8.4;

export function depthToWellboreY(depthM: number): number {
  return -(Math.min(3500, Math.max(0, depthM)) / 3500) * WELLBORE_CUBE_H;
}

function makeRulerSprite(text: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 44;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(11, 17, 32, 0.78)";
    ctx.fillRect(0, 4, 156, 36);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 6, 152, 32);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 78, 23);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.42, 1);
  return sprite;
}

export function createSubsurfaceWellbore(
  formations: Formation[]
): SubsurfaceWellboreRefs {
  const root = new THREE.Group();

  // 1. Subsurface Glass Cutaway Cube (0m at y=0 down to 3,500m at y=-21.0)
  const glassGeo = new THREE.BoxGeometry(CUBE_W, WELLBORE_CUBE_H, CUBE_W);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.2,
    roughness: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassCube = new THREE.Mesh(glassGeo, glassMat);
  glassCube.position.set(0, -WELLBORE_CUBE_H / 2, 0);
  root.add(glassCube);

  const wireEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(glassGeo),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
  );
  wireEdges.position.copy(glassCube.position);
  root.add(wireEdges);

  // Glowing Vertical Depth Ruler (0m to 3,500m every 500m)
  for (let d = 0; d <= 3500; d += 500) {
    const y = depthToWellboreY(d);
    const tickGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-CUBE_W / 2 - 0.35, y, CUBE_W / 2),
      new THREE.Vector3(-CUBE_W / 2 + 0.15, y, CUBE_W / 2),
    ]);
    const tickLine = new THREE.Line(
      tickGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8 })
    );
    root.add(tickLine);

    const sp = makeRulerSprite(`${d}m`);
    sp.position.set(-CUBE_W / 2 - 1.15, y, CUBE_W / 2);
    root.add(sp);
  }

  // 2. All 7 Hassi Messaoud Strata at TRUE Proportional Thicknesses (0 - 3,500m)
  const strataList = formations.length
    ? formations
    : [
        { id: "1", name_ar: "الميو-بليوسين", name_en: "Mio-Pliocene", top_m: 0, bottom_m: 250, color_hex: "#D97706" },
        { id: "2", name_ar: "السينوني", name_en: "Senonian", top_m: 250, bottom_m: 1100, color_hex: "#94A3B8" },
        { id: "3", name_ar: "الألبيان", name_en: "Albian", top_m: 1100, bottom_m: 1600, color_hex: "#0284C7" },
        { id: "4", name_ar: "الجوراسي", name_en: "Jurassic", top_m: 1600, bottom_m: 2400, color_hex: "#64748B" },
        { id: "5", name_ar: "الملح الثلاثي", name_en: "Trias Salifère", top_m: 2400, bottom_m: 3150, color_hex: "#CBD5E1" },
        { id: "6", name_ar: "TAG", name_en: "TAG", top_m: 3150, bottom_m: 3300, color_hex: "#475569" },
        { id: "7", name_ar: "الكمبري", name_en: "Cambrian", top_m: 3300, bottom_m: 3500, color_hex: "#B45309" },
      ];

  for (const f of strataList) {
    const yTop = depthToWellboreY(f.top_m);
    const yBot = depthToWellboreY(f.bottom_m);
    const h = Math.max(0.08, yTop - yBot);

    const layerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(f.color_hex),
      transparent: true,
      opacity: f.id === "trias_salifere" ? 0.24 : 0.16,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(CUBE_W - 0.08, h, CUBE_W - 0.08),
      layerMat
    );
    mesh.position.set(0, yBot + h / 2, 0);
    root.add(mesh);

    // Wavy formation boundary line
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = -(CUBE_W - 0.08) / 2 + (i / 24) * (CUBE_W - 0.08);
      pts.push(new THREE.Vector3(x, yTop + Math.sin(i * 0.8) * 0.045, CUBE_W / 2 + 0.01));
    }
    const boundaryLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: new THREE.Color(f.color_hex),
        transparent: true,
        opacity: 0.78,
      })
    );
    root.add(boundaryLine);
  }

  // 3. Concentric Casing Strings & Cured Cement Sheaths at exact proportional depths
  const makeCasing = (radius: number, depthM: number, color: number, opacity = 0.62) => {
    const len = Math.max(0.15, Math.abs(depthToWellboreY(depthM)));
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, len, 16, 1, true),
      new THREE.MeshStandardMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        metalness: 0.68,
      })
    );
    mesh.position.set(0, -len / 2, 0);
    return mesh;
  };

  const casing18 = makeCasing(0.56, 100, 0x94a3b8);
  const casing13 = makeCasing(0.44, 1650, 0xcbd5e1);
  const casing9 = makeCasing(0.32, 3200, 0xf59e0b);
  const casing7 = makeCasing(0.24, 3500, 0x38bdf8);
  const curedCement18 = makeCasing(0.62, 100, 0x94a3b8, 0.45);
  const curedCement13 = makeCasing(0.50, 1650, 0x94a3b8, 0.45);
  const curedCement9 = makeCasing(0.38, 3200, 0x94a3b8, 0.45);
  root.add(casing18, casing13, casing9, casing7, curedCement18, curedCement13, curedCement9);

  const cementSlurryMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.8,
    roughness: 0.6,
  });
  const cementInside = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1, 12), cementSlurryMat);
  const cementAnnulus = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1, 16, 1, true),
    cementSlurryMat
  );
  root.add(cementInside, cementAnnulus);

  // 4. Drill String + Threaded Tool Joints + Procedural Bit + GLB Bit Swap
  const stringGroup = new THREE.Group();
  const drillString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 1, 12),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.36 })
  );
  drillString.userData.equipmentId = "drill_pipe";
  stringGroup.add(drillString);

  const toolJoints: THREE.Mesh[] = [];
  const tjGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.24, 12);
  const tjMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.62, roughness: 0.38 });
  for (let i = 0; i < 14; i++) {
    const tj = new THREE.Mesh(tjGeo, tjMat);
    tj.userData.equipmentId = "drill_pipe";
    stringGroup.add(tj);
    toolJoints.push(tj);
  }
  root.add(stringGroup);

  const pdcBit = createPdcBitMesh(0.58);
  pdcBit.group.userData.equipmentId = "drill_bits";
  pdcBit.group.traverse((c) => {
    c.userData.equipmentId = "drill_bits";
  });
  root.add(pdcBit.group);

  // Seamless tapered Bit Sub collar connecting drill string flush onto GLB bit shoulder
  const bitSub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.118, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.32 })
  );
  bitSub.userData.equipmentId = "drill_pipe";
  stringGroup.add(bitSub);

  // GLB bit container snapped flush to drill-string bottom via Snap_Top
  const glbBitHolder = new THREE.Group();
  glbBitHolder.name = "subsurface_glb_bit_holder";
  glbBitHolder.visible = false;
  const glbJets = createHydraulicJetPlumes(6, 0.085, 0.44, 0.068);
  glbBitHolder.add(glbJets.group);
  root.add(glbBitHolder);

  let renderMode: Render3DMode = "glb";
  let bitType: "pdc" | "tricone" = "pdc";
  let glbBitGroup: THREE.Group | null = null;
  let glbBitController: EquipmentModelController | null = null;
  let glbBitTopOffsetY = 0.55;
  let glbLoadToken = 0;
  let bitDisposed = false;

  const clearGlbBit = () => {
    glbBitController?.dispose();
    glbBitController = null;
    if (glbBitGroup) {
      glbBitHolder.remove(glbBitGroup);
      glbBitGroup = null;
    }
  };

  const refreshGlbBit = (onReady?: () => void) => {
    const token = ++glbLoadToken;
    clearGlbBit();
    if (renderMode !== "glb" || bitDisposed) {
      glbBitHolder.visible = false;
      pdcBit.group.visible = true;
      onReady?.();
      return;
    }

    const manifestId = bitType === "tricone" ? "drill_bit_tricone" : "drill_bit_pdc";
    void loadGlbByManifestId(manifestId).then((loaded) => {
      if (bitDisposed || token !== glbLoadToken) {
        loaded?.controller.dispose();
        return;
      }
      if (!loaded) {
        glbBitHolder.visible = false;
        pdcBit.group.visible = true;
        onReady?.();
        return;
      }
      const g = loaded.group;
      g.updateMatrixWorld(true);
      const rawSize = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
      // Scale GLB bit cleanly to borehole OD (~0.62 units wide)
      const targetHeight = 0.72;
      const scale = targetHeight / Math.max(rawSize.y, 0.05);
      g.scale.setScalar(scale);
      g.updateMatrixWorld(true);

      // Compute Snap_Top offset so the bit shoulder seats tightly inside the bit sub
      const anchors = loaded.controller.getConnectionAnchors();
      g.position.sub(anchors.bottom);
      g.updateMatrixWorld(true);
      const finalBox = new THREE.Box3().setFromObject(g);
      // Slight pin overlap (0.14) seats the threaded API pin cleanly inside the bit sub
      glbBitTopOffsetY = Math.max(0.22, finalBox.max.y - 0.14);
      glbJets.group.position.set(0, finalBox.min.y + 0.02, 0);

      g.traverse((c) => {
        c.userData.equipmentId = "drill_bits";
      });
      glbBitHolder.add(g);
      glbBitGroup = g;
      glbBitController = loaded.controller;
      pdcBit.group.visible = false;
      onReady?.();
    });
  };

  // 5. Physics-Driven Angular Annular Cuttings & Expanding Gas Bubbles
  const cuttingsGroup = new THREE.Group();
  const cuttings: THREE.Mesh[] = [];
  const cutGeo = new THREE.DodecahedronGeometry(0.026, 0);
  const cutMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.92,
    metalness: 0.04,
  });
  for (let i = 0; i < 20; i++) {
    const m = new THREE.Mesh(cutGeo, cutMat);
    cuttingsGroup.add(m);
    cuttings.push(m);
  }
  root.add(cuttingsGroup);

  const gasGroup = new THREE.Group();
  const gasBubbles: THREE.Mesh[] = [];
  const gasGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const gasMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.88 });
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Mesh(gasGeo, gasMat);
    gasGroup.add(g);
    gasBubbles.push(g);
  }
  root.add(gasGroup);

  let cuttingsPhase = 0;
  let gasPhase = 0;
  let jetPhase = 0;
  let currentBitY = depthToWellboreY(50);
  let currentShoeY = depthToWellboreY(100);

  return {
    root,
    setRenderMode(mode, onReady) {
      renderMode = mode;
      refreshGlbBit(onReady);
    },
    setBitType(type, onReady) {
      if (bitType === type) return;
      bitType = type;
      if (renderMode === "glb") refreshGlbBit(onReady);
    },
    dispose() {
      bitDisposed = true;
      glbLoadToken++;
      clearGlbBit();
      glbJets.dispose();
    },
    update({
      dt,
      bitDepthM,
      holeDepthM,
      lastCasingShoeM,
      cementProgress,
      cementShoeM,
      isCasingOrCementing,
      rpm,
      spm,
      flowRateLpm,
      vaMinusVs,
      kickActive,
      influxVolumeM3,
    }) {
      currentBitY = depthToWellboreY(bitDepthM);
      const holeY = depthToWellboreY(holeDepthM);
      currentShoeY = depthToWellboreY(Math.max(100, lastCasingShoeM));

      casing18.visible = holeDepthM >= 100 || lastCasingShoeM >= 100;
      curedCement18.visible = lastCasingShoeM >= 100;
      casing13.visible = lastCasingShoeM >= 1650;
      curedCement13.visible = lastCasingShoeM >= 1650;
      casing9.visible = lastCasingShoeM >= 3200;
      curedCement9.visible = lastCasingShoeM >= 3200;
      casing7.visible = lastCasingShoeM >= 3500;

      // Active 3D Cementing Slurry Animation
      if (cementProgress > 0.01 && cementShoeM > 0) {
        const shoeLen = Math.max(0.4, Math.abs(depthToWellboreY(cementShoeM)));
        if (cementProgress < 0.5) {
          const len = shoeLen * (cementProgress / 0.5);
          cementInside.visible = true;
          cementInside.scale.set(1, len, 1);
          cementInside.position.set(0, -len / 2, 0);
          cementAnnulus.visible = false;
        } else {
          const annLen = shoeLen * ((cementProgress - 0.5) / 0.5);
          cementInside.visible = false;
          cementAnnulus.visible = true;
          cementAnnulus.scale.set(1, annLen, 1);
          cementAnnulus.position.set(0, -shoeLen + annLen / 2, 0);
        }
      } else {
        cementInside.visible = false;
        cementAnnulus.visible = false;
      }

      // Drill String & Bit are pulled out of hole during Casing & Cementing
      const inHole = !isCasingOrCementing && bitDepthM > 2;
      const usingGlbBit = renderMode === "glb" && glbBitGroup !== null;
      stringGroup.visible = inHole;
      pdcBit.group.visible = inHole && !usingGlbBit;
      glbBitHolder.visible = inHole && usingGlbBit;

      // Drill String from Rig Floor (y = 4.2) down to exact Bit Snap_Top Y
      const topY = 4.2;
      const stringBottomY = usingGlbBit
        ? currentBitY + glbBitTopOffsetY
        : currentBitY;
      const len = Math.max(0.5, topY - stringBottomY);
      drillString.scale.set(1, len, 1);
      drillString.position.set(0, stringBottomY + len / 2, 0);
      bitSub.visible = inHole && usingGlbBit;
      bitSub.position.set(0, stringBottomY + 0.02, 0);

      toolJoints.forEach((tj, idx) => {
        const yPos = topY - (idx + 1) * 1.65;
        tj.visible = inHole && yPos > stringBottomY + 0.55;
        tj.position.set(0, yPos, 0);
      });

      pdcBit.group.position.set(0, currentBitY + 0.22, 0);
      glbBitHolder.position.set(0, currentBitY, 0);
      if (dt > 0) {
        jetPhase += dt;
      }
      if (dt > 0 && rpm > 0 && !isCasingOrCementing) {
        const dAng = (rpm / 60) * Math.PI * 2 * dt;
        stringGroup.rotation.y += dAng;
        pdcBit.group.rotation.y += dAng;
        if (glbBitController && usingGlbBit) {
          glbBitController.setMechanicalState({
            bitSpinRad: jetPhase * (rpm / 60) * Math.PI * 2,
            triconeSpinRad: jetPhase * (rpm / 30) * Math.PI * 2,
          });
        }
      }

      const activeSpm = dt > 0 && !isCasingOrCementing ? spm : 0;
      pdcBit.updateJets(usingGlbBit ? 0 : activeSpm, jetPhase);
      glbJets.update(usingGlbBit ? activeSpm : 0, jetPhase);

      // Physics-Driven Cuttings: Rise with (Va - Vs) when flow > 650 L/min, Settle Downward when low/zero SPM!
      cuttingsGroup.visible = !isCasingOrCementing && holeDepthM > 5;
      if (dt > 0) {
        if (flowRateLpm >= 650) {
          cuttingsPhase = (cuttingsPhase + Math.max(0.08, vaMinusVs * 0.45) * dt) % 1;
        } else if (rpm > 5) {
          // Settle downward around BHA (Pack-off visualization)
          cuttingsPhase = (cuttingsPhase - 0.18 * dt + 1) % 1;
        }
      }
      cuttings.forEach((c, idx) => {
        const frac = (idx / cuttings.length + cuttingsPhase) % 1;
        const span = Math.abs(holeY);
        const y = flowRateLpm < 650 ? holeY + frac * Math.min(2.2, span) : holeY + frac * span;
        const angle = idx * 1.4 + cuttingsPhase * 6.0;
        const annR = 0.21 + (idx % 3) * 0.03;
        c.position.set(Math.cos(angle) * annR, y, Math.sin(angle) * annR);
        c.rotation.set(cuttingsPhase * 4 + idx, cuttingsPhase * 3 + idx * 0.5, 0);
      });

      // Gas Bubbles ONLY when kickActive && influxVolumeM3 > 0 (Boyle's Law expansion)
      const showGas = kickActive && influxVolumeM3 > 0.01;
      gasGroup.visible = showGas;
      if (showGas) {
        if (dt > 0) {
          gasPhase = (gasPhase + 0.35 * dt) % 1;
        }
        gasBubbles.forEach((b, idx) => {
          const frac = (idx / gasBubbles.length + gasPhase) % 1;
          const y = holeY + frac * Math.abs(holeY);
          const angle = idx * 1.9 - gasPhase * 6.0;
          // Boyle's Law radius scaling as hydrostatic pressure drops toward surface
          const scale = 0.65 + frac * 1.65;
          b.scale.set(scale, scale, scale);
          b.position.set(Math.cos(angle) * 0.3, y, Math.sin(angle) * 0.3);
        });
      }
    },
    getLabels2D(camera, width, height, currentFormationName, bitDepthM) {
      const project = (id: string, text: string, pos: THREE.Vector3, color: string): WellboreLabel2D => {
        const v = pos.clone().project(camera);
        const visible = v.z < 1 && v.x >= -1.05 && v.x <= 1.05 && v.y >= -1.05 && v.y <= 1.05;
        const py = (-v.y * 0.5 + 0.5) * height;
        return {
          id,
          text,
          x: (v.x * 0.5 + 0.5) * width,
          y: py,
          anchorY: py,
          visible,
          color,
        };
      };

      const labels = [
        project("ground", "GROUND LEVEL · 0 m", new THREE.Vector3(-4.4, 0, 4.2), "#94a3b8"),
        project("shoe", "CASING SHOE", new THREE.Vector3(-4.4, currentShoeY, 4.2), "#f59e0b"),
        project(
          "bit",
          `BIT (${bitDepthM.toFixed(0)} m) · ${currentFormationName}`,
          new THREE.Vector3(4.4, currentBitY, 4.2),
          "#06b6d4"
        ),
      ];

      const leftLabels = labels.filter((l) => l.id !== "bit" && l.visible).sort((a, b) => a.y - b.y);
      const minGap = 28;
      for (let i = 1; i < leftLabels.length; i++) {
        if (leftLabels[i].y - leftLabels[i - 1].y < minGap) {
          leftLabels[i].y = leftLabels[i - 1].y + minGap;
        }
      }

      return labels;
    },
  };
}
