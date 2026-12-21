import * as THREE from "three";
import {
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";

/*
 * Model Definition Card — production_tubing
 * Configuration: representative EUE (External Upset End) threaded production tubing with upset pin/box coupling, partial cutaway.
 * Geometry: tubing body, EUE lower box coupling collar, upper upset pin with external thread profile, wall thickness exposed in cutaway, through bore.
 * Dimensions (representative API nominal OD variants, bodyLen 720 mm):
 *   - 2-3/8" (60.3 mm OD): bore 51.0, upset OD 65.9, wall 4.65 mm, connLen 80, overallLength 880
 *   - 2-7/8" (73.0 mm OD): bore 62.0, upset OD 78.6, wall 5.51 mm, connLen 85, overallLength 890
 *   - 3-1/2" (88.9 mm OD): bore 76.0, upset OD 95.3, wall 6.45 mm, connLen 90, overallLength 900
 *   - 4-1/2" (114.3 mm OD): bore 100.3, upset OD 120.7, wall 7.01 mm, connLen 100, overallLength 920
 * Interfaces: threaded EUE pin/box connections; partial cutaway reveals wall thickness and through bore.
 * State/confidence: static representative tubing joint; representative educational model (no manufacturer drawing or collapse/burst rating claimed).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export interface TubingVariant {
  nominalOd: string;
  bodyOd: number;
  boreId: number;
  upsetOd: number;
  couplingOd: number;
  wallThickness: number;
  connectionLength: number;
  overallLength: number;
}

const BODY_LENGTH_MM = 720;

export const TUBING_VARIANTS: Record<string, TubingVariant> = {
  '2-3/8"': {
    nominalOd: '2-3/8"',
    bodyOd: 60.3,
    boreId: 51.0,
    upsetOd: 65.9,
    couplingOd: 77.8,
    wallThickness: 4.65,
    connectionLength: 80,
    overallLength: BODY_LENGTH_MM + 160,
  },
  '2-7/8"': {
    nominalOd: '2-7/8"',
    bodyOd: 73.0,
    boreId: 62.0,
    upsetOd: 78.6,
    couplingOd: 93.2,
    wallThickness: 5.51,
    connectionLength: 85,
    overallLength: BODY_LENGTH_MM + 170,
  },
  '3-1/2"': {
    nominalOd: '3-1/2"',
    bodyOd: 88.9,
    boreId: 76.0,
    upsetOd: 95.3,
    couplingOd: 114.3,
    wallThickness: 6.45,
    connectionLength: 90,
    overallLength: BODY_LENGTH_MM + 180,
  },
  '4-1/2"': {
    nominalOd: '4-1/2"',
    bodyOd: 114.3,
    boreId: 100.3,
    upsetOd: 120.7,
    couplingOd: 141.3,
    wallThickness: 7.01,
    connectionLength: 100,
    overallLength: BODY_LENGTH_MM + 200,
  },
};

export function createProductionTubing(variantKey: string = '2-7/8"'): THREE.Group {
  const variant = TUBING_VARIANTS[variantKey] ?? TUBING_VARIANTS['2-7/8"'];
  const mats = createCompletionMaterials();
  const root = new THREE.Group();

  const bodyOdR = variant.bodyOd / 2;
  const boreR = variant.boreId / 2;
  const upsetOdR = variant.upsetOd / 2;
  const couplingOdR = variant.couplingOd / 2;
  const connLen = variant.connectionLength;
  const bodyLen = BODY_LENGTH_MM;
  const totalLen = bodyLen + 2 * connLen;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Lower EUE box coupling collar (female end)
  const lowerBox = createRevolvedBody(
    [
      [boreR, 0],
      [couplingOdR - 2, 0],
      [couplingOdR, 5],
      [couplingOdR, connLen - 6],
      [couplingOdR - 2, connLen],
      [upsetOdR, connLen],
      [boreR, connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 32)
  );
  tagCompletionPart(lowerBox, "production_tubing", "lowerBoxConnection");
  root.add(lowerBox);

  // 2) Tubing body with partial cutaway revealing wall thickness and through-bore
  const tubingBody = createRevolvedBody(
    [
      [boreR, connLen],
      [upsetOdR, connLen],
      [bodyOdR, connLen + 22],
      [bodyOdR, connLen + bodyLen - 22],
      [upsetOdR, connLen + bodyLen],
      [boreR, connLen + bodyLen],
    ],
    mats.steelGrey,
    cut(mats.machined, 32)
  );
  tagCompletionPart(tubingBody, "production_tubing", "tubingBody");
  root.add(tubingBody);

  // 3) Upper EUE upset pin connection (male end)
  const pinStart = connLen + bodyLen;
  const threadStart = pinStart + 18;
  const upperPin = createRevolvedBody(
    [
      [boreR, pinStart],
      [upsetOdR, pinStart],
      [upsetOdR, threadStart],
      [upsetOdR - 1.2, threadStart + 4],
      [upsetOdR - 1.8, totalLen - 3],
      [boreR + 1.2, totalLen],
      [boreR, totalLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 32)
  );
  tagCompletionPart(upperPin, "production_tubing", "upperPinConnection");
  root.add(upperPin);

  // 4) External threaded profile rings on upper upset pin
  const threadProfile = new THREE.Group();
  const threadCount = 9;
  const pitch = (totalLen - 8 - threadStart) / threadCount;
  for (let i = 0; i < threadCount; i++) {
    const y = threadStart + 4 + i * pitch;
    const taper = (i / threadCount) * 0.6;
    const rInner = upsetOdR - 1.6 - taper;
    const rOuter = upsetOdR - 0.1 - taper;
    const threadRing = createRevolvedBody(
      [
        [rInner, y],
        [rOuter, y + pitch * 0.3],
        [rInner, y + pitch * 0.65],
      ],
      mats.machined,
      cut(mats.machined, 28)
    );
    threadProfile.add(threadRing);
  }
  tagCompletionPart(threadProfile, "production_tubing", "threadedProfile");
  root.add(threadProfile);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
