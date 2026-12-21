import * as THREE from "three";
import {
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — landing_nipple
 * Configuration: representative landing nipple with one illustrative lock profile (single profile only; X+R superimposed or OEM profiles excluded); partial cutaway.
 * Geometry: hollow tubing body, polished honed seal bore sleeve, single-point representative lock-profile ring with grooves, internal landing shoulder, threaded upper/lower connections.
 * Dimensions (representative): 560 mm length; body OD 146; through bore 76; connections 154 x 70; casing reference ID 178; seal bore and profile contours illustrative only.
 * Interfaces: upper/lower threaded tubing connections; honed seal bore for service-tool seals; landing shoulder and lock profile for locating/landing accessories.
 * State/confidence: static, empty bore (no tool landed); representative educational model (no universal wireline lock profile, seal-bore tolerance, or pressure/temperature/material rating claimed).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root); unused palette materials disposed by finalizeCompletionMaterials.
 */

export function createLandingNipple(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.landing_nipple.referenceDimensions;
  const root = new THREE.Group();
  const len = dims.overallLength;
  const boreR = dims.throughBoreId / 2;
  const bodyR = dims.bodyOd / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const sealBoreR = boreR + 5;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Hollow tubing body
  const tubingBody = createRevolvedBody(
    [
      [sealBoreR, connLen],
      [bodyR, connLen],
      [bodyR, len - connLen],
      [sealBoreR, len - connLen],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 40)
  );
  tagCompletionPart(tubingBody, "landing_nipple", "tubingBody");
  root.add(tubingBody);

  // 2) Honed seal bore sleeve (bright machined finish, lower-mid bore)
  const honedSealBore = createRevolvedBody(
    [
      [boreR + 1.5, 132],
      [sealBoreR, 132],
      [sealBoreR, 394],
      [boreR + 1.5, 394],
    ],
    mats.machined,
    cut(mats.machined, 36)
  );
  tagCompletionPart(honedSealBore, "landing_nipple", "honedSealBore");
  root.add(honedSealBore);

  // 3) Landing shoulder (no-go shoulder ring protruding into the bore)
  const landingShoulder = createRevolvedBody(
    [
      [boreR - 3, 394],
      [sealBoreR, 394],
      [sealBoreR + 0.5, 406],
      [sealBoreR + 0.5, 420],
      [boreR - 3, 420],
    ],
    mats.galvSteel,
    cut(mats.machined, 36)
  );
  tagCompletionPart(landingShoulder, "landing_nipple", "landingShoulder");
  root.add(landingShoulder);

  // 4) Single representative lock profile (groove/land contour, not X+R superimposed)
  const lockProfile = createRevolvedBody(
    [
      [sealBoreR, 424],
      [boreR + 2, 432],
      [boreR + 2, 442],
      [boreR + 9, 450],
      [boreR + 9, 462],
      [boreR + 2, 470],
      [boreR + 2, 480],
      [boreR + 7, 488],
      [boreR + 7, 498],
      [sealBoreR, 506],
    ],
    mats.carbide,
    cut(mats.machined, 36)
  );
  tagCompletionPart(lockProfile, "landing_nipple", "lockProfile");
  root.add(lockProfile);

  // 5) Lower and upper threaded connections
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 16],
      [connectionR - 3, 22],
      [connectionR - 3, 52],
      [connectionR, 58],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(lowerThreadedConnection, "landing_nipple", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 58],
      [connectionR - 3, len - 52],
      [connectionR - 3, len - 22],
      [connectionR, len - 16],
      [connectionR, len],
      [boreR, len],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "landing_nipple", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}

/*
 * Model Definition Card — mule_shoe
 * Configuration: representative mule shoe lower-tubing wireline re-entry guide with a beveled lead-in nose; partial cutaway.
 * Geometry: hollow guide body tube, bright machined beveled lead-in nose ring, upper threaded tubing connection; guide bore aligns with tubing bore.
 * Dimensions (representative): 340 mm length; body OD 146; through bore 76; connections 154 x 70; casing reference ID 178; bevel lead-in is illustrative (not a fixed 45-degree angle).
 * Interfaces: upper threaded tubing connection; beveled lower nose leads wireline tools and completion accessories back into the tubing bore on re-entry.
 * State/confidence: static, empty bore; representative educational model (no manufacturer profile, bevel angle, or pressure/temperature/material rating claimed).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root); unused palette materials disposed by finalizeCompletionMaterials.
 */
export function createMuleShoe(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.mule_shoe.referenceDimensions;
  const root = new THREE.Group();
  const len = dims.overallLength;
  const boreR = dims.throughBoreId / 2;
  const bodyR = dims.bodyOd / 2;
  const connectionR = dims.connectionOd / 2;
  const connLen = dims.connectionLength;
  const bodyEnd = len - connLen;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Straight guide body tube
  const guideBody = createRevolvedBody(
    [
      [boreR, 68],
      [bodyR, 68],
      [bodyR, bodyEnd],
      [boreR, bodyEnd],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 38)
  );
  tagCompletionPart(guideBody, "mule_shoe", "guideBody");
  root.add(guideBody);

  // 2) Beveled lead-in nose ring (representative lead-in taper, bright machined contrast)
  const inletLip = boreR + 11;
  const leadInHeight = 70;
  const beveledLeadIn = createRevolvedBody(
    [
      [boreR, 0],
      [inletLip, 0],
      [inletLip + 6, 12],
      [bodyR, leadInHeight],
      [boreR, leadInHeight],
    ],
    mats.machined,
    cut(mats.machined, 36)
  );
  tagCompletionPart(beveledLeadIn, "mule_shoe", "beveledLeadIn");
  root.add(beveledLeadIn);

  // 3) Upper threaded tubing connection
  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, bodyEnd],
      [connectionR, bodyEnd],
      [connectionR, len - 52],
      [connectionR - 3, len - 46],
      [connectionR - 3, len - 22],
      [connectionR, len - 16],
      [connectionR, len],
      [boreR, len],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "mule_shoe", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
