import * as THREE from "three";

export interface HydraulicJetPlumes {
  group: THREE.Group;
  update(spm: number, phase: number): void;
  dispose(): void;
}

/**
 * Generates a vertical alpha-fade canvas texture so each hydraulic jet cone
 * emerges softly from its nozzle and dissolves cleanly into transparent mist
 * with zero hard edges or additive white blowout.
 */
function createJetFadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Three.js ConeGeometry UV v=1 is apex (nozzle), v=0 is base (bottom)
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, "rgba(224, 242, 254, 0.72)");
    grad.addColorStop(0.22, "rgba(56, 189, 248, 0.42)");
    grad.addColorStop(0.62, "rgba(14, 165, 233, 0.14)");
    grad.addColorStop(1.0, "rgba(14, 165, 233, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft, realistic animated hydraulic mud-jet mist anchored to a drill bit's
 * underside nozzle ring. Uses NormalBlending + vertical alpha fade so
 * overlapping plumes never blow out to solid white spikes.
 */
export function createHydraulicJetPlumes(
  nozzleCount = 6,
  ringRadius = 0.11,
  plumeLength = 0.46,
  plumeRadius = 0.075
): HydraulicJetPlumes {
  const group = new THREE.Group();
  group.name = "hydraulic_jet_plumes";

  const fadeTex = createJetFadeTexture();

  // Wide end faces downward so fluid expands softly away from the nozzle
  const outerGeo = new THREE.ConeGeometry(plumeRadius, plumeLength, 14, 1, true);
  outerGeo.translate(0, -plumeLength * 0.5, 0);

  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    map: fadeTex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Subtle swirling bottomhole mist ring underneath the plumes
  const mistGeo = new THREE.RingGeometry(0.04, plumeRadius * 2.8, 20);
  mistGeo.rotateX(-Math.PI / 2);
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.16,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistRing = new THREE.Mesh(mistGeo, mistMat);
  mistRing.position.y = -plumeLength * 0.78;
  group.add(mistRing);

  const nozzles: THREE.Group[] = [];
  for (let i = 0; i < nozzleCount; i++) {
    const ang = (i / nozzleCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(ang) * ringRadius, 0, Math.sin(ang) * ringRadius);
    // Gentle outward splay so plumes don't stack into one central white pillar
    pivot.rotation.z = -Math.cos(ang) * 0.34;
    pivot.rotation.x = Math.sin(ang) * 0.34;
    pivot.add(new THREE.Mesh(outerGeo, outerMat));
    group.add(pivot);
    nozzles.push(pivot);
  }

  return {
    group,
    update(spm: number, phase: number) {
      const pumping = spm > 1;
      group.visible = pumping;
      if (!pumping) return;

      const intensity = Math.min(1, Math.max(0.2, spm / 110));
      outerMat.opacity = 0.24 + intensity * 0.34;
      mistMat.opacity = 0.08 + intensity * 0.14;
      const ringPulse = 0.9 + Math.sin(phase * 10) * 0.1;
      mistRing.scale.setScalar(ringPulse * (0.8 + intensity * 0.35));

      for (let i = 0; i < nozzles.length; i++) {
        const pulse = 0.88 + Math.sin(phase * 16 + i * 1.15) * 0.12;
        const lenScale = (0.45 + intensity * 0.55) * pulse;
        const radScale = 0.78 + intensity * 0.3;
        nozzles[i].scale.set(radScale, lenScale, radScale);
      }
    },
    dispose() {
      fadeTex.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
    },
  };
}
