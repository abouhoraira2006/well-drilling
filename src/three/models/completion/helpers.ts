import * as THREE from "three";
import { createRigMaterials, type RigMaterials } from "../shared";
import { getPartDefinition } from "./metadata";
import type { CompletionModelKey } from "./types";

/** Standard partial cutaway window opened on the default camera side (+Z / +X). */
export const CUTAWAY_WINDOW_START = THREE.MathUtils.degToRad(80);
export const CUTAWAY_WINDOW_LENGTH = THREE.MathUtils.degToRad(290);
/** Open sector centred on the +X/+Z diagonal. */
export const CUTAWAY_CENTERED_START = -Math.PI / 4;
export const CUTAWAY_CENTERED_LENGTH = Math.PI * 1.5;

/** Viewer envelope (Three.js units) used to normalize completion hero assets. */
export const COMPLETION_VIEW_ENVELOPE = 2.6;

export interface CompletionMaterials extends RigMaterials {
  /** Matte dark graphite elastomer for seals and packing. */
  elastomer: THREE.MeshStandardMaterial;
  /** Lighter machined steel for needles, seats, and stems. */
  machined: THREE.MeshStandardMaterial;
  /** Dark interior finish for bores and cavities. */
  boreDark: THREE.MeshStandardMaterial;
  /** Tungsten-carbide / hardened slip finish with strong metallic contrast. */
  carbide: THREE.MeshStandardMaterial;
  /** Restrained copper accent used only for perforating shaped-charge liners. */
  copper: THREE.MeshStandardMaterial;
}

export function createCompletionMaterials(): CompletionMaterials {
  const base = createRigMaterials();
  // Boost steel contrast so machined bodies, cut sections, and dark references separate clearly.
  base.galvSteel.color.setHex(0xdce6f2);
  base.galvSteel.metalness = 0.78;
  base.galvSteel.roughness = 0.24;
  base.steelGrey.color.setHex(0x7a8aa0);
  base.steelGrey.metalness = 0.72;
  base.steelGrey.roughness = 0.3;
  return {
    ...base,
    elastomer: new THREE.MeshStandardMaterial({
      color: 0x2c3138,
      metalness: 0.06,
      roughness: 0.84,
    }),
    machined: new THREE.MeshStandardMaterial({
      color: 0xe6eef7,
      metalness: 0.9,
      roughness: 0.22,
    }),
    boreDark: new THREE.MeshStandardMaterial({
      color: 0x0a0e15,
      metalness: 0.3,
      roughness: 0.82,
    }),
    carbide: new THREE.MeshStandardMaterial({
      color: 0x3a424f,
      metalness: 0.88,
      roughness: 0.3,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xb87333,
      metalness: 0.86,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
  };
}

/**
 * Tags a part subtree with stable selectable metadata. Do not call on a parent
 * that already contains separately tagged child parts.
 */
export function tagCompletionPart<T extends THREE.Object3D>(
  obj: T,
  equipmentId: CompletionModelKey,
  partId: string
): T {
  const def = getPartDefinition(equipmentId, partId);
  obj.traverse((child) => {
    child.userData.equipmentId = equipmentId;
    child.userData.partId = partId;
    child.userData.partNameKey = def.nameKey;
    child.userData.partRoleKey = def.roleKey;
  });
  return obj;
}

/**
 * Disposes completion materials that were not attached to any mesh in `root`
 * so the per-call material palette does not leak on teardown or model swap.
 */
export function finalizeCompletionMaterials(
  root: THREE.Object3D,
  mats: CompletionMaterials
): void {
  const used = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => used.add(m));
    } else if (mesh.material) {
      used.add(mesh.material);
    }
  });
  for (const material of new Set(Object.values(mats))) {
    if (!used.has(material)) material.dispose();
  }
}

/**
 * Uniformly scales a millimetre-built assembly to the shared viewer envelope
 * and centers it at the origin while preserving internal proportions.
 */
export function normalizeCompletionGroup(
  group: THREE.Group,
  envelope = COMPLETION_VIEW_ENVELOPE
): THREE.Group {
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  group.scale.multiplyScalar(envelope / maxDim);
  group.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(group);
  const center = scaledBox.getCenter(new THREE.Vector3());
  group.position.sub(center);
  group.updateMatrixWorld(true);
  return group;
}

export type ProfilePoint = readonly [radius: number, y: number];

export interface RevolvedBodyOptions {
  phiStart?: number;
  phiLength?: number;
  segments?: number;
  /** Revolve a closed thick-wall loop (default true) or an open shell. */
  closed?: boolean;
  /** Add flat section caps on cut faces (default true when partial). */
  caps?: boolean;
  capMaterial?: THREE.Material;
}

