/**
 * materials.ts — Pooled Low-Poly Completion Materials
 * ---------------------------------------------------
 * Shared pooled material set for the 3D Well Completion assembly viewport.
 * All meshes built by the completion scene reuse these instances so the whole
 * scene stays within a ~2k-3.5k triangle budget at 60 FPS.
 */
import * as THREE from "three";

export interface PooledMaterials {
  steelLight: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  machined: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  elastomer: THREE.MeshLambertMaterial;
  elastomerSet: THREE.MeshStandardMaterial;
  safetyRed: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  infoCyan: THREE.MeshStandardMaterial;
  goldAccent: THREE.MeshStandardMaterial;
  boreDark: THREE.MeshLambertMaterial;
  cement: THREE.MeshLambertMaterial;
  casingSteel: THREE.MeshStandardMaterial;
  strataUpper: THREE.MeshLambertMaterial;
  strataTrias: THREE.MeshLambertMaterial;
  strataOrdovician: THREE.MeshLambertMaterial;
  strataReservoir: THREE.MeshLambertMaterial;
  openHoleWall: THREE.MeshLambertMaterial;
  perfTunnel: THREE.MeshStandardMaterial;
  flowOil: THREE.MeshBasicMaterial;
  flowGas: THREE.MeshBasicMaterial;
}

export function createPooledMaterials(): PooledMaterials {
  return {
    steelLight: new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.75, roughness: 0.28 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x526070, metalness: 0.78, roughness: 0.34 }),
    machined: new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.85, roughness: 0.2 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc87941, metalness: 0.72, roughness: 0.32 }),
    elastomer: new THREE.MeshLambertMaterial({ color: 0x27272a }),
    elastomerSet: new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x14532d,
      emissiveIntensity: 0.35,
      metalness: 0.15,
      roughness: 0.75,
    }),
    safetyRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.35, roughness: 0.35 }),
    safetyYellow: new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.35, roughness: 0.3 }),
    infoCyan: new THREE.MeshStandardMaterial({ color: 0x06b6d4, metalness: 0.45, roughness: 0.35 }),
    goldAccent: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.32 }),
    boreDark: new THREE.MeshLambertMaterial({ color: 0x0f172a }),
    cement: new THREE.MeshLambertMaterial({
      color: 0x7a828e,
      side: THREE.DoubleSide,
    }),
    casingSteel: new THREE.MeshStandardMaterial({
      color: 0x7c8a99,
      metalness: 0.74,
      roughness: 0.34,
      side: THREE.DoubleSide,
    }),
    strataUpper: new THREE.MeshLambertMaterial({
      color: 0x6b5842,
      side: THREE.DoubleSide,
    }),
    strataTrias: new THREE.MeshLambertMaterial({
      color: 0x3b4956,
      side: THREE.DoubleSide,
    }),
    strataOrdovician: new THREE.MeshLambertMaterial({
      color: 0x36322f,
      side: THREE.DoubleSide,
    }),
    strataReservoir: new THREE.MeshLambertMaterial({
      color: 0xb45309,
      emissive: 0x451a03,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    }),
    openHoleWall: new THREE.MeshLambertMaterial({
      color: 0x78553a,
      side: THREE.DoubleSide,
    }),
    perfTunnel: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.45,
      metalness: 0.2,
      roughness: 0.5,
    }),
    flowOil: new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.78 }),
    flowGas: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 }),
  };
}
