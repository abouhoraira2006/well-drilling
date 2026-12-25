import { ref } from "vue";

export type Render3DMode = "glb" | "procedural";

const STORAGE_KEY = "petrosim_3d_render_mode";

function readInitialMode(): Render3DMode {
  if (typeof window === "undefined") return "glb";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "glb" || saved === "procedural") return saved;
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return "glb";
}

const render3DMode = ref<Render3DMode>(readInitialMode());

export function setRender3DMode(mode: Render3DMode): void {
  if (render3DMode.value === mode) return;
  render3DMode.value = mode;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors.
    }
  }
}

export function useRender3DMode() {
  return {
    render3DMode,
    setRender3DMode,
  };
}
