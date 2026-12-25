import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createModelByKey, type Model3DKey } from "../three/models/registry";
import {
  MODEL_KEY_TO_MANIFEST_ID,
  type EquipmentManifest,
  type EquipmentManifestEntry,
  type LoadedEquipmentModel,
} from "../types/equipmentManifest";
import { attachEquipmentController } from "./equipmentModelController";

const MANIFEST_URL = "/models/equipment_manifest.json";
const SAFE_MODEL_PATH_RE = /^\/models\/[a-z0-9_/-]+\.glb$/i;

const loader = new GLTFLoader();
let manifestPromise: Promise<EquipmentManifest | null> | null = null;
let manifestCache: EquipmentManifest | null = null;
const gltfSceneCache = new Map<string, THREE.Group>();
const gltfInFlight = new Map<string, Promise<THREE.Group | null>>();

/**
 * Security & integrity allowlist: accepts only clean local `/models/*.glb` paths,
 * rejecting traversal (`..`), protocols (`http:`, `https:`, `data:`), or external URLs.
 */
export function isSafeModelPath(modelPath: string | undefined): modelPath is string {
  if (!modelPath || typeof modelPath !== "string") return false;
  if (modelPath.includes("..") || modelPath.includes("\\")) return false;
  return SAFE_MODEL_PATH_RE.test(modelPath);
}

/**
 * Guards against corrupted GLB files with NaN transforms or invalid bounding boxes.
 */
function isSceneTransformValid(scene: THREE.Object3D): boolean {
  try {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    if (box.isEmpty()) return false;
    const coords = [
      box.min.x,
      box.min.y,
      box.min.z,
      box.max.x,
      box.max.y,
      box.max.z,
    ];
    if (!coords.every(Number.isFinite)) return false;
    const size = box.getSize(new THREE.Vector3());
    return size.x > 0 || size.y > 0 || size.z > 0;
  } catch {
    return false;
  }
}

function normalizeId(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/-/g, "_");
}

export function getManifestIdForModelKey(key: Model3DKey): string | null {
  return MODEL_KEY_TO_MANIFEST_ID[key] ?? null;
}

/**
 * Resolves the best matching manifest entry using dynamic manifest-first priority:
 * 1. Exact `(equipmentId, variantId)` match (supports both hyphen and underscore IDs).
 * 2. Direct `modelKey` match.
 * 3. Base `equipmentId` entry (when no conflicting `variantId` is defined).
 * 4. Legacy `MODEL_KEY_TO_MANIFEST_ID` map fallback.
 */
export function resolveManifestEntry(
  manifest: EquipmentManifest | null,
  query: {
    key: Model3DKey | null;
    equipmentId?: string;
    variantId?: string;
  }
): EquipmentManifestEntry | null {
  if (!manifest) return null;
  const eqNorm = normalizeId(query.equipmentId);
  const varNorm = normalizeId(query.variantId);

  if (eqNorm && varNorm) {
    const exact = manifest.equipment.find(
      (e) =>
        isSafeModelPath(e.modelPath) &&
        normalizeId(e.equipmentId) === eqNorm &&
        normalizeId(e.variantId) === varNorm
    );
    if (exact) return exact;
  }

  if (query.key) {
    const byModelKey = manifest.equipment.find(
      (e) => isSafeModelPath(e.modelPath) && e.modelKey === query.key
    );
    if (byModelKey) return byModelKey;
  }

  if (eqNorm) {
    const base = manifest.equipment.find(
      (e) =>
        isSafeModelPath(e.modelPath) &&
        normalizeId(e.equipmentId) === eqNorm &&
        !e.variantId
    );
    if (base) return base;

    const anyEq = manifest.equipment.find(
      (e) => isSafeModelPath(e.modelPath) && normalizeId(e.equipmentId) === eqNorm
    );
    if (anyEq && !varNorm) return anyEq;
  }

  if (query.key) {
    const mappedId = getManifestIdForModelKey(query.key);
    if (mappedId) {
      return (
        manifest.equipment.find(
          (e) => isSafeModelPath(e.modelPath) && e.id === mappedId
        ) ?? null
      );
    }
  }

  return null;
}

