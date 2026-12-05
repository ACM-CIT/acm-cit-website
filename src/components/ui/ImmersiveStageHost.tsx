"use client";

import { type ComponentType, useCallback, useEffect, useRef, useState } from "react";
import { RendererBoundary } from "@/components/ui/RendererBoundary";
import {
  FAILURE_NOTICES,
  probeRuntimeCapabilities,
  resolveExperienceMode,
  type ExperiencePreference,
  type RendererFailure,
  type ResolvedRenderMode,
  type RuntimeCapabilities,
  type StageMetrics,
} from "@/lib/experience-capabilities";

export interface SceneLifecycleProps {
  mode: Exclude<ResolvedRenderMode, "standard">;
  paused: boolean;
  resetSignal: number;
  onContextLost: () => void;
  onRenderError: () => void;
  onMetricsSample: (metrics: StageMetrics) => void;
}

export interface ExperienceLifecycleState {
  preference: ExperiencePreference;
  renderMode: ResolvedRenderMode;
  shouldRender: boolean;
  live: boolean;
  paused: boolean;
  reducedMotion: boolean;
  failure: RendererFailure | null;
  status: "idle" | "loading" | "ready" | RendererFailure;
  notice?: string;
  metrics: StageMetrics | null;
  resetSignal: number;
  attemptKey: number;
  selectPreference: (next: ExperiencePreference) => void;
  togglePaused: () => void;
  triggerReset: () => void;
  retry: () => void;
  reportFailure: (reason: RendererFailure) => void;
  handleMetricsSample: (metrics: StageMetrics) => void;
}

/**
 * Shared Standard-first WebGL lifecycle controller reused by Monument, Topology, and Sanctum.
 * Guarantees zero WebGL contexts or downloads until explicit Immersive 3D opt-in.
 */
export function useExperienceLifecycle(): ExperienceLifecycleState {
  const preferenceRef = useRef<ExperiencePreference>("standard");
  const [preference, setPreference] = useState<ExperiencePreference>("standard");
  const [capabilities, setCapabilities] = useState<RuntimeCapabilities | null>(null);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [motionConsent, setMotionConsent] = useState(false);
  const [failure, setFailure] = useState<RendererFailure | null>(null);
  const [metrics, setMetrics] = useState<StageMetrics | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [attemptKey, setAttemptKey] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPassive = () => {
      setCapabilities(probeRuntimeCapabilities(preferenceRef.current === "immersive"));
    };
    const onMotionChange = () => {
      setMotionConsent(false);
      if (media.matches) setPausedByUser(false);
      syncPassive();
    };
    const tid = window.setTimeout(syncPassive, 0);
    media.addEventListener("change", onMotionChange);
    return () => {
      window.clearTimeout(tid);
      media.removeEventListener("change", onMotionChange);
    };
  }, []);

  const resolution = capabilities
    ? resolveExperienceMode(preference, capabilities)
    : { mode: "standard" as const };
  const renderMode = failure ? "standard" : resolution.mode;
  const shouldRender = renderMode !== "standard";
  const live = shouldRender && metrics !== null;
  const reducedMotion = capabilities?.prefersReducedMotion ?? false;
  const paused = pausedByUser || (reducedMotion && !motionConsent);

  const selectPreference = useCallback((next: ExperiencePreference) => {
    preferenceRef.current = next;
    setPreference(next);
    setFailure(null);
    setMetrics(null);
    setPausedByUser(false);
    setMotionConsent(false);
    setAttemptKey((k) => k + 1);
    setCapabilities(probeRuntimeCapabilities(next === "immersive"));
  }, []);

  const reportFailure = useCallback((reason: RendererFailure) => {
    setFailure(reason);
    setMetrics(null);
  }, []);

  const handleMetricsSample = useCallback((sample: StageMetrics) => {
    setMetrics(sample);
  }, []);

  const togglePaused = useCallback(() => {
    setPausedByUser((prev) => {
      const currentlyPaused = prev || (reducedMotion && !motionConsent);
      setMotionConsent(currentlyPaused && reducedMotion);
      return !currentlyPaused;
    });
  }, [motionConsent, reducedMotion]);

  const triggerReset = useCallback(() => {
    setResetSignal((n) => n + 1);
  }, []);

  const retry = useCallback(() => {
    selectPreference("immersive");
  }, [selectPreference]);

  const status = failure ?? (live ? "ready" : shouldRender ? "loading" : "idle");
  const notice = failure ? FAILURE_NOTICES[failure] : resolution.notice;

  return {
    preference,
    renderMode,
    shouldRender,
    live,
    paused,
    reducedMotion,
    failure,
    status,
    notice,
    metrics,
    resetSignal,
    attemptKey,
    selectPreference,
    togglePaused,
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
    <div className={className} data-ready={ready} aria-hidden="true">
      <RendererBoundary onFailure={() => onFailure("renderer")}>
        <Scene {...fullProps} />
      </RendererBoundary>
    </div>
  );
}

/**
 * Lazy-mounts at most one dynamically imported 3D scene component when `active` is true,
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
