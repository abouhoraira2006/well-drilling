import * as THREE from "three";
import { disposeObject3D } from "../../three/models/shared";

const DOWNHOLE_CATEGORIES = new Set(["completion_downhole", "downhole"]);

const OUTER_HOUSING_PATTERN = /(_Outer_Housing|_Outer_Cage|_Housing)$/i;
const INNER_KEEP_SOLID_PATTERN =
  /(SSD_Sliding_Sleeve|SSD_Seal_Rings|SPM_GasLift_Valve|SPM_Orienting_Sleeve|Packer_Mandrel|Packer_Elements|Packer_Cones|Packer_Slips_Upper|Packer_Slips_Lower)/i;

export interface CutawayMaterialEntry {
  original: THREE.Material | THREE.Material[];
  clone: THREE.Material | THREE.Material[];
}

/**
 * Returns true if the loaded manifest entry represents a downhole tool that
 * benefits from a translucent surrounding wellbore casing reference cylinder.
 */
export function isDownholeManifestCategory(category: string | undefined): boolean {
  if (!category) return false;
  return DOWNHOLE_CATEGORIES.has(category.toLowerCase());
}

/**
 * Builds a translucent cutaway reference casing cylinder automatically sized
 * around `model`'s horizontal bounding box with slight annular clearance.
 * Lives outside cached GLB hierarchies so it can be safely disposed on swap.
 */
export function createGlbReferenceCasing(model: THREE.Object3D): THREE.Group {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const toolRadius = Math.max(size.x, size.z, 0.1) * 0.5;
  const innerRadius = toolRadius * 1.14;
  const outerRadius = innerRadius + Math.max(toolRadius * 0.08, 0.025);
  const height = Math.max(size.y * 1.08, 0.6);

  const phiStart = THREE.MathUtils.degToRad(80);
  const phiLength = THREE.MathUtils.degToRad(260);

  const group = new THREE.Group();
  group.name = "glb_reference_casing";
  group.userData.partId = "casingReference";

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.65,
    roughness: 0.42,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const wallGeo = new THREE.CylinderGeometry(
    outerRadius,
    outerRadius,
    height,
    28,
    1,
    true,
    phiStart,
    phiLength
  );
  const wallMesh = new THREE.Mesh(wallGeo, steelMat);
  wallMesh.position.set(center.x, center.y, center.z);
  wallMesh.name = "GLB_Casing_Wall";
  wallMesh.userData.partId = "casingReference";
  group.add(wallMesh);

  // Subtle top/bottom rim rings so the casing ID clearance reads clearly
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.72,
    roughness: 0.35,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const makeRing = (y: number): THREE.Mesh => {
    const geo = new THREE.RingGeometry(innerRadius, outerRadius, 28, 1, phiStart, phiLength);
    const mesh = new THREE.Mesh(geo, ringMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(center.x, y, center.z);
    mesh.userData.partId = "casingReference";
    return mesh;
  };

  group.add(makeRing(center.y + height * 0.5));
  group.add(makeRing(center.y - height * 0.5));

  return group;
}

export function disposeReferenceCasing(group: THREE.Group | null): void {
  if (!group) return;
  disposeObject3D(group);
}

/**
 * Checks whether a mesh should remain solid/unclipped during cutaway mode so
 * internal moving parts (sliding sleeves, gas-lift valves, packer mandrels)
 * stay completely visible when the outer housing is sectioned.
 */
function shouldKeepSolidInCutaway(mesh: THREE.Object3D): boolean {
  let node: THREE.Object3D | null = mesh;
  while (node) {
    if (node.name && INNER_KEEP_SOLID_PATTERN.test(node.name)) return true;
    const glbName = node.userData?.glbPartName;
    if (typeof glbName === "string" && INNER_KEEP_SOLID_PATTERN.test(glbName)) {
      return true;
    }
    node = node.parent;
  }
  return false;
}

function isOuterHousingMesh(mesh: THREE.Object3D): boolean {
  let node: THREE.Object3D | null = mesh;
  while (node) {
    if (node.name && OUTER_HOUSING_PATTERN.test(node.name)) return true;
    const glbName = node.userData?.glbPartName;
    if (typeof glbName === "string" && OUTER_HOUSING_PATTERN.test(glbName)) {
      return true;
    }
    node = node.parent;
  }
  return false;
}

/**
 * Detects whether a model contains explicit inner hero parts that can be
 * revealed while slicing only the outer housing shell.
 */
export function hasDedicatedInnerParts(root: THREE.Object3D): boolean {
  let found = false;
  root.traverse((obj) => {
    if (found) return;
    if ((obj as THREE.Mesh).isMesh && shouldKeepSolidInCutaway(obj)) {
      found = true;
    }
  });
  return found;
}

/**
 * Applies a crisp local clipping plane cutaway (and optional slight outer-housing
 * translucency) by lazily cloning materials into `targetMap`.
 */
export function applyCutawayToObject(
  root: THREE.Object3D,
  plane: THREE.Plane,
  targetMap: Map<THREE.Mesh, CutawayMaterialEntry>
): void {
  const preserveInner = hasDedicatedInnerParts(root);

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.userData?.partId === "casingReference") return;
    if (preserveInner && shouldKeepSolidInCutaway(mesh)) return;
    if (targetMap.has(mesh)) return;

    const isHousing = isOuterHousingMesh(mesh);
    const original = mesh.material;

    const cloneMat = (m: THREE.Material): THREE.Material => {
      const cloned = m.clone();
      cloned.clippingPlanes = [plane];
      cloned.clipShadows = true;
      cloned.side = THREE.DoubleSide;
      if (isHousing) {
        cloned.transparent = true;
        cloned.opacity = 0.78;
      }
      return cloned;
    };

    const clone = Array.isArray(original)
      ? original.map(cloneMat)
      : cloneMat(original);

    targetMap.set(mesh, { original, clone });
    mesh.material = clone;
  });
}

/**
 * Restores all original materials and disposes cloned cutaway materials.
 */
export function restoreCutawayMaterials(
  targetMap: Map<THREE.Mesh, CutawayMaterialEntry>
): void {
  for (const [mesh, entry] of targetMap) {
    mesh.material = entry.original;
    if (Array.isArray(entry.clone)) {
      for (const m of entry.clone) m.dispose();
    } else {
      entry.clone.dispose();
    }
  }
  targetMap.clear();
}
