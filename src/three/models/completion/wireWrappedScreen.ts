import * as THREE from "three";
import {
  CUTAWAY_WINDOW_LENGTH,
  CUTAWAY_WINDOW_START,
  createCompletionMaterials,
  createRevolvedBody,
  cutawayOptions,
  cylinderBetween,
  finalizeCompletionMaterials,
  normalizeCompletionGroup,
  tagCompletionPart,
} from "./helpers";
import { COMPLETION_MODEL_METADATA } from "./metadata";

/*
 * Model Definition Card — wire_wrapped_screen
 * Configuration: separately named wire-wrapped screen variant; perforated base pipe + longitudinal ribs + helical wire wrap + end rings.
 * Geometry: partial-cutaway base pipe with sparse inlet holes, 10 support rods, 43 helical wrap arcs with open gaps, end rings, threaded ends, casing reference.
 * Dimensions (representative): 1500 mm length; screen OD 142; base pipe bore 88; connections 154 x 80; casing reference ID 158.
 * Interfaces: threaded upper box / lower pin ends; open wrap gaps and base-pipe perforations communicate annulus and bore.
 * State/confidence: static assembled; representative educational model (no manufacturer drawing); wire/rib dimensions illustrative, no filtration rating.
 * Ownership: geometry/materials created per call; release with disposeObject3D(root).
 */

export function createWireWrappedScreen(): THREE.Group {
  const mats = createCompletionMaterials();
  const dims = COMPLETION_MODEL_METADATA.wire_wrapped_screen.referenceDimensions;
  const root = new THREE.Group();

  const casingIdR = (dims.referenceCasingId ?? 158) / 2;
  const casingOuterR = casingIdR + 12;
  const screenOuterR = dims.bodyOd / 2;
  const pipeOuterR = 55;
  const boreR = dims.throughBoreId / 2;
  const connectionR = dims.connectionOd / 2;
  const len = dims.overallLength;
  const connLen = dims.connectionLength;
  const cut = (cap: THREE.Material, segments = 32) => cutawayOptions(cap, segments);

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
  tagCompletionPart(casingReference, "wire_wrapped_screen", "casingReference");
  root.add(casingReference);

  // 2) Base pipe with sparse inlet perforations
  const bodyStart = connLen;
  const bodyEnd = len - connLen;
  const basePipe = createRevolvedBody(
    [
      [boreR, bodyStart],
      [pipeOuterR, bodyStart],
      [pipeOuterR, bodyEnd],
      [boreR, bodyEnd],
    ],
    mats.steelGrey,
    cut(mats.machined, 34)
  );
  const solidStart = CUTAWAY_WINDOW_START + 0.12;
  const solidEnd =
    CUTAWAY_WINDOW_START + CUTAWAY_WINDOW_LENGTH - 0.12;
  const holeRows = 4;
  const holeCols = 7;
  for (let r = 0; r < holeRows; r++) {
    const y = 340 + r * 240;
    const offset = r % 2 === 0 ? 0.5 : 0;
    for (let c = 0; c < holeCols; c++) {
      const phi = solidStart + ((c + offset) / holeCols) * (solidEnd - solidStart);
      const s = Math.sin(phi);
      const co = Math.cos(phi);
      const hole = cylinderBetween(
        new THREE.Vector3(s * (pipeOuterR - 5), y, co * (pipeOuterR - 5)),
        new THREE.Vector3(s * (pipeOuterR + 0.8), y, co * (pipeOuterR + 0.8)),
        3.4,
        mats.boreDark,
        10
      );
      basePipe.add(hole);
    }
  }
  tagCompletionPart(basePipe, "wire_wrapped_screen", "basePipe");
  root.add(basePipe);

  // 3) Threaded connections
  const lowerThreadedConnection = createRevolvedBody(
    [
      [boreR, 0],
      [connectionR - 3, 0],
      [connectionR - 3, 12],
      [connectionR, 18],
      [connectionR, connLen - 18],
      [connectionR - 4, connLen - 12],
      [connectionR - 4, connLen],
      [boreR, connLen],
    ],
    mats.steelGrey,
    cut(mats.machined, 28)
  );
  tagCompletionPart(lowerThreadedConnection, "wire_wrapped_screen", "lowerThreadedConnection");
  root.add(lowerThreadedConnection);

  const upperThreadedConnection = createRevolvedBody(
    [
      [boreR, len - connLen],
      [connectionR, len - connLen],
      [connectionR, len - 18],
      [connectionR - 4, len - 12],
      [connectionR - 4, len - 4],
      [connectionR, len - 4],
      [connectionR, len],
      [boreR, len],
    ],
    mats.steelGrey,
    cut(mats.machined, 28)
  );
  tagCompletionPart(upperThreadedConnection, "wire_wrapped_screen", "upperThreadedConnection");
  root.add(upperThreadedConnection);

  // 4) Screen end rings
  const endRings = new THREE.Group();
  endRings.add(
    createRevolvedBody(
      [
        [pipeOuterR, 190],
        [screenOuterR + 1, 190],
        [screenOuterR + 1, 220],
        [pipeOuterR, 220],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 28)
    ),
    createRevolvedBody(
      [
        [pipeOuterR, 1280],
        [screenOuterR + 1, 1280],
        [screenOuterR + 1, 1310],
        [pipeOuterR, 1310],
      ],
      mats.steelGrey,
      cut(mats.galvSteel, 28)
    )
  );
  tagCompletionPart(endRings, "wire_wrapped_screen", "endRings");
  root.add(endRings);

  // 5) Longitudinal support ribs
  const supportRibs = new THREE.Group();
  const ribR = 63;
  const ribCount = 10;
  for (let i = 0; i < ribCount; i++) {
    const phi = solidStart + ((i + 0.5) / ribCount) * (solidEnd - solidStart);
    const x = Math.sin(phi) * ribR;
    const z = Math.cos(phi) * ribR;
    supportRibs.add(
      cylinderBetween(
        new THREE.Vector3(x, 220, z),
        new THREE.Vector3(x, 1280, z),
        2.6,
        mats.machined,
        8
      )
    );
  }
  tagCompletionPart(supportRibs, "wire_wrapped_screen", "supportRibs");
  root.add(supportRibs);

  // 6) Helical wire wrap (clean cutaway arcs with open axial gaps)
  const wireWrap = new THREE.Group();
  const pitch = 24;
  const wireRadius = 2.1;
  const wrapR = screenOuterR - wireRadius;
  const phiStart = CUTAWAY_WINDOW_START + 0.03;
  const phiEnd = CUTAWAY_WINDOW_START + CUTAWAY_WINDOW_LENGTH - 0.03;
  const phiSpan = phiEnd - phiStart;
  const rise = pitch * (phiSpan / (Math.PI * 2));
  const firstY = 238;
  const lastBase = 1280 - 6 - rise;
  const wrapCount = Math.floor((lastBase - firstY) / pitch) + 1;
  for (let i = 0; i < wrapCount; i++) {
    const baseY = firstY + i * pitch;
    const points: THREE.Vector3[] = [];
    const steps = 7;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const phi = phiStart + phiSpan * t;
      points.push(
        new THREE.Vector3(
          Math.sin(phi) * wrapR,
          baseY + rise * t,
          Math.cos(phi) * wrapR
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const wrap = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, wireRadius, 5, false),
      mats.wireMat
    );
    wireWrap.add(wrap);
  }
  tagCompletionPart(wireWrap, "wire_wrapped_screen", "wireWrap");
  root.add(wireWrap);

  finalizeCompletionMaterials(root, mats);
  normalizeCompletionGroup(root);
  return root;
}