export async function loadEquipmentManifest(): Promise<EquipmentManifest | null> {
  if (manifestCache) return manifestCache;
  if (!manifestPromise) {
    manifestPromise = fetch(MANIFEST_URL)
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as EquipmentManifest;
        if (!data || !Array.isArray(data.equipment)) return null;
        manifestCache = data;
        return data;
      })
      .catch(() => null);
  }
  return manifestPromise;
}

export function getManifestEntrySync(
  manifestId: string
): EquipmentManifestEntry | null {
  if (!manifestCache) return null;
  return manifestCache.equipment.find((e) => e.id === manifestId) ?? null;
}

export function hasManifestEntrySync(query: {
  key: Model3DKey | null;
  equipmentId?: string;
  variantId?: string;
}): boolean {
  return Boolean(resolveManifestEntry(manifestCache, query));
}

export async function hasManifestEntryAsync(query: {
  key: Model3DKey | null;
  equipmentId?: string;
  variantId?: string;
}): Promise<boolean> {
  const manifest = await loadEquipmentManifest();
  return Boolean(resolveManifestEntry(manifest, query));
}

async function loadRawGlbScene(modelPath: string): Promise<THREE.Group | null> {
  if (!isSafeModelPath(modelPath)) return null;

  const cached = gltfSceneCache.get(modelPath);
  if (cached) return cached;

  const existing = gltfInFlight.get(modelPath);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    try {
      loader.load(
        modelPath,
        (gltf: GLTF) => {
          gltfInFlight.delete(modelPath);
          if (!gltf?.scene || !isSceneTransformValid(gltf.scene)) {
            resolve(null);
            return;
          }
          gltfSceneCache.set(modelPath, gltf.scene);
          resolve(gltf.scene);
        },
        undefined,
        () => {
          gltfInFlight.delete(modelPath);
          resolve(null);
        }
      );
    } catch {
      gltfInFlight.delete(modelPath);
      resolve(null);
    }
  });

  gltfInFlight.set(modelPath, promise);
  return promise;
}

/**
 * Aligns a model group so its `Snap_Bottom` anchor sits at `targetBottom`
 * (defaults to world origin `(0, 0, 0)`), matching PetroSim Lab's bottom-center
 * convention without modifying internal child anchors.
 */
export function alignBySnapBottom(
  group: THREE.Group,
  targetBottom = new THREE.Vector3(0, 0, 0),
  bottomAnchorName = "Snap_Bottom"
): THREE.Group {
  group.updateMatrixWorld(true);
  const bottomNode = group.getObjectByName(bottomAnchorName);
  if (bottomNode) {
    const worldBottom = bottomNode.getWorldPosition(new THREE.Vector3());
    group.position.add(targetBottom.clone().sub(worldBottom));
  } else {
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    group.position.x += targetBottom.x - center.x;
    group.position.y += targetBottom.y - box.min.y;
    group.position.z += targetBottom.z - center.z;
  }
  group.updateMatrixWorld(true);
  return group;
}

/**
 * Stacks `upper` directly onto `lower` by aligning `upper`'s `Snap_Bottom`
 * anchor to `lower`'s world-space `Snap_Top` anchor.
 */
export function stackEquipmentModels(
  lower: THREE.Group,
  upper: THREE.Group,
  lowerTopAnchor = "Snap_Top",
  upperBottomAnchor = "Snap_Bottom"
): void {
  lower.updateMatrixWorld(true);
  const topNode = lower.getObjectByName(lowerTopAnchor);
  const target = topNode
    ? topNode.getWorldPosition(new THREE.Vector3())
    : (() => {
        const box = new THREE.Box3().setFromObject(lower);
        const center = box.getCenter(new THREE.Vector3());
        return new THREE.Vector3(center.x, box.max.y, center.z);
      })();
  alignBySnapBottom(upper, target, upperBottomAnchor);
}

