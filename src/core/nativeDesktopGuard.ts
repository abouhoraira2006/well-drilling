/**
 * Global native desktop guard for Tauri/WebView builds.
 * Suppresses browser-only interactions (context menus on chrome, accidental
 * page zoom, and browser reload/print/find shortcuts in production) while
 * keeping standard editing and 3D canvas interactions intact.
 */

let installed = false;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest("input, textarea")) return true;
  const editable = target.closest("[contenteditable]");
  if (!editable) return false;
  const attr = editable.getAttribute("contenteditable");
  return attr === "" || attr === "true";
}

function handleContextMenu(event: MouseEvent): void {
  if (isEditableElement(event.target)) return;
  event.preventDefault();
}

function handleDragStart(event: DragEvent): void {
  if (isEditableElement(event.target)) return;
  event.preventDefault();
}

function handleWheel(event: WheelEvent): void {
  if (!event.ctrlKey) return;
  if (
    event.target instanceof Element &&
    event.target.closest(".canvas-host, canvas")
  ) {
    return;
  }
  event.preventDefault();
}

function handleKeydown(event: KeyboardEvent): void {
  if (import.meta.env.DEV) return;

  const key = event.key.toLowerCase();
  const ctrlOrMeta = event.ctrlKey || event.metaKey;

  // Browser reload shortcuts
  if (event.key === "F5" || (ctrlOrMeta && key === "r")) {
    event.preventDefault();
    return;
  }

  // Raw browser print dialog (app print export calls window.print() directly)
  if (ctrlOrMeta && key === "p") {
    event.preventDefault();
    return;
  }

  // Browser find bar
  if (ctrlOrMeta && key === "f") {
    event.preventDefault();
    return;
  }

  // Browser page zoom keys (Ctrl/Cmd +, -, =, 0)
  if (
    ctrlOrMeta &&
    (event.key === "+" ||
      event.key === "-" ||
      event.key === "=" ||
      event.key === "_" ||
      event.key === "0")
  ) {
    event.preventDefault();
  }
}

export function installNativeDesktopGuard(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("contextmenu", handleContextMenu);
  window.addEventListener("dragstart", handleDragStart);
  window.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("keydown", handleKeydown);
}