function buildSectionCapGeometry(
  profile: Array<[number, number]>,
  phi: number,
  flip: boolean
): THREE.BufferGeometry {
  const contour = profile
    .slice(0, -1)
    .map(([r, y]) => new THREE.Vector2(r, y));
  if (THREE.ShapeUtils.area(contour) < 0) contour.reverse();
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  const sin = Math.sin(phi);
  const cos = Math.cos(phi);
  const positions: number[] = [];
  for (const [a, b, c] of faces) {
    const order = flip ? [a, c, b] : [a, b, c];
    for (const idx of order) {
      const p = contour[idx];
      positions.push(p.x * sin, p.y, p.x * cos);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Revolves a closed (r, y) wall profile around the +Y well axis, optionally
 * over a partial sector with machined section caps for cutaway views.
 */
export function createRevolvedBody(
  profile: ProfilePoint[],
  material: THREE.Material,
  options: RevolvedBodyOptions = {}
): THREE.Group {
  const {
    phiStart = 0,
    phiLength = Math.PI * 2,
    segments = 40,
    closed = true,
    caps = true,
    capMaterial = material,
  } = options;

  const pts: Array<[number, number]> = profile.map(([r, y]) => [r, y]);
  if (closed && (pts[0][0] !== pts[pts.length - 1][0] || pts[0][1] !== pts[pts.length - 1][1])) {
    pts.push([pts[0][0], pts[0][1]]);
  }

  const group = new THREE.Group();
  const latheGeo = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y)),
    segments,
    phiStart,
    phiLength
  );
  const lathe = new THREE.Mesh(latheGeo, material);
  group.add(lathe);

  if (closed && caps && phiLength < Math.PI * 2 - 1e-4) {
    const startCap = new THREE.Mesh(
      buildSectionCapGeometry(pts, phiStart, false),
      capMaterial
    );
    const endCap = new THREE.Mesh(
      buildSectionCapGeometry(pts, phiStart + phiLength, true),
      capMaterial
    );
    group.add(startCap, endCap);
  }
  return group;
}

/** Common partial-cutaway options aligned with the viewer cutaway window. */
export function cutawayOptions(
  capMaterial: THREE.Material,
  segments = 36
): {
  phiStart: number;
  phiLength: number;
  segments: number;
  capMaterial: THREE.Material;
} {
  return {
    phiStart: CUTAWAY_WINDOW_START,
    phiLength: CUTAWAY_WINDOW_LENGTH,
    segments,
    capMaterial,
  };
}

/**
 * Builds one mirrored (r, y) slip cross-section profile with shallow teeth
 * grooves on the outer casing-contact face.
 */
export function buildSlipProfile(
  y0: number,
  y1: number,
  innerBottom: number,
  innerTop: number,
  outerRadius: number,
  teeth = 4
): ProfilePoint[] {
  const points: ProfilePoint[] = [
    [innerBottom, y0],
    [outerRadius, y0],
    [outerRadius, y0 + 8],
  ];
  const span = y1 - y0 - 16;
  const tooth = span / teeth;
  for (let i = 0; i < teeth; i++) {
    const start = y0 + 8 + tooth * i;
    points.push(
      [outerRadius - 3, start + tooth * 0.5],
      [outerRadius, start + tooth]
    );
  }
  points.push([outerRadius, y1], [innerTop, y1]);
  return points;
}

/**
 * Repeats a closed (r, y) profile around a solid arc as separated segments,
 * e.g. slips or collet fingers. Geometry is built once and cloned per segment.
 */
export function createSegmentedRing(
  profile: ProfilePoint[],
  material: THREE.Material,
  options: {
    count: number;
    phiStart?: number;
    phiLength?: number;
    gapRad?: number;
    segments?: number;
    capMaterial?: THREE.Material;
  }
): THREE.Group {
  const {
    count,
    phiStart = CUTAWAY_WINDOW_START,
    phiLength = CUTAWAY_WINDOW_LENGTH,
    gapRad = 0.07,
    segments = 6,
    capMaterial = material,
  } = options;
  const group = new THREE.Group();
  const step = phiLength / count;
  const solid = Math.max(step - gapRad, 0.05);
  const template = createRevolvedBody(profile, material, {
    phiStart: 0,
    phiLength: solid,
    segments,
    capMaterial,
  });
  for (let i = 0; i < count; i++) {
    const seg = template.clone(true);
    seg.rotation.y = phiStart + step * i + gapRad * 0.5;
    group.add(seg);
  }
  return group;
}

/** Cylinder spanning two points (useful for pipes, stems, and spokes). */
export function cylinderBetween(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  radialSegments = 14,
  radiusEnd?: number
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const geo = new THREE.CylinderGeometry(
    radiusEnd ?? radius,
    radius,
    length,
    radialSegments
  );
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize()
  );
  return mesh;
}

/** Instanced ring of vertical bolts for a flanged connection (axis Y). */
export function createBoltCircle(
  count: number,
  ringRadius: number,
  y: number,
  boltRadius: number,
  boltLength: number,
  material: THREE.Material,
  radialSegments = 6
): THREE.InstancedMesh {
  const geo = new THREE.CylinderGeometry(
    boltRadius,
    boltRadius,
    boltLength,
    radialSegments
  );
  const mesh = new THREE.InstancedMesh(geo, material, count);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    matrix.makeTranslation(Math.sin(a) * ringRadius, y, Math.cos(a) * ringRadius);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** Horizontal manual valve handwheel (axis Y, rim in XZ plane). */
export function createHandwheel(
  radius: number,
  rimTube: number,
  material: THREE.Material,
  hubMaterial?: THREE.Material,
  spokes = 3
): THREE.Group {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, rimTube, 10, 28),
    material
  );
  rim.rotation.x = Math.PI / 2;
  group.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(rimTube * 1.8, rimTube * 1.8, rimTube * 3.2, 14),
    hubMaterial ?? material
  );
  group.add(hub);

  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const spoke = cylinderBetween(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.sin(a) * radius, 0, Math.cos(a) * radius),
      rimTube * 0.62,
      material,
      8
    );
    group.add(spoke);
  }
  return group;
}
