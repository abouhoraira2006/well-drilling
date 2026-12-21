import * as THREE from "three";
import {
  buildSlipProfile,
  createCompletionMaterials,
  createRevolvedBody,
  createSegmentedRing,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
  type ProfilePoint,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — permanent_packer
 * Configuration: representative hydraulically set, sealbore-style permanent production packer, set state in casing; no retrievable release.
 * Geometry: central mandrel, hydraulic setting piston, upper/lower cones with opposing slips, 3-element elastomer stack, anti-extrusion rings, upper sealbore/locator.
 * Dimensions (representative): 1180 mm length; body OD 148; bore 62; connections 128 x 70; casing reference ID 158; sealbore ID 95.
 * Interfaces: threaded upper/lower connections, polished upper sealbore with locator shoulder; partial cutaway exposes bore and casing contact.
 * State/confidence: static set/anchored; representative educational model (no manufacturer drawing used).
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createPermanentPacker(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.permanent_packer.referenceDimensions;
  const root = new THREE.Group();

  const casingIdR = (dims.referenceCasingId ?? 158) / 2;
  const casingOuterR = casingIdR + 12;
  const contactR = casingIdR - 0.5;
  const boreR = dims.throughBoreId / 2;
  const mandrelOuterR = 46;
  const connectionR = dims.connectionOd / 2;
  const len = dims.overallLength;
  const cut = (cap: THREE.Material, segments = 36) => cutawayOptions(cap, segments);

  // 1) Casing reference ring (partial cutaway aligned with tool window)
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
  tagCompletionPart(casingReference, "permanent_packer", "casingReference");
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
    cut(mats.machined, 30)
  );
  tagCompletionPart(lowerThreadedConnection, "permanent_packer", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  // 3) Central mandrel with through bore
  const centralMandrel = createRevolvedBody(
    [
      [boreR, 70],
      [mandrelOuterR, 70],
      [mandrelOuterR, 892],
      [boreR, 892],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(centralMandrel, "permanent_packer", "centralMandrel");
  root.add(centralMandrel);

  // 4) Hydraulic setting piston sleeve
  const settingPiston = createRevolvedBody(
    [
      [mandrelOuterR + 1, 298],
      [56, 298],
      [56, 336],
      [70, 348],
      [70, 372],
      [60, 384],
      [mandrelOuterR + 1, 384],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(settingPiston, "permanent_packer", "settingPiston");
  root.add(settingPiston);

  // 5) Opposing slips and cones
  const lowerSlipProfile: ProfilePoint[] = buildSlipProfile(
    150,
    214,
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
  tagCompletionPart(lowerSlips, "permanent_packer", "lowerSlips");
  root.add(lowerSlips);

  const lowerCone = createRevolvedBody(
    [
      [mandrelOuterR + 1, 214],
      [66, 214],
      [50, 294],
      [mandrelOuterR + 1, 294],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(lowerCone, "permanent_packer", "lowerCone");
  root.add(lowerCone);

  // 6) Three-element elastomer packing stack with spacer rings
  const packingElements = new THREE.Group();
  const elementBands: Array<[number, number]> = [
    [424, 488],
    [514, 578],
    [604, 668],
  ];
  for (const [y0, y1] of elementBands) {
    packingElements.add(
      createRevolvedBody(
        [
          [mandrelOuterR + 1, y0],
          [contactR - 4, y0],
          [contactR, y0 + 12],
          [contactR, y1 - 12],
          [contactR - 4, y1],
          [mandrelOuterR + 1, y1],
        ],
        mats.elastomer,
        cut(mats.elastomer, 30)
      )
    );
  }
  for (const [y0, y1] of [
    [488, 514],
    [578, 604],
  ]) {
    packingElements.add(
      createRevolvedBody(
        [
          [mandrelOuterR + 1, y0],
          [contactR - 4, y0],
          [contactR - 4, y1],
          [mandrelOuterR + 1, y1],
        ],
        mats.steelGrey,
        cut(mats.galvSteel, 28)
      )
    );
  }
  tagCompletionPart(packingElements, "permanent_packer", "packingElements");
  root.add(packingElements);

  // 7) Anti-extrusion backup rings above and below element stack
  const antiExtrusionRings = new THREE.Group();
  antiExtrusionRings.add(
    createRevolvedBody(
      [
        [mandrelOuterR + 1, 390],
        [contactR - 6, 390],
        [contactR, 414],
        [contactR, 424],
        [mandrelOuterR + 1, 424],
      ],
      mats.machined,
      cut(mats.machined, 30)
    ),
    createRevolvedBody(
      [
        [mandrelOuterR + 1, 668],
        [contactR, 668],
        [contactR, 678],
        [contactR - 6, 702],
        [mandrelOuterR + 1, 702],
      ],
      mats.machined,
      cut(mats.machined, 30)
    )
  );
  tagCompletionPart(antiExtrusionRings, "permanent_packer", "antiExtrusionRings");
  root.add(antiExtrusionRings);

  const upperCone = createRevolvedBody(
    [
      [mandrelOuterR + 1, 702],
      [50, 702],
      [66, 782],
      [mandrelOuterR + 1, 782],
    ],
    mats.steelGrey,
    cut(mats.galvSteel, 30)
  );
  tagCompletionPart(upperCone, "permanent_packer", "upperCone");
  root.add(upperCone);

  const upperSlipProfile: ProfilePoint[] = buildSlipProfile(
    782,
    846,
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
  tagCompletionPart(upperSlips, "permanent_packer", "upperSlips");
  root.add(upperSlips);

  // 8) Upper sealbore/locator interface (polished sleeve + internal locator shoulder)
  const sealBoreR = 47.5;
  const upperSealBore = new THREE.Group();
  upperSealBore.add(
    createRevolvedBody(
      [
        [mandrelOuterR + 1, 892],
        [connectionR, 892],
        [connectionR, 922],
        [sealBoreR, 922],
        [sealBoreR, 910],
        [mandrelOuterR + 1, 910],
      ],
      mats.steelGrey,
      cut(mats.machined, 30)
    ),
    createRevolvedBody(
      [
        [sealBoreR, 922],
        [57, 922],
        [57, 1090],
        [sealBoreR, 1090],
      ],
      mats.machined,
      cut(mats.machined, 30)
    )
  );
  tagCompletionPart(upperSealBore, "permanent_packer", "upperSealBore");
  root.add(upperSealBore);

  // 9) Upper threaded connection
  const upperThreadedConnection = createRevolvedBody(
    [
      [sealBoreR, 1090],
      [connectionR, 1090],
      [connectionR, 1104],
      [connectionR - 3, 1108],
      [connectionR - 3, 1162],
      [connectionR, 1166],
      [connectionR, len],
      [sealBoreR, len],
    ],
    mats.steelGrey,
    cut(mats.machined, 30)
  );
  tagCompletionPart(upperThreadedConnection, "permanent_packer", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
