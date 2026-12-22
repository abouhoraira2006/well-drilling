/**
 * Global native desktop guard for Tauri/WebView runtimes.
 * Suppresses browser-only interactions (context menus on chrome, accidental
 * page/pinch zoom, and browser reload/print/find shortcuts) while keeping
 * editable fields, app-owned shortcuts, intentional report printing, and
 * local 2D/3D viewport zoom intact.
 */

let installed = false;
let zoomResetPending = false;

const TEXT_INPUT_TYPES = new Set([
  "text",
  "search",
  "url",
  "tel",
  "email",
  "password",
  "number",
  "date",
  "datetime-local",
  "month",
  "week",
  "time",
]);

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const input = target.closest("input");
  if (input && typeof HTMLInputElement !== "undefined" && input instanceof HTMLInputElement) {
    return TEXT_INPUT_TYPES.has(input.type.toLowerCase());
  }
  if (target.closest("textarea")) return true;
  const editable = target.closest("[contenteditable]");
  if (!editable) return false;
  const attr = editable.getAttribute("contenteditable");
  return attr === "" || attr === "true";
}

function handleContextMenu(event: MouseEvent): void {
  // Preserve native copy/paste/select menus inside editable fields.
  if (isEditableElement(event.target)) return;
  event.preventDefault();
}

function handleDragStart(event: DragEvent): void {
  // Preserve native text selection drag inside editable fields.
  if (isEditableElement(event.target)) return;
  event.preventDefault();
}

function handleWheel(event: WheelEvent): void {
  if (!isTauriRuntime()) return;
  if (!event.ctrlKey && !event.metaKey) return;
  // Always prevent WebView page-zoom regardless of target, without stopping
  // propagation so local 2D/3D viewports still receive the wheel event.
  event.preventDefault();
}

function handleGesture(event: Event): void {
  if (!isTauriRuntime()) return;
  event.preventDefault();
}

function handleVisualViewportResize(): void {
  if (!isTauriRuntime() || !window.visualViewport) return;
  if (Math.abs(window.visualViewport.scale - 1) <= 0.01) return;
  if (zoomResetPending) return;
  zoomResetPending = true;
  void import("@tauri-apps/api/webview")
    .then(({ getCurrentWebview }) => getCurrentWebview().setZoom(1))
    .catch(() => {})
    .finally(() => {
      zoomResetPending = false;
    });
}

function handleKeydown(event: KeyboardEvent): void {
  // Never swallow already-handled app shortcuts or text-editing keys.
  if (event.defaultPrevented || isEditableElement(event.target)) return;
  if (!isTauriRuntime()) return;

  const key = event.key.toLowerCase();
  const ctrlOrMeta = event.ctrlKey || event.metaKey;

  // Block WebView page-zoom shortcuts in both dev and production Tauri runtimes.
  if (
    ctrlOrMeta &&
    (event.key === "+" ||
      event.key === "-" ||
      event.key === "=" ||
      event.key === "_" ||
      event.key === "0")
  ) {
    event.preventDefault();
    return;
  }

  // Browser-chrome shortcut blocking (reload/print/find) is desktop production only.
  if (import.meta.env.DEV) return;

  // Intentional report Print/PDF (CampaignReportModal -> window.print()).
  if (ctrlOrMeta && key === "p" && document.querySelector(".rep-backdrop")) {
    return;
  }

  // Browser reload, raw print dialog, and find bar.
  if (
    event.key === "F5" ||
    (ctrlOrMeta && (key === "r" || key === "p" || key === "f"))
  ) {
    event.preventDefault();
  }
}

export function installNativeDesktopGuard(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("contextmenu", handleContextMenu);
  window.addEventListener("dragstart", handleDragStart);
  window.addEventListener("wheel", handleWheel, { passive: false, capture: true });
  window.addEventListener("gesturestart", handleGesture, { passive: false, capture: true });
  window.addEventListener("gesturechange", handleGesture, { passive: false, capture: true });
  window.addEventListener("gestureend", handleGesture, { passive: false, capture: true });
  window.addEventListener("keydown", handleKeydown);
  if (isTauriRuntime() && window.visualViewport) {
    window.visualViewport.addEventListener("resize", handleVisualViewportResize);
  }
}
