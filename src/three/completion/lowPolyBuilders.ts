/**
 * lowPolyBuilders.ts — Low-Poly Completion Tool Geometry Builders
 * --------------------------------------------------------------
 * Purpose-built procedural geometry for surface wellhead/X-mas tree tools and
 * downhole completion tools, using pooled materials at a 12-16 radial-segment
 * low-poly budget. Extracted from CompletionScene.ts to keep the scene
 * orchestrator lean; behavior and mesh placement match the original exactly.
 */
import * as THREE from "three";
import type { CompletionState, CompletionStringItem } from "../../types/completion";
import { RADIAL_SEG } from "./constants";
import type { PooledMaterials } from "./materials";

export interface BuilderContext {
  mats: PooledMaterials;
  treeWingValveMeshes: THREE.Mesh[];
  scssvCollarMeshes: THREE.Mesh[];
  packerSealMeshes: THREE.Mesh[];
}

export function buildLowPolySurfaceTool(
  item: CompletionStringItem,
  state: CompletionState,
  ctx: BuilderContext
): THREE.Group | null {
  const { mats } = ctx;
  const g = new THREE.Group();
  if (item.model_key === "wellhead_spool") {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.42, 0.07, RADIAL_SEG),
      mats.steelDark
    );
    flange.position.y = 0.035;
    const spool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.16, RADIAL_SEG),
      mats.steelLight
    );
    spool.position.y = 0.15;
    const hanger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.08, 0.12, RADIAL_SEG),
      mats.copper
    );
    hanger.position.y = 0.18;
    g.add(flange, spool, hanger);
    return g;
  }

  if (item.model_key === "xmas_tree") {
    const baseY = 0.23;
    // Master valves + tee + swab cap
    const master = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.34, RADIAL_SEG),
      mats.steelDark
    );
    master.position.y = baseY + 0.17;
    const cross = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.22, RADIAL_SEG),
      mats.steelLight
    );
    cross.position.y = baseY + 0.45;
    const swab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.24, RADIAL_SEG),
      mats.steelDark
    );
    swab.position.y = baseY + 0.68;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.05, RADIAL_SEG),
      mats.machined
    );
    cap.position.y = baseY + 0.82;
    g.add(master, cross, swab, cap);

    const wingY = baseY + 0.45;

    // KILL WING (-X): Straight Wing Valve + Blind Flanged Cap
    const kwPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.42, 12),
      mats.steelLight
    );
    kwPipe.rotation.z = Math.PI / 2;
    kwPipe.position.set(-0.28, wingY, 0);
    const kwValve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12),
      mats.steelDark
    );
    kwValve.rotation.z = Math.PI / 2;
    kwValve.position.set(-0.32, wingY, 0);
    const kwCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12),
      mats.safetyRed
    );
    kwCap.rotation.z = Math.PI / 2;
    kwCap.position.set(-0.5, wingY, 0);
    g.add(kwPipe, kwValve, kwCap);

    // PRODUCTION WING (+X): Wing Valve -> Production Choke -> Downward Flowline Elbow
    const pwPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12),
      mats.steelLight
    );
    pwPipe.rotation.z = Math.PI / 2;
    pwPipe.position.set(0.24, wingY, 0);

    const pwValve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12),
      state.tree_wing_open ? mats.elastomerSet : mats.steelDark
    );
    pwValve.rotation.z = Math.PI / 2;
    pwValve.position.set(0.26, wingY, 0);
    ctx.treeWingValveMeshes.push(pwValve);

    // Production Choke body + gold adjuster wheel
    const chokeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12),
      mats.goldAccent
    );
    chokeBody.rotation.z = Math.PI / 2;
    chokeBody.position.set(0.46, wingY, 0);
    const chokeStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8),
      mats.machined
    );
    chokeStem.position.set(0.46, wingY + 0.11, 0);
    const chokeWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.012, 6, 12),
      mats.safetyYellow
    );
    chokeWheel.rotation.x = Math.PI / 2;
    chokeWheel.position.set(0.46, wingY + 0.17, 0);

    // Bent Downward Flowline Elbow after Choke
    const elbowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.53, wingY, 0),
      new THREE.Vector3(0.64, wingY, 0),
      new THREE.Vector3(0.7, wingY - 0.04, 0),
      new THREE.Vector3(0.72, wingY - 0.12, 0),
      new THREE.Vector3(0.72, wingY - 0.34, 0),
    ]);
    const elbow = new THREE.Mesh(
      new THREE.TubeGeometry(elbowCurve, 10, 0.045, 10, false),
      mats.steelLight
    );
    g.add(pwPipe, pwValve, chokeBody, chokeStem, chokeWheel, elbow);
    return g;
  }

  if (item.model_key === "prod_choke") {
    // Only skip if xmas_tree already includes its wing-mounted choke
    const hasTree = state.string_items.some((i) => i.model_key === "xmas_tree");
    if (hasTree) return null;
    // Otherwise seat neatly on the surface tubing outlet rather than floating in air
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.14, 12),
      mats.goldAccent
    );
    body.rotation.z = Math.PI / 2;
    body.position.set(0.24, 0.18, 0);
    g.add(body);
    return g;
  }

  if (item.model_key === "bpv_wellhead_plug") {
    // BPV installs inside the tubing hanger bore; avoid floating above an empty spool
    const hasSpool = state.string_items.some((i) => i.model_key === "wellhead_spool");
    if (!hasSpool) return null;
    const plug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.09, 12),
      mats.infoCyan
    );
    plug.position.y = 0.2;
    g.add(plug);
    return g;
  }

  return null;
}

