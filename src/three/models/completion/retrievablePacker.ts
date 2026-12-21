import * as THREE from "three";
import {
  buildSlipProfile,
  createCompletionMaterials,
  createRevolvedBody,
  createSegmentedRing,
  cutawayOptions,
  cylinderBetween,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
  type ProfilePoint,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — retrievable_packer
 * Configuration: representative hydraulic-set retrievable production packer with straight-pull shear release; J-slot/drag blocks excluded.
 * Geometry: through-bore mandrel, hydraulic setting piston/port, bypass sleeve/ports, opposing cones/slips, 2-element pack, backup rings, shear ring/pins.
 * Dimensions (representative): 1240 mm length; body OD 146; bore 62; connections 128 x 70; casing reference ID 158.
 * Interfaces: threaded upper/lower connections, internal hydraulic setting communication, shear-release interface and bypass/equalization ports.
 * State/confidence: static set state; release/bypass indicated but not simulated; representative educational model (no manufacturer drawing).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createRetrievablePacker(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.retrievable_packer.referenceDimensions;
  const root = new THREE.Group();

  const casingIdR = (dims.referenceCasingId ?? 158) / 2;
  const casingOuterR = casingIdR + 12;
  const contactR = casingIdR - 0.5;
  const boreR = dims.throughBoreId / 2;
  const mandrelOuterR = 46;
  const sleeveOuterR = 54;
  const connectionR = dims.connectionOd / 2;
  const len = dims.overallLength;
  const cut = (cap: THREE.Material, segments = 34) => cutawayOptions(cap, segments);

  // 1) Casing reference
  const casingReference = createRevolvedBody(
    [
      [casingIdR, -20],
      [casingOuterR, -20],
      [casingOuterR, len + 20],
      [casingIdR, len + 20],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 40)
  );
  tagCompletionPart(casingReference, "retrievable_packer", "casingReference");
  root.add(casingReference);

  // 2) Lower threaded connection
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 16],
      [connectionR - 3, 20],
      [connectionR - 3, 52],
      [connectionR, 56],
      [connectionR, 70],
      [boreR, 70],
    ],
    mats.steelGrey,
    cut(mats.machined, 28)
  );
  tagCompletionPart(lowerThreadedConnection, "retrievable_packer", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  // 3) Through-bore mandrel with stepped upper neck
  const throughBoreMandrel = createRevolvedBody(
    [
      [boreR, 70],
      [mandrelOuterR, 70],
      [mandrelOuterR, 960],
      [sleeveOuterR, 960],
      [sleeveOuterR, len - 70],
      [boreR, len - 70],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(throughBoreMandrel, "retrievable_packer", "throughBoreMandrel");
  root.add(throughBoreMandrel);

  // 4) Lower slips & cone
  const lowerSlipProfile: ProfilePoint[] = buildSlipProfile(
    120,
    184,
    68,
    66.5,
    contactR,
    4
  );
  const lowerSlips = createSegmentedRing(lowerSlipProfile, mats.carbide, {
    count: 8,
    segments: 6,
    capMaterial: mats.carbide,
  });
  tagCompletionPart(lowerSlips, "retrievable_packer", "lowerSlips");
  root.add(lowerSlips);

  const lowerCone = createRevolvedBody(
    [
      [mandrelOuterR + 1, 184],
      [66, 184],
      [50, 264],
      [mandrelOuterR + 1, 264],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 28)
  );
  tagCompletionPart(lowerCone, "retrievable_packer", "lowerCone");
  root.add(lowerCone);

  // 5) Hydraulic setting piston with small bore-to-piston setting port
  const settingPiston = new THREE.Group();
  settingPiston.add(
    createRevolvedBody(
      [
        [mandrelOuterR + 1, 270],
        [56, 270],
        [56, 300],
        [70, 316],
        [70, 340],
        [58, 348],
        [mandrelOuterR + 1, 348],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 28)
    )
  );
  {
    const a = THREE.MathUtils.degToRad(150);
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    settingPiston.add(
      cylinderBetween(
        new THREE.Vector3(sin * 42, 308, cos * 42),
        new THREE.Vector3(sin * 71, 308, cos * 71),
        4,
        mats.boreDark,
        10
      )
    );
  }
  tagCompletionPart(settingPiston, "retrievable_packer", "settingPiston");
  root.add(settingPiston);

  // 6) Bypass / equalization sleeve with radial ports above and below element stack
  const equalizationBypass = new THREE.Group();
  equalizationBypass.add(
    createRevolvedBody(
      [
        [mandrelOuterR + 1, 352],
        [sleeveOuterR, 352],
        [sleeveOuterR, 730],
        [mandrelOuterR + 1, 730],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 28)
    )
  );
  for (const py of [372, 710]) {
    for (const deg of [125, 175, 225, 275, 325]) {
      const a = THREE.MathUtils.degToRad(deg);
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      equalizationBypass.add(
        cylinderBetween(
          new THREE.Vector3(sin * 44, py, cos * 44),
          new THREE.Vector3(sin * 55.6, py, cos * 55.6),
          4.2,
          mats.boreDark,
          10
        )
      );
    }
  }
  tagCompletionPart(equalizationBypass, "retrievable_packer", "equalizationBypass");
  root.add(equalizationBypass);

  // 7) Backup rings + 2-element elastomer packing stack
  const backupRings = new THREE.Group();
  backupRings.add(
    createRevolvedBody(
      [
        [sleeveOuterR, 388],
        [contactR - 6, 388],
        [contactR, 404],
        [contactR, 424],
        [sleeveOuterR, 424],
      ],
      mats.machined,
      cut(mats.machined, 28)
    ),
    createRevolvedBody(
      [
        [sleeveOuterR, 594],
        [contactR, 594],
        [contactR, 610],
        [contactR - 6, 626],
        [sleeveOuterR, 626],
      ],
      mats.machined,
      cut(mats.machined, 28)
    )
  );
  tagCompletionPart(backupRings, "retrievable_packer", "backupRings");
  root.add(backupRings);

  const packingElements = new THREE.Group();
  for (const [y0, y1] of [
    [424, 498],
    [520, 594],
  ]) {
    packingElements.add(
      createRevolvedBody(
        [
          [sleeveOuterR, y0],
          [contactR - 4, y0],
          [contactR, y0 + 14],
          [contactR, y1 - 14],
          [contactR - 4, y1],
          [sleeveOuterR, y1],
        ],
        mats.elastomer,
        cut(mats.elastomer, 28)
      )
    );
  }
  packingElements.add(
    createRevolvedBody(
      [
        [sleeveOuterR, 498],
        [contactR - 5, 498],
        [contactR - 5, 520],
        [sleeveOuterR, 520],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 26)
    )
  );
  tagCompletionPart(packingElements, "retrievable_packer", "packingElements");
  root.add(packingElements);

  // 8) Upper cone & slips
  const upperCone = createRevolvedBody(
    [
      [sleeveOuterR, 730],
      [50, 730],
      [66, 810],
      [sleeveOuterR, 810],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 28)
  );
  tagCompletionPart(upperCone, "retrievable_packer", "upperCone");
  root.add(upperCone);

  const upperSlipProfile: ProfilePoint[] = buildSlipProfile(
    810,
    874,
    66.5,
    68,
    contactR,
    4
  );
  const upperSlips = createSegmentedRing(upperSlipProfile, mats.carbide, {
    count: 8,
    segments: 6,
    capMaterial: mats.carbide,
  });
  tagCompletionPart(upperSlips, "retrievable_packer", "upperSlips");
  root.add(upperSlips);

  // 9) Straight-pull shear-release ring and shear pins
  const shearReleaseRing = createRevolvedBody(
    [
      [sleeveOuterR, 960],
      [62, 960],
      [62, 1020],
      [sleeveOuterR, 1020],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 28)
  );
  tagCompletionPart(shearReleaseRing, "retrievable_packer", "shearReleaseRing");
  root.add(shearReleaseRing);

  const shearPins = new THREE.Group();
  for (const deg of [95, 135, 175, 215, 255, 295, 335, 15]) {
    const a = THREE.MathUtils.degToRad(deg);
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 4.5, 18, 10),
      mats.machined
    );
    pin.position.set(Math.sin(a) * 63, 990, Math.cos(a) * 63);
    pin.rotation.y = a;
    pin.rotation.x = Math.PI / 2;
    shearPins.add(pin);
  }
  tagCompletionPart(shearPins, "retrievable_packer", "shearPins");
  root.add(shearPins);

  // 10) Upper threaded connection
  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - 70],
      [connectionR, len - 70],
      [connectionR, len - 56],
      [connectionR - 3, len - 52],
      [connectionR - 3, len - 8],
      [connectionR, len - 4],
      [connectionR, len],
      [boreR, len],
    ],
    mats.steelGrey,
    cut(mats.machined, 28)
  );
  tagCompletionPart(upperThreadedConnection, "retrievable_packer", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
