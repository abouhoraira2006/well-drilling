import type { Component } from "vue";
import BrandSimulationMark from "./BrandSimulationMark.vue";
import IconDrillingSim from "./IconDrillingSim.vue";
import IconWellControl from "./IconWellControl.vue";
import IconEquip3D from "./IconEquip3D.vue";
import IconCompletionSim from "./IconCompletionSim.vue";
import IconWellTesting from "./IconWellTesting.vue";
import IconReservoirSim from "./IconReservoirSim.vue";
import IconSandboxSim from "./IconSandboxSim.vue";

export {
  BrandSimulationMark,
  IconDrillingSim,
  IconWellControl,
  IconEquip3D,
  IconCompletionSim,
  IconWellTesting,
  IconReservoirSim,
  IconSandboxSim,
};

export const MODULE_ICON_COMPONENTS: Record<string, Component> = {
  drill: IconDrillingSim,
  "shield-alert": IconWellControl,
  box: IconEquip3D,
  layers: IconCompletionSim,
  activity: IconWellTesting,
  cpu: IconReservoirSim,
  "layout-grid": IconSandboxSim,
};

export function moduleIconFor(iconKey: string): Component {
  return MODULE_ICON_COMPONENTS[iconKey] ?? IconSandboxSim;
}
