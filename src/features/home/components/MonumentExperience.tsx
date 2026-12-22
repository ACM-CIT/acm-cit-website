"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import { ArchiveEventSelection } from "@/components/ui/ArchiveEventSelection";
import { ImmersiveStageHost, useExperienceLifecycle } from "@/components/ui/ImmersiveStageHost";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { useArchiveCatalog } from "@/components/ui/useArchiveCatalog";
import type { MonumentSceneProps } from "@/features/home/monument/MonumentScene";
import type { MonumentStratumSummary } from "@/features/home/types";

const loadMonumentScene = () => import("@/features/home/monument/MonumentScene");

void dynamic(loadMonumentScene, { ssr: false });

export interface MonumentExperienceProps {
  children: ReactNode;
  strata: readonly MonumentStratumSummary[];
  totalEvents: number;
  yearRangeLabel: string;
}

export function MonumentExperience({
  children,
  strata,
  totalEvents,
  yearRangeLabel,
}: MonumentExperienceProps) {
  const stage = useExperienceLifecycle();
  const [activeYearIndex, setActiveYearIndex] = useState<number | null>(null);
  const [hoveredYearIndex, setHoveredYearIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  const inspectedStratum = activeYearIndex !== null ? (strata[activeYearIndex] ?? null) : null;
  const { catalog, unavailable } = useArchiveCatalog(activeYearIndex !== null);

  function selectYear(index: number) {
    setActiveYearIndex(index);
    setHoveredYearIndex(null);
    setZoomLevel(1);
  }

  const handleResetView = useCallback(() => {
    setActiveYearIndex(null);
    setHoveredYearIndex(null);
    setZoomLevel(1);
    stage.triggerReset();
  }, [stage]);

  const sceneProps = useMemo<Omit<MonumentSceneProps, "onContextLost" | "onRenderError">>(
    () => ({
      mode: stage.renderMode === "fallback" ? "full" : stage.renderMode,
      resetSignal: stage.resetSignal,
      onMetricsSample: stage.handleMetricsSample,
      strata,
      totalEventCount: totalEvents,
      activeYearIndex,
      hoveredYearIndex,
      manualYaw: 0,
      zoomLevel,
      onZoomChange: setZoomLevel,
      onResetView: handleResetView,
      onSelectYear: (index: number) => {
        selectYear(index);
      },
      onHoverYear: (index: number | null) => {
        setHoveredYearIndex(index);
      },
    }),
    [
      activeYearIndex,
      handleResetView,
      hoveredYearIndex,
      stage.handleMetricsSample,
      stage.renderMode,
      stage.resetSignal,
      strata,
      totalEvents,
      zoomLevel,
    ],
  );

  return (
    <section
      aria-labelledby="hero-heading"
      className="hero-sec"
      data-render-mode={stage.live ? stage.renderMode : "fallback"}
      data-camera-zoom={zoomLevel.toFixed(2)}
      data-renderer-status={stage.status}
      data-renderer-backend={stage.live ? (stage.metrics?.backend ?? "webgl2") : "none"}
      data-renderer-draws={stage.live ? String(stage.metrics?.drawCalls ?? 0) : "0"}
    >
      <div className="hero-grid-shell">
        <div className="monument-copy">{children}</div>

        <div className="monument-console">
          <div className="monument-year-index">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-xs text-ink-subtle">
              <span>Archive ({yearRangeLabel})</span>
              <span className="tabular-nums text-ink-muted">
                {totalEvents} sessions · {strata.length} terms
              </span>
            </div>

            <div className="heritage-index" role="group" aria-label="Academic year strata">
              {strata.map((stratum, idx) => (
                <button
                  key={stratum.academicYear}
                  type="button"
                  className="yr-btn"
                  aria-pressed={activeYearIndex === idx}
                  onClick={() => selectYear(idx)}
                  onMouseEnter={() => setHoveredYearIndex(idx)}
                  onMouseLeave={() => setHoveredYearIndex(null)}
                >
                  <span>{stratum.shortLabel}</span>
                  <span>{stratum.eventCount}</span>
                </button>
              ))}
            </div>

            <div
              className="mt-4 border-t border-line pt-3"
              data-monument-selection={inspectedStratum?.academicYear ?? "overview"}
            >
              {inspectedStratum ? (
                <>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p role="status" className="text-sm font-medium text-amber-signal">
                      {inspectedStratum.academicYear} · {inspectedStratum.eventCount} events
                    </p>
                    <Link
                      prefetch={false}
                      href={"/events/year/" + inspectedStratum.academicYear + "/"}
                      className="amber-link text-sm"
                    >
                      View year archive
                    </Link>
                  </div>
                  {catalog ? (
                    <ArchiveEventSelection
                      events={inspectedStratum.eventSlugs.flatMap((slug) => {
                        const event = catalog.events[slug];
                        return event ? [event] : [];
                      })}
                      media={catalog.media}
                    />
                  ) : (
                    <p className="mt-2 text-sm text-ink-muted">
                      {unavailable
                        ? "Open the year archive to read these records."
                        : "Loading event records..."}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-ink-muted">Choose an academic year.</p>
              )}
            </div>

            {stage.notice ? (
              <div className="stage-fallback-note" role="status">
                <span>{stage.notice}</span>
                {stage.failure !== null ? (
                  <button type="button" className="amber-link text-xs" onClick={stage.retry}>
                    Retry 3D
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="hero-stage order-2">
          {!stage.live ? (
            <div data-standard-stage="monument" className="monument-standard">
              <OptimizedImage
                src="/images/experiences/monument-still.webp"
                alt="Meridian Observatory architectural spire representing seven documented academic years at ACM CIT"
                width={1280}
                height={960}
                priority
                className="stage-still-img"
              />
              <p className="monument-standard-caption">
                {inspectedStratum
                  ? `${inspectedStratum.academicYear} · ${inspectedStratum.eventCount} sessions selected`
                  : `${strata.length} academic terms stacked across ${yearRangeLabel}`}
              </p>
            </div>
          ) : null}

          <ImmersiveStageHost
            active={stage.shouldRender}
            ready={stage.live}
            attemptKey={stage.attemptKey}
            loadScene={loadMonumentScene}
            sceneProps={sceneProps}
            onFailure={stage.reportFailure}
            className="hero-renderer"
          />
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {stage.live
          ? "Interactive Monument is ready."
          : "Showing the chapter archive as an academic-year monument."}
      </p>
    </section>
  );
}
