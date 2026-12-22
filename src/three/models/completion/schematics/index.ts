import type { CompletionModelKey, CompletionSchematicData } from "../types";
import {
  buildProdChokeSchematic,
  buildWellheadSchematic,
  buildXmasTreeSchematic,
} from "./surface";
import {
  buildPermanentPackerSchematic,
  buildProductionTubingSchematic,
  buildRetrievablePackerSchematic,
  buildSlottedLinerSchematic,
  buildSwellablePackerSchematic,
  buildWireWrappedScreenSchematic,
} from "./packersAndLower";
import {
  buildBpvWellheadPlugSchematic,
  buildLandingNippleSchematic,
  buildMuleShoeSchematic,
  buildScssvValveSchematic,
  buildSpmGasLiftSchematic,
  buildSsdSleeveSchematic,
  buildStormChokeSscsvSchematic,
} from "./downholeControl";
import { buildPerforatingGunSchematic } from "./perforating";

export function buildCompletionSchematic(
  key: CompletionModelKey,
  variant?: string
): CompletionSchematicData {
  switch (key) {
    case "wellhead_spool":
      return buildWellheadSchematic();
    case "xmas_tree":
      return buildXmasTreeSchematic();
    case "prod_choke":
      return buildProdChokeSchematic();
    case "permanent_packer":
      return buildPermanentPackerSchematic();
    case "retrievable_packer":
      return buildRetrievablePackerSchematic();
    case "slotted_liner":
      return buildSlottedLinerSchematic();
    case "wire_wrapped_screen":
      return buildWireWrappedScreenSchematic();
    case "swellable_packer":
      return buildSwellablePackerSchematic();
    case "spm_gas_lift":
      return buildSpmGasLiftSchematic();
    case "scssv_valve":
      return buildScssvValveSchematic();
    case "ssd_sleeve":
      return buildSsdSleeveSchematic();
    case "landing_nipple":
      return buildLandingNippleSchematic();
    case "mule_shoe":
      return buildMuleShoeSchematic();
    case "perforating_gun":
      return buildPerforatingGunSchematic();
    case "production_tubing":
      return buildProductionTubingSchematic(variant);
    case "storm_choke_sscsv":
      return buildStormChokeSscsvSchematic();
    case "bpv_wellhead_plug":
      return buildBpvWellheadPlugSchematic();
  }
}
