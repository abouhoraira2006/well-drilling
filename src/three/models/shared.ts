import * as THREE from "three";

export const FLOOR_Y = 4.2;
export const MAST_HEIGHT = 15.8;

export interface RigMaterials {
  galvSteel: THREE.MeshStandardMaterial;
  steelGrey: THREE.MeshStandardMaterial;
  darkDeck: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  safetyOrange: THREE.MeshStandardMaterial;
  safetyRed: THREE.MeshStandardMaterial;
  industrialBlue: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshBasicMaterial;
  wireMat: THREE.MeshStandardMaterial;
  hoseMat: THREE.MeshStandardMaterial;
}

export function createRigMaterials(): RigMaterials {
  return {
    galvSteel: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.72,
      roughness: 0.28,
    }),
    steelGrey: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.75,
      roughness: 0.3,
    }),
    darkDeck: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.55,
      roughness: 0.48,
    }),
    safetyYellow: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.35,
      roughness: 0.28,
    }),
    safetyOrange: new THREE.MeshStandardMaterial({
      color: 0xea580c,
      metalness: 0.35,
      roughness: 0.32,
    }),
    safetyRed: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.4,
      roughness: 0.3,
    }),
    industrialBlue: new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.45,
      roughness: 0.32,
    }),
    windowGlow: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    wireMat: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.2,
    }),
    hoseMat: new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.35,
      metalness: 0.4,
    }),
  };
}

export function tagEquipment(obj: THREE.Object3D, id: string): void {
  obj.userData.equipmentId = id;
  obj.traverse((child) => {
    child.userData.equipmentId = id;
  });
}
