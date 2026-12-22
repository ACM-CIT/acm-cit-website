"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { ArchiveEventSelection } from "@/components/ui/ArchiveEventSelection";
import { ImmersiveStageHost, useExperienceLifecycle } from "@/components/ui/ImmersiveStageHost";
import { useArchiveCatalog } from "@/components/ui/useArchiveCatalog";
import { SanctumStandardVisual } from "@/features/events/components/SanctumFallbackStage";
import type { ChronicleYearChapter } from "@/features/events/event-taxonomy";
import type { SanctumSceneProps } from "@/features/events/sanctum/SanctumScene";
import type { EventMedia } from "@/lib/archive-preview";

const EMPTY_MEDIA: EventMedia = {};

const loadSanctumScene = () => import("@/features/events/sanctum/SanctumScene");

void dynamic(loadSanctumScene, { ssr: false });

export interface SanctumExperienceProps {
  chapters: readonly ChronicleYearChapter[];
  totalEventCount: number;
}

export function SanctumExperience({ chapters, totalEventCount }: SanctumExperienceProps) {
  const lifecycle = useExperienceLifecycle();
  const { catalog } = useArchiveCatalog(true);
  const media = catalog?.media ?? EMPTY_MEDIA;

  const [activeYearIndex, setActiveYearIndex] = useState<number | null>(null);
  const [hoveredYearIndex, setHoveredYearIndex] = useState<number | null>(null);
  const [corridorDepth, setCorridorDepth] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);

  const inspectedChapter = chapters[activeYearIndex ?? 0] ?? chapters[0];
  const hudChapter =
    activeYearIndex !== null
      ? (chapters[activeYearIndex] ?? null)
      : hoveredYearIndex !== null
        ? (chapters[hoveredYearIndex] ?? null)
        : null;

  const selectBay = useCallback((index: number | null) => {
    setActiveYearIndex(index);
    setHoveredYearIndex(null);
    setZoomLevel(1);
    if (index === null) setCorridorDepth(0);
  }, []);

  const handleScrubCorridor = useCallback((deltaDepth: number) => {
    setActiveYearIndex(null);
    setHoveredYearIndex(null);
    setCorridorDepth((prev) => Math.max(0, Math.min(1, Number((prev + deltaDepth).toFixed(3)))));
  }, []);

  const handleResetView = useCallback(() => {
    setCorridorDepth(0);
    setZoomLevel(1);
    setActiveYearIndex(null);
    setHoveredYearIndex(null);
    lifecycle.triggerReset();
  }, [lifecycle]);

  const sceneProps = useMemo<Omit<SanctumSceneProps, "onContextLost" | "onRenderError">>(
    () => ({
      mode: lifecycle.renderMode === "fallback" ? "full" : lifecycle.renderMode,
      resetSignal: lifecycle.resetSignal,
      onMetricsSample: lifecycle.handleMetricsSample,
      chapters,
      media,
      activeYearIndex,
      hoveredYearIndex,
      corridorDepth,
      zoomLevel,
      onScrubCorridor: handleScrubCorridor,
      onZoomChange: setZoomLevel,
      onResetView: handleResetView,
      onSelectYear: selectBay,
      onHoverYear: (index: number | null) => {
        setHoveredYearIndex(index);
      },
    }),
    [
      activeYearIndex,
      chapters,
      corridorDepth,
      handleResetView,
      handleScrubCorridor,
      hoveredYearIndex,
      lifecycle.handleMetricsSample,
      lifecycle.renderMode,
      lifecycle.resetSignal,
      media,
      selectBay,
      zoomLevel,
    ],
  );

  return (
    <div
      data-render-mode={lifecycle.live ? lifecycle.renderMode : "fallback"}
      data-corridor-depth={corridorDepth.toFixed(2)}
      data-camera-zoom={zoomLevel.toFixed(2)}
      data-active-bay={activeYearIndex !== null ? String(activeYearIndex) : "overview"}
      data-renderer-status={lifecycle.status}
      data-renderer-backend={lifecycle.live ? (lifecycle.metrics?.backend ?? "webgl2") : "none"}
      data-renderer-draws={lifecycle.live ? String(lifecycle.metrics?.drawCalls ?? 0) : "0"}
    >
      <header className="chronicle-masthead border-b border-line bg-black py-7 sm:py-9">
        <div className="hb-wrap">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-muted">
                Coimbatore Institute of Technology · Historical Exhibition
              </p>
              <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
                Chronicle of Chapter Programmes
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
                {totalEventCount} documented sessions mapped across seven academic terms. Choose a
                year waypoint below or swipe through the exhibition corridor.
              </p>
            </div>

            <a href="#chronicle-archive" className="h-btn h-btn-s shrink-0 self-start lg:self-end">
              Skip to chronological archive
            </a>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <div
              className="heritage-index chronicle-waypoints"
              role="group"
              aria-label="Sanctum year waypoints"
            >
              {chapters.map((chapter, idx) => (
                <button
                  key={chapter.academicYear}
                  type="button"
                  className="yr-btn"
                  aria-pressed={activeYearIndex === idx}
                  onClick={() => selectBay(idx)}
                  onMouseEnter={() => setHoveredYearIndex(idx)}
                  onMouseLeave={() => setHoveredYearIndex(null)}
                >
                  <span>{chapter.shortLabel}</span>
                  <span>{chapter.eventCount}</span>
                </button>
              ))}
            </div>

            {lifecycle.notice ? (
              <div className="stage-fallback-note" role="status">
                <span>{lifecycle.notice}</span>
                {lifecycle.failure !== null ? (
                  <button type="button" className="amber-link text-xs" onClick={lifecycle.retry}>
                    Retry 3D
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <section
        aria-label="Spatial Sanctum corridor viewport"
        className={
          lifecycle.shouldRender
            ? "sanctum-viewport sanctum-viewport-live"
            : "sanctum-viewport sanctum-viewport-standard"
        }
      >
        <div className={lifecycle.shouldRender ? "absolute inset-0" : "hb-wrap py-8 sm:py-10"}>
          {!lifecycle.live ? (
            <SanctumStandardVisual
              chapters={chapters}
              activeYearIndex={activeYearIndex}
              media={media}
            />
          ) : null}

          <ImmersiveStageHost
            active={lifecycle.shouldRender}
            ready={lifecycle.live}
            attemptKey={lifecycle.attemptKey}
            loadScene={loadSanctumScene}
            sceneProps={sceneProps}
            onFailure={lifecycle.reportFailure}
            className="hero-renderer"
          />

          {lifecycle.live ? (
            <div className="sanctum-hud-caption" aria-hidden="true">
              <div className="sanctum-hud-meta">
                {hudChapter ? (
                  <>
                    <span className="sanctum-hud-eyebrow">
                      {hudChapter.bayCode} · {hudChapter.academicYear} · {hudChapter.eventCount}{" "}
                      {hudChapter.eventCount === 1 ? "session" : "sessions"}
                    </span>
                    <span className="sanctum-hud-title">{hudChapter.featuredEvent.title}</span>
                  </>
                ) : (
                  <>
                    <span className="sanctum-hud-eyebrow">
                      2019–2026 · {totalEventCount} sessions · {chapters.length} terms
                    </span>
                    <span className="sanctum-hud-title">Spatial Sanctum corridor overview</span>
                  </>
                )}
              </div>
              <span className="sanctum-hud-hint">Swipe to walk · Tap an exhibit</span>
            </div>
          ) : null}
        </div>
      </section>

      <div className="bg-obsidian py-7 sm:py-9">
        <div className="hb-wrap space-y-14">
          {inspectedChapter ? (
            <aside
              aria-label="Selected academic year dossier"
              className="chronicle-dossier min-w-0 border-t-2 border-amber-core pt-5"
              data-chronicle-selection={inspectedChapter.academicYear}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-amber-signal tabular-nums">
                    {inspectedChapter.bayCode} · {inspectedChapter.academicYear} ·{" "}
                    {inspectedChapter.eventCount}{" "}
                    {inspectedChapter.eventCount === 1 ? "session" : "sessions"}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-medium tracking-tight text-ink">
                    <Link
                      prefetch={false}
                      href={`/events/${inspectedChapter.featuredEvent.slug}/`}
                      className="hover:text-amber-signal"
                    >
                      {inspectedChapter.featuredEvent.title}
                    </Link>
                  </h2>
                </div>
                <Link prefetch={false} href={inspectedChapter.href} className="amber-link shrink-0">
                  Open {inspectedChapter.academicYear} archive →
                </Link>
              </div>

              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted">
                {inspectedChapter.featuredEvent.description}
              </p>

              <div
                className="mt-4 flex flex-wrap gap-2"
                role="group"
                aria-label="Exhibit navigation"
              >
                <button
                  className="h-btn h-btn-s h-btn-compact disabled:opacity-45"
                  type="button"
                  disabled={(activeYearIndex ?? 0) === 0}
                  onClick={() => selectBay((activeYearIndex ?? 0) - 1)}
                >
                  Previous exhibit
                </button>
                <button
                  className="h-btn h-btn-s h-btn-compact"
                  type="button"
                  onClick={() => selectBay(null)}
                >
                  Overview
                </button>
                <button
                  className="h-btn h-btn-s h-btn-compact disabled:opacity-45"
                  type="button"
                  disabled={(activeYearIndex ?? 0) >= chapters.length - 1}
                  onClick={() => selectBay((activeYearIndex ?? 0) + 1)}
                >
                  Next exhibit
                </button>
              </div>
              <ArchiveEventSelection
                events={inspectedChapter.eventTitles.map(({ slug, title, formattedDate }) => [
                  slug,
                  title,
                  formattedDate,
                ])}
                media={media}
              />
            </aside>
          ) : null}

          <section id="chronicle-archive" aria-labelledby="chronicle-index-heading">
            <div className="border-b border-line pb-5">
              <h2 id="chronicle-index-heading" className="hb-h2">
                Full chronological index
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-ink-muted">
                Browse events by academic year.
              </p>
            </div>

            <ol className="divide-y divide-line border-b border-line">
              {chapters.map((chapter) => (
                <li
                  key={chapter.academicYear}
                  className="grid min-w-0 gap-4 py-6 sm:grid-cols-12 sm:items-start"
                >
                  <div className="min-w-0 sm:col-span-3">
                    <p className="text-xs font-medium text-amber-signal tabular-nums">
                      {chapter.bayCode}
                    </p>
                    <p className="mt-1 font-display text-lg font-medium text-ink tabular-nums">
                      <Link
                        prefetch={false}
                        href={chapter.href}
                        className="hover:text-amber-signal"
                      >
                        {chapter.academicYear}
                      </Link>
                    </p>
                    <p className="mt-0.5 text-xs text-ink-subtle tabular-nums">
                      {chapter.eventCount} {chapter.eventCount === 1 ? "session" : "sessions"}
                    </p>
                  </div>

                  <ul className="min-w-0 space-y-1.5 sm:col-span-9">
                    {chapter.eventTitles.map((item) => (
                      <li
                        key={item.slug}
                        className="flex min-w-0 flex-wrap items-baseline justify-between gap-2 text-sm"
                      >
                        <Link
                          prefetch={false}
                          href={`/events/${item.slug}/`}
                          className="min-w-0 text-ink-muted hover:text-amber-signal"
                        >
                          {item.title}
                        </Link>
                        <span className="shrink-0 text-xs text-ink-subtle tabular-nums">
                          {item.formattedDate}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {lifecycle.live ? "Interactive Sanctum is ready." : "Showing the exhibition overview."}
      </p>
    </div>
  );
}
