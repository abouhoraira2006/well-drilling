export type ModuleStatus = "active" | "beta" | "coming-soon";

export type SuiteModuleId =
  | "well-drilling"
  | "well-control"
  | "equipment-library"
  | "well-completion"
  | "well-testing"
  | "reservoir-sim"
  | "sandbox";

export interface SuiteModuleMeta {
  id: SuiteModuleId;
  titleKey: string;
  descriptionKey: string;
  icon: string;
  status: ModuleStatus;
  route: string;
  accentColor: string;
}

export const SUITE_MODULES: SuiteModuleMeta[] = [
  {
    id: "well-drilling",
    titleKey: "modules.well-drilling.title",
    descriptionKey: "modules.well-drilling.desc",
    icon: "drill",
    status: "active",
    route: "/drilling",
    accentColor: "#f59e0b",
  },
  {
    id: "well-control",
    titleKey: "modules.well-control.title",
    descriptionKey: "modules.well-control.desc",
    icon: "shield-alert",
    status: "active",
    route: "/well-control",
    accentColor: "#ef4444",
  },
  {
    id: "equipment-library",
    titleKey: "modules.equipment-library.title",
    descriptionKey: "modules.equipment-library.desc",
    icon: "box",
    status: "beta",
    route: "/equipment-library",
    accentColor: "#06b6d4",
  },
  {
    id: "well-completion",
    titleKey: "modules.well-completion.title",
    descriptionKey: "modules.well-completion.desc",
    icon: "layers",
    status: "coming-soon",
    route: "/well-completion",
    accentColor: "#10b981",
  },
  {
    id: "well-testing",
    titleKey: "modules.well-testing.title",
    descriptionKey: "modules.well-testing.desc",
    icon: "activity",
    status: "coming-soon",
    route: "/well-testing",
    accentColor: "#38bdf8",
  },
  {
    id: "reservoir-sim",
    titleKey: "modules.reservoir-sim.title",
    descriptionKey: "modules.reservoir-sim.desc",
    icon: "cpu",
    status: "coming-soon",
    route: "/reservoir-sim",
    accentColor: "#a855f7",
  },
  {
    id: "sandbox",
    titleKey: "modules.sandbox.title",
    descriptionKey: "modules.sandbox.desc",
    icon: "layout-grid",
    status: "coming-soon",
    route: "/sandbox",
    accentColor: "#eab308",
  },
];
