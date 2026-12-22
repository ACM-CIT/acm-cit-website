export type ResolvedRenderMode = "fallback" | "compact" | "full";

export type RendererFailure = "chunk" | "renderer" | "context";

export type RendererLifecycleStatus = "idle" | "loading" | "ready" | "fallback" | RendererFailure;

export interface RuntimeCapabilities {
  webgl2Supported: boolean;
  prefersReducedMotion: boolean;
  saveData: boolean;
  coarsePointer: boolean;
  viewportWidth: number;
}

export interface ExperienceResolution {
  mode: ResolvedRenderMode;
  notice?: string;
}

export interface StageMetrics {
  backend: "webgl2" | "webgl1" | "fallback";
  adapter: string;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  p50FrameMs: number;
  p95FrameMs: number;
  initializationMs: number;
}

export const FAILURE_NOTICES: Record<RendererFailure, string> = {
  chunk: "The interactive 3D view could not load. Showing the static overview instead.",
  renderer: "Interactive 3D could not start on this device. Showing the static overview instead.",
  context: "The graphics context was interrupted. Showing the static overview instead.",
};

interface NavigatorConnection {
  saveData?: boolean;
}

/** Checks WebGL2 availability cleanly without retaining an active context. */
export function detectWebGL2Support(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: false,
    });
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_lose_context");
    if (ext) ext.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Probes browser runtime capabilities for automatic direct-3D activation or safe fallback. */
export function probeRuntimeCapabilities(probeWebgl = true): RuntimeCapabilities {
  if (typeof window === "undefined") {
    return {
      webgl2Supported: false,
      prefersReducedMotion: false,
      saveData: false,
      coarsePointer: false,
      viewportWidth: 1440,
    };
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const navConnection = (navigator as Navigator & { connection?: NavigatorConnection }).connection;
  const saveData = Boolean(navConnection?.saveData);
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 1440;

  return {
    webgl2Supported: probeWebgl && !saveData ? detectWebGL2Support() : false,
    prefersReducedMotion,
    saveData,
    coarsePointer,
    viewportWidth,
  };
}

/**
 * Resolves the rendering mode under the native direct-3D contract:
 * - Eligible WebGL2 devices enter interactive 3D automatically after hydration.
 * - Data Saver or missing WebGL2 automatically falls back to the static overview
 *   (technical safeguard, not a user-selectable presentation mode).
 */
export function resolveExperienceMode(
  caps: RuntimeCapabilities,
  explicitWebglCheck?: boolean,
): ExperienceResolution {
  if (caps.saveData) {
    return {
      mode: "fallback",
      notice: "Data Saver is active. Showing the static overview to conserve bandwidth.",
    };
  }

  const webglAvailable = explicitWebglCheck ?? caps.webgl2Supported;
  if (!webglAvailable) {
    return {
      mode: "fallback",
      notice: "WebGL2 graphics are unavailable in this browser. Showing the static overview.",
    };
  }

  const targetTier: ResolvedRenderMode =
    caps.viewportWidth < 768 || caps.coarsePointer ? "compact" : "full";
  return { mode: targetTier };
}