function wrapGlbForPreview(cloned: THREE.Group, entry: EquipmentManifestEntry): THREE.Group {
  alignBySnapBottom(cloned, new THREE.Vector3(0, 0, 0), entry.anchors.bottom);

  const rawBox = new THREE.Box3().setFromObject(cloned);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);

  const targetEnvelope = 2.6;
  const scaleFactor = maxDim < 1.2 || maxDim > 3.6 ? targetEnvelope / maxDim : 1;
  cloned.scale.multiplyScalar(scaleFactor);
  cloned.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(cloned);
  const center = scaledBox.getCenter(new THREE.Vector3());
  cloned.position.sub(center);

  const manifestSet = new Set(entry.interactiveParts);
  cloned.traverse((obj) => {
    obj.userData.equipmentId = entry.id;
    if (obj.name && manifestSet.has(obj.name)) {
      obj.traverse((child) => {
        child.userData.equipmentId = entry.id;
        child.userData.glbPartName = obj.name;
      });
    }
  });

  const wrapper = new THREE.Group();
  wrapper.name = `glb_${entry.id}`;
  wrapper.add(cloned);
  return wrapper;
}

/**
 * Loads a cached Blender `.glb` directly by manifest ID for simulation scenes
 * (Drilling 3D, Bit Cam, Well Control, Well Completion 3D).
 * Does NOT alter scale or center at Box3; caller positions via `alignBySnapBottom`
 * or custom scene scale.
 */
export async function loadGlbByManifestId(
  manifestId: string
): Promise<LoadedEquipmentModel | null> {
  const manifest = await loadEquipmentManifest();
  const entry = manifest?.equipment.find(
    (e) => e.id === manifestId && isSafeModelPath(e.modelPath)
  );
  if (!entry) return null;

  const rawScene = await loadRawGlbScene(entry.modelPath);
  if (!rawScene) return null;

  const cloned = rawScene.clone(true);
  const wrapper = new THREE.Group();
  wrapper.name = `sim_glb_${entry.id}`;
  wrapper.add(cloned);

  const controller = attachEquipmentController(wrapper, entry.id, entry);
  wrapper.userData.modelSource = "glb";
  return {
    group: wrapper,
    source: "glb",
    manifestEntry: entry,
    controller,
    isFallback: false,
  };
}

/**
 * Strict mode-honest loader for the Equipment Explorer:
 * - `preferredSource === "procedural"` -> ALWAYS returns procedural Code 3D mesh.
 * - `preferredSource === "glb"` -> dynamically resolves from `equipment_manifest.json`
 *   and ONLY falls back to procedural with `isFallback: true` if missing/corrupt.
 */
export async function loadEquipmentModel(
  key: Model3DKey | null,
  variant?: string,
  preferredSource: "glb" | "procedural" = "glb",
  equipmentId?: string
): Promise<LoadedEquipmentModel | null> {
  let fellBackFromGlb = false;

  if (preferredSource === "glb") {
    const manifest = await loadEquipmentManifest();
    const entry = resolveManifestEntry(manifest, {
      key,
      equipmentId,
      variantId: variant,
    });
    if (entry) {
      const rawScene = await loadRawGlbScene(entry.modelPath);
      if (rawScene) {
        const cloned = rawScene.clone(true);
        const wrapper = wrapGlbForPreview(cloned, entry);
        const controller = attachEquipmentController(wrapper, entry.id, entry);
        wrapper.userData.modelSource = "glb";
        return {
          group: wrapper,
          source: "glb",
          manifestEntry: entry,
          controller,
          isFallback: false,
        };
      }
    }
    fellBackFromGlb = true;
  }

  if (!key) return null;
  const procedural = createModelByKey(key, variant);
  if (!procedural) return null;
  const controller = attachEquipmentController(procedural, key, null);
  procedural.userData.modelSource = "procedural";
  return {
    group: procedural,
    source: "procedural",
    manifestEntry: null,
    controller,
    isFallback: fellBackFromGlb,
  };
}

/**
 * Releases cached GLTF templates from memory. Call only on full app teardown.
 */
export function disposeGlbLoaderCache(): void {
  for (const scene of gltfSceneCache.values()) {
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && typeof mesh.geometry.dispose === "function") {
        mesh.geometry.dispose();
      }
      const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
      if (Array.isArray(mat)) {
        for (const m of mat) m.dispose();
      } else if (mat) {
        mat.dispose();
      }
    });
  }
  gltfSceneCache.clear();
  gltfInFlight.clear();
  manifestCache = null;
  manifestPromise = null;
}
