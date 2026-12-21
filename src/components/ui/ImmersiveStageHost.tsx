"use client";

import { type ComponentType, useCallback, useEffect, useState } from "react";
import { RendererBoundary } from "@/components/ui/RendererBoundary";
import {
  FAILURE_NOTICES,
  probeRuntimeCapabilities,
  resolveExperienceMode,
  type RendererFailure,
  type ResolvedRenderMode,
  type RuntimeCapabilities,
  type StageMetrics,
} from "@/lib/experience-capabilities";

export interface SceneLifecycleProps {
  mode: Exclude<ResolvedRenderMode, "fallback">;
  resetSignal: number;
  onContextLost: () => void;
  onRenderError: () => void;
  onMetricsSample: (metrics: StageMetrics) => void;
}

export interface ExperienceLifecycleState {
  renderMode: ResolvedRenderMode;
  shouldRender: boolean;
  live: boolean;
  reducedMotion: boolean;
  failure: RendererFailure | null;
  status: "idle" | "loading" | "ready" | "fallback" | RendererFailure;
  notice?: string;
  metrics: StageMetrics | null;
  resetSignal: number;
  attemptKey: number;
  triggerReset: () => void;
  retry: () => void;
  reportFailure: (reason: RendererFailure) => void;
  handleMetricsSample: (metrics: StageMetrics) => void;
}

/**
 * Native direct-3D lifecycle controller shared by Monument, Topology, and Sanctum.
 * Automatically mounts the lazy-loaded WebGL2 scene after hydration without blocking
 * SSR or first paint, falling back transparently to static semantic content if WebGL2
 * is unavailable, Save-Data is active, loading fails, or the GPU context is lost.
 */
export function useExperienceLifecycle(): ExperienceLifecycleState {
  const [capabilities, setCapabilities] = useState<RuntimeCapabilities | null>(null);
  const [failure, setFailure] = useState<RendererFailure | null>(null);
  const [metrics, setMetrics] = useState<StageMetrics | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [attemptKey, setAttemptKey] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setCapabilities(probeRuntimeCapabilities(true));
    // Defer WebGL2 probe off the synchronous mount frame so HTML paints immediately.
    const tid = window.setTimeout(sync, 0);
    media.addEventListener("change", sync);
    return () => {
      window.clearTimeout(tid);
      media.removeEventListener("change", sync);
    };
  }, []);

  const resolution = capabilities
    ? resolveExperienceMode(capabilities)
    : { mode: "fallback" as const };
  const renderMode: ResolvedRenderMode = failure ? "fallback" : resolution.mode;
  const shouldRender = renderMode !== "fallback";
  const live = shouldRender && metrics !== null;
  const reducedMotion = capabilities?.prefersReducedMotion ?? false;

  const reportFailure = useCallback((reason: RendererFailure) => {
    setFailure(reason);
    setMetrics(null);
  }, []);

  const handleMetricsSample = useCallback((sample: StageMetrics) => {
    setMetrics(sample);
  }, []);

  const triggerReset = useCallback(() => {
    setResetSignal((n) => n + 1);
  }, []);

  const retry = useCallback(() => {
    setFailure(null);
    setMetrics(null);
    setAttemptKey((k) => k + 1);
    setCapabilities(probeRuntimeCapabilities(true));
  }, []);

  const status: ExperienceLifecycleState["status"] = failure
    ? failure
    : live
      ? "ready"
      : shouldRender
        ? "loading"
        : capabilities
          ? "fallback"
          : "idle";
  const notice = failure ? FAILURE_NOTICES[failure] : capabilities ? resolution.notice : undefined;

  return {
    renderMode,
    shouldRender,
    live,
    reducedMotion,
    failure,
    status,
    notice,
    metrics,
    resetSignal,
    attemptKey,
    triggerReset,
    retry,
    reportFailure,
    handleMetricsSample,
  };
}

function ImmersiveStageLoader<TSceneProps extends SceneLifecycleProps>({
  ready,
  loadScene,
  sceneProps,
  onFailure,
  className,
}: {
  ready: boolean;
  loadScene: () => Promise<{ default: ComponentType<TSceneProps> }>;
  sceneProps: Omit<TSceneProps, "onContextLost" | "onRenderError">;
  onFailure: (reason: RendererFailure) => void;
  className: string;
}) {
  const [Scene, setScene] = useState<ComponentType<TSceneProps> | null>(null);

  useEffect(() => {
    let current = true;
    void loadScene().then(
      (mod) => {
        if (current) setScene(() => mod.default);
      },
      () => {
        if (current) onFailure("chunk");
      },
    );
    return () => {
      current = false;
    };
  }, [loadScene, onFailure]);

  if (!Scene) return null;

  const fullProps = {
    ...sceneProps,
    onContextLost: () => onFailure("context"),
    onRenderError: () => onFailure("renderer"),
  } as TSceneProps;

  return (
    <div className={className} data-ready={ready}>
      <RendererBoundary onFailure={() => onFailure("renderer")}>
        <Scene {...fullProps} />
      </RendererBoundary>
    </div>
  );
}

/**
 * Lazy-mounts the dynamically imported 3D scene directly after hydration,
 * isolating chunk fetch errors, runtime exceptions, and WebGL context loss cleanly.
 */
export function ImmersiveStageHost<TSceneProps extends SceneLifecycleProps>({
  active,
  ready,
  attemptKey,
  loadScene,
  sceneProps,
  onFailure,
  className = "hero-renderer",
}: {
  active: boolean;
  ready: boolean;
  attemptKey: number;
  loadScene: () => Promise<{ default: ComponentType<TSceneProps> }>;
  sceneProps: Omit<TSceneProps, "onContextLost" | "onRenderError">;
  onFailure: (reason: RendererFailure) => void;
  className?: string;
}) {
  if (!active) return null;

  return (
    <ImmersiveStageLoader
      key={attemptKey}
      ready={ready}
      loadScene={loadScene}
      sceneProps={sceneProps}
      onFailure={onFailure}
      className={className}
    />
  );
}
