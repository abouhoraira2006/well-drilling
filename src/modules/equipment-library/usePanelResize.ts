import { ref } from "vue";

interface PanelResizeOptions {
  storageKey: string;
  minWidth: number;
  maxWidth: number;
  defaultWidth: number;
  /** "start" grows when dragging right in LTR (left in RTL); "end" is opposite. */
  side: "start" | "end";
}

function clampWidth(width: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(width)));
}

function readStoredWidth(
  key: string,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw === null ? NaN : Number(raw);
    return Number.isFinite(parsed) ? clampWidth(parsed, min, max) : fallback;
  } catch {
    return fallback;
  }
}

function persistWidth(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(Math.round(value)));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function usePanelResize(options: PanelResizeOptions) {
  const { storageKey, minWidth, maxWidth, defaultWidth, side } = options;
  const width = ref<number>(
    readStoredWidth(storageKey, minWidth, maxWidth, defaultWidth)
  );

  let drag: { startX: number; startWidth: number; isRtl: boolean } | null = null;

  function onMove(event: PointerEvent) {
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const delta =
      side === "start" ? (drag.isRtl ? -dx : dx) : drag.isRtl ? dx : -dx;
    width.value = clampWidth(drag.startWidth + delta, minWidth, maxWidth);
  }

  function endResize() {
    if (!drag) return;
    drag = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", endResize);
    window.removeEventListener("pointercancel", endResize);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    persistWidth(storageKey, width.value);
  }

  function startResize(event: PointerEvent) {
    if (event.button !== 0) return;
    event.preventDefault();
    drag = {
      startX: event.clientX,
      startWidth: width.value,
      isRtl: document.documentElement.dir === "rtl",
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", endResize);
    window.addEventListener("pointercancel", endResize);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }

  function resetWidth() {
    width.value = defaultWidth;
    persistWidth(storageKey, width.value);
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const rtl = document.documentElement.dir === "rtl";
    const grow =
      side === "start"
        ? event.key === "ArrowRight"
          ? !rtl
          : rtl
        : event.key === "ArrowLeft"
          ? !rtl
          : rtl;
    width.value = clampWidth(width.value + (grow ? 16 : -16), minWidth, maxWidth);
    persistWidth(storageKey, width.value);
    event.preventDefault();
  }

  return {
    width,
    minWidth,
    maxWidth,
    startResize,
    endResize,
    resetWidth,
    onKeydown,
  };
}