export function buildLowPolyDownholeTool(
  item: CompletionStringItem,
  tubeR: number,
  state: CompletionState,
  ctx: BuilderContext
): THREE.Group | null {
  const { mats } = ctx;
  const g = new THREE.Group();

  if (item.model_key === "scssv_valve" || item.model_key === "storm_choke_sscsv") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.025, tubeR + 0.025, 0.22, RADIAL_SEG),
      mats.steelDark
    );
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(tubeR + 0.028, 0.012, 6, RADIAL_SEG),
      state.scssv_open ? mats.elastomerSet : mats.safetyRed
    );
    collar.rotation.x = Math.PI / 2;
    ctx.scssvCollarMeshes.push(collar);
    g.add(body, collar);
    return g;
  }

  if (item.model_key === "spm_gas_lift") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.014, tubeR + 0.014, 0.26, RADIAL_SEG),
      mats.steelLight
    );
    // Eccentric side pocket on +X
    const pocket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.2, 10),
      mats.copper
    );
    pocket.position.set(tubeR + 0.024, 0, 0);
    const valve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8),
      mats.infoCyan
    );
    valve.position.set(tubeR + 0.028, 0, 0);
    g.add(body, pocket, valve);
    return g;
  }

  if (item.model_key === "ssd_sleeve") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.02, tubeR + 0.02, 0.2, RADIAL_SEG),
      mats.steelLight
    );
    const portRing = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.022, tubeR + 0.022, 0.05, RADIAL_SEG),
      mats.boreDark
    );
    g.add(body, portRing);
    return g;
  }

  if (item.model_key === "landing_nipple") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.018, tubeR + 0.018, 0.14, RADIAL_SEG),
      mats.steelDark
    );
    const profile = new THREE.Mesh(
      new THREE.TorusGeometry(tubeR + 0.02, 0.009, 6, RADIAL_SEG),
      item.variant === "XN" ? mats.goldAccent : mats.infoCyan
    );
    profile.rotation.x = Math.PI / 2;
    g.add(body, profile);
    return g;
  }

  if (item.slot === "packer") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.02, tubeR + 0.02, 0.34, RADIAL_SEG),
      mats.steelDark
    );
    const sealMat = state.packer_set ? mats.elastomerSet : mats.elastomer;
    const seal1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.075, RADIAL_SEG),
      sealMat
    );
    seal1.position.y = 0.04;
    const seal2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.075, RADIAL_SEG),
      sealMat
    );
    seal2.position.y = -0.04;
    ctx.packerSealMeshes.push(seal1, seal2);
    const topSlips = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 0.05, 12),
      mats.machined
    );
    topSlips.position.y = 0.12;
    const botSlips = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.13, 0.05, 12),
      mats.machined
    );
    botSlips.position.y = -0.12;
    g.add(body, seal1, seal2, topSlips, botSlips);
    return g;
  }

  if (item.model_key === "slotted_liner" || item.model_key === "wire_wrapped_screen") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.022, tubeR + 0.022, 0.42, RADIAL_SEG),
      mats.steelDark
    );
    g.add(body);
    const ribMat = item.model_key === "wire_wrapped_screen" ? mats.goldAccent : mats.elastomerSet;
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(tubeR + 0.024, 0.007, 6, RADIAL_SEG), ribMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = i * 0.07;
      g.add(rib);
    }
    return g;
  }

  if (item.model_key === "perforating_gun") {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.018, tubeR + 0.018, 0.36, RADIAL_SEG),
      mats.steelDark
    );
    g.add(body);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const charge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), mats.goldAccent);
      charge.rotation.z = Math.PI / 2;
      charge.rotation.y = a;
      charge.position.set(
        Math.cos(a) * (tubeR + 0.018),
        -0.12 + i * 0.05,
        Math.sin(a) * (tubeR + 0.018)
      );
      g.add(charge);
    }
    return g;
  }

  if (item.model_key === "mule_shoe") {
    const shoe = new THREE.Mesh(
      new THREE.CylinderGeometry(tubeR + 0.014, tubeR * 0.7, 0.14, RADIAL_SEG),
      mats.machined
    );
    g.add(shoe);
    return g;
  }

  return null;
}
