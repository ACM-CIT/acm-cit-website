export type ExperiencePreference = "standard" | "immersive";

export type ResolvedRenderMode = "standard" | "compact" | "full";

export type RendererFailure = "chunk" | "renderer" | "context";

export type RendererLifecycleStatus = "idle" | "loading" | "ready" | RendererFailure;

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
  chunk: "The 3D scene could not download. The standard view remains active.",
  renderer: "The 3D scene could not start on this device. The standard view remains active.",
  context: "The graphics context was interrupted. The standard view has been restored.",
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

/**
 * Probes device capabilities without ever allocating a WebGL context while in Standard mode.
 * WebGL2 detection runs only after explicit user opt-in to Immersive 3D (`probeWebgl = true`).
 */
export function probeRuntimeCapabilities(probeWebgl = false): RuntimeCapabilities {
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
    webgl2Supported: probeWebgl ? detectWebGL2Support() : false,
    prefersReducedMotion,
    saveData,
    coarsePointer,
    viewportWidth,
  };
}

/**
 * Resolves the rendering mode under the strict Standard-first contract:
 * - "standard" performs zero WebGL checks and downloads zero 3D scripts.
 * - "immersive" activates only upon explicit choice, degrades safely if WebGL2 is absent,
 *   and starts ambient motion paused under reduced-motion preferences.
 */
export function resolveExperienceMode(
  preference: ExperiencePreference,
  caps: RuntimeCapabilities,
  explicitWebglCheck?: boolean,
): ExperienceResolution {
  if (preference === "standard") {
    return {
      mode: "standard",
      notice: caps.saveData
        ? "Data Saver is active. Showing the standard view; choose Immersive 3D only to stream the scene."
        : undefined,
    };
  }

  const webglAvailable = explicitWebglCheck ?? caps.webgl2Supported;
  if (!webglAvailable) {
    return {
      mode: "standard",
      notice:
        "WebGL2 graphics are unavailable in this browser session. Remaining on the standard view.",
    };
  }

  const targetTier = caps.viewportWidth < 768 || caps.coarsePointer ? "compact" : "full";
  if (caps.prefersReducedMotion) {
    return {
      mode: targetTier,
      notice:
        "Reduced motion is active: 3D view starts paused. Use Resume motion to animate or return to Standard anytime.",
    };
  }
  return { mode: targetTier };
}
