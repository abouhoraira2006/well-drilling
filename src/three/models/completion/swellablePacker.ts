import * as THREE from "three";
import {
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
  type ProfilePoint,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — swellable_packer
 * Configuration: representative passive oil-swellable open-hole packer in expanded contact state; no hydraulic inflation ports or control lines.
 * Geometry: base pipe, bonded expanded elastomer sleeve, upper/lower end retainers, threaded connections, irregular open-hole wall reference (cutaway).
 * Dimensions (representative): 900 mm length; body OD 124 unexpanded; bore 80; connections 118 x 70; open-hole reference ID 152.
 * Interfaces: upper/lower threaded connections; bonded sleeve contacts irregular open-hole wall in the expanded state.
 * State/confidence: static expanded-contact state; unexpanded clearance shown in matching 2D schematic; representative educational model.
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createSwellablePacker(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.swellable_packer.referenceDimensions;
  const root = new THREE.Group();

  const holeIdR = (dims.referenceOpenHoleId ?? 152) / 2;
  const holeOuterR = holeIdR + 14;
  const pipeOuterR = 52;
  const boreR = dims.throughBoreId / 2;
  const connectionR = dims.connectionOd / 2;
  const len = dims.overallLength;
  const connLen = dims.connectionLength;
  const cut = (cap: THREE.Material, segments = 32) => cutawayOptions(cap, segments);

  // 1) Irregular open-hole reference wall (partial cutaway aligned with tool)
  const openProfile: ProfilePoint[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = -20 + (len + 40) * t;
    const r =
      holeIdR +
      0.35 +
      1.55 * Math.sin(i * 1.15) +
      0.55 * Math.cos(i * 0.62);
    openProfile.push([r, y]);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const y = -20 + (len + 40) * t;
    openProfile.push([holeOuterR, y]);
  }
  const openHoleReference = createRevolvedBody(openProfile, mats.darkDeck, {
    ...cut(mats.steelGrey, 40),
    capMaterial: mats.steelGrey,
  });
  tagCompletionPart(openHoleReference, "swellable_packer", "openHoleReference");
  root.add(openHoleReference);

  // 2) Lower threaded connection
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR, 0],
      [connectionR, 16],
      [connectionR - 3, 20],
      [connectionR - 3, 50],
      [connectionR, 54],
      [connectionR, connLen],
      [boreR, connLen],
    ],
    mats.steelGrey,
    cut(mats.machined, 28)
  );
  tagCompletionPart(lowerThreadedConnection, "swellable_packer", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  // 3) Base pipe
  const basePipe = createRevolvedBody(
    [
      [boreR, connLen],
      [pipeOuterR, connLen],
      [pipeOuterR, len - connLen],
      [boreR, len - connLen],
    ],
    mats.machined,
    cut(mats.machined, 30)
  );
  tagCompletionPart(basePipe, "swellable_packer", "basePipe");
  root.add(basePipe);

  // 4) Upper threaded connection
  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 54],
      [connectionR - 3, len - 50],
      [connectionR - 3, len - 20],
      [connectionR, len - 16],
      [connectionR, len],
      [boreR, len],
    ],
    mats.steelGrey,
    cut(mats.machined, 28)
  );
  tagCompletionPart(upperThreadedConnection, "swellable_packer", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  // 5) End retainers
  const endRetainers = new THREE.Group();
  endRetainers.add(
    createRevolvedBody(
      [
        [pipeOuterR + 1, 200],
        [64, 200],
        [64, 228],
        [62, 240],
        [pipeOuterR + 1, 240],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 28)
    ),
    createRevolvedBody(
      [
        [pipeOuterR + 1, 660],
        [62, 660],
        [64, 672],
        [64, 700],
        [pipeOuterR + 1, 700],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 28)
    )
  );
  tagCompletionPart(endRetainers, "swellable_packer", "endRetainers");
  root.add(endRetainers);

  // 6) Bonded elastomer sleeve in expanded contact with open-hole wall
  const expandedR = holeIdR - 0.3;
  const elastomerSleeve = createRevolvedBody(
    [
      [pipeOuterR + 1, 240],
      [expandedR - 6, 240],
      [expandedR - 1, 272],
      [expandedR, 330],
      [expandedR, 570],
      [expandedR - 1, 628],
      [expandedR - 6, 660],
      [pipeOuterR + 1, 660],
    ],
    mats.elastomer,
    cut(mats.elastomer, 32)
  );
  tagCompletionPart(elastomerSleeve, "swellable_packer", "elastomerSleeve");
  root.add(elastomerSleeve);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
