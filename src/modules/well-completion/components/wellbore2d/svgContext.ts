import type {
  CompletionSlotType,
  CompletionState,
  CompletionStepOutput,
  CompletionStringItem,
} from "../../../../types/completion";
import type { UnitSystem } from "../../../../utils/units";
import type { CompletionPaletteEntry } from "../../catalogMap";

export interface SchematicToolRecord {
  item: CompletionStringItem;
  key: string;
}

export interface SchematicCalloutEntry {
  key: string;
  item: CompletionStringItem;
  anchorX: number;
  anchorY: number;
  pillY: number;
  label: string;
  depthText: string;
}

export interface CompletionWellbore2DSvgCtx {
  CX: number;
  Y_SURFACE: number;
  Y_TD: number;
  state: CompletionState | null;
  output: CompletionStepOutput | null;
  showInfo: boolean;
  profile: CompletionState["well_profile"] | null;
  unitSystem: UnitSystem;
  targetDepth: number;
  depthLabel: (depthM: number) => string;
  depthToY: (depthM: number) => number;
  toolY: (key: string, depthM: number) => number;
  reservoirTopY: number;
  surfaceShoeY: number;
  interShoeY: number;
  prodShoeY: number;
  isOpenHole: boolean;
  isPerforated: boolean;
  isProducing: boolean;
  openHolePaths: { leftD: string; rightD: string };
  perfLevelsY: number[];
  rulerTicks: { depth: number; y: number }[];
  keyMarkers: { label: string; depth: number; y: number; color: string }[];
  tubingHalfW: number;
  tubingBottomY: number;
  scssvItem: SchematicToolRecord | null;
  packerItem: SchematicToolRecord | null;
  DROP_ZONES: { slot: CompletionSlotType; yTop: number; yBottom: number }[];
  draggingEntry: CompletionPaletteEntry | null;
  hoverDropSlot: CompletionSlotType | null;
  slotCompatible: (slot: CompletionSlotType) => boolean;
  onDragOver: (event: DragEvent, slot: CompletionSlotType) => void;
  onDragLeave: (slot: CompletionSlotType) => void;
  onDrop: (event: DragEvent, slot: CompletionSlotType) => void;
  hasWellheadSpool: boolean;
  hasXmasTree: boolean;
  hasProdChoke: boolean;
  hasBpv: boolean;
  surfaceItems: SchematicToolRecord[];
  downholeItems: SchematicToolRecord[];
  selectedItemId: string | null;
  hoverItemId: string | null;
  setHoverItemId: (key: string | null) => void;
  selectTool: (key: string) => void;
  isDesigning: boolean;
  callouts: SchematicCalloutEntry[];
  focusDepthEditor: (key: string) => void;
  removeTool: (item: CompletionStringItem, key: string) => void;
}
