"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useMemo, useState } from "react";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { useArchiveCatalog } from "@/components/ui/useArchiveCatalog";
import { ArchiveEventSelection } from "@/components/ui/ArchiveEventSelection";
import { CameraControlBar } from "@/components/ui/CameraControlBar";
import { ExperienceSelector } from "@/components/ui/ExperienceSelector";
import { ImmersiveStageHost, useExperienceLifecycle } from "@/components/ui/ImmersiveStageHost";
import type { EventTrackId, TopologyTrackSummary } from "@/features/events/event-taxonomy";
import type { TopologySceneProps } from "@/features/events/topology/TopologyScene";

const loadTopologyScene = () => import("@/features/events/topology/TopologyScene");

void dynamic(loadTopologyScene, { ssr: false });

export interface EventsTopologyExplorerProps {
  tracks: readonly TopologyTrackSummary[];
  totalEvents: number;
  fallbackSlot: ReactNode;
  yearNavSlot: ReactNode;
  children: ReactNode;
}

export function EventsTopologyExplorer({
  tracks,
  totalEvents,
  fallbackSlot,
  yearNavSlot,
  children,
}: EventsTopologyExplorerProps) {
  const stage = useExperienceLifecycle();
  const [selectedTrackIndex, setSelectedTrackIndex] = useState<number | null>(null);
  const [hoveredTrackIndex, setHoveredTrackIndex] = useState<number | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [manualYaw, setManualYaw] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);

  const maxZoom = selectedTrackIndex === null ? 1.15 : 1.36;
  const activeTrack = selectedTrackIndex !== null ? (tracks[selectedTrackIndex] ?? null) : null;
  const { catalog, unavailable } = useArchiveCatalog(selectedTrackIndex !== null);
  const selectedEvent = selectedSlug ? catalog?.events[selectedSlug] : undefined;
  const selectTrack = useCallback((index: number | null, slug: string | null = null) => {
    setSelectedTrackIndex(index);
    setSelectedSlug(slug);
    setHoveredTrackIndex(null);
    setZoomLevel(1);
  }, []);
  const visibleCount = activeTrack ? activeTrack.eventCount : totalEvents;
  const activeFilterId: EventTrackId | "all" = activeTrack?.id ?? "all";

  const handleResetView = useCallback(() => {
    selectTrack(null);
    setManualYaw(0);
    setZoomLevel(1);
    stage.triggerReset();
  }, [selectTrack, stage]);

  const sceneProps = useMemo<Omit<TopologySceneProps, "onContextLost" | "onRenderError">>(
    () => ({
      mode: stage.renderMode === "standard" ? "full" : stage.renderMode,
      paused: stage.paused,
      resetSignal: stage.resetSignal,
      onMetricsSample: stage.handleMetricsSample,
      tracks,
      activeTrackIndex: selectedTrackIndex,
      hoveredTrackIndex,
      manualYaw,
      zoomLevel,
      activeSlug: selectedSlug,
      onSelectTrack: selectTrack,
      onSelectEvent: selectTrack,
      onHoverTrack: (idx: number | null) => {
        setHoveredTrackIndex(idx);
      },
    }),
    [
      hoveredTrackIndex,
      manualYaw,
      selectedTrackIndex,
      selectedSlug,
      selectTrack,
      stage.handleMetricsSample,
      stage.paused,
      stage.renderMode,
      stage.resetSignal,
      tracks,
      zoomLevel,
    ],
  );

  return (
    <div
      data-experience-pref={stage.preference}
      data-experience-mode={stage.live ? stage.renderMode : "standard"}
      data-experience-paused={stage.paused}
      data-camera-yaw={manualYaw.toFixed(2)}
      data-camera-zoom={zoomLevel.toFixed(2)}
      data-renderer-status={stage.status}
      data-renderer-backend={stage.live ? (stage.metrics?.backend ?? "webgl2") : "none"}
      data-renderer-draws={stage.live ? String(stage.metrics?.drawCalls ?? 0) : "0"}
    >
      <section aria-labelledby="events-heading" className="topo-sec">
        <div className="topo-shell">
          <div className="topo-intro">
            <h1
              id="events-heading"
              className="mt-2 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl"
            >
              Events
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-muted">
              {totalEvents} documented sessions across hackathons, coding contests, technical labs,
              and speaker talks. Filter any cluster or open the 3D topology map.
            </p>

            <div className="topo-mode">
              <ExperienceSelector
                groupName="topology-experience-mode"
                ariaLabel="Events Topology visual mode"
                preference={stage.preference}
                resolvedMode={stage.renderMode}
                paused={stage.paused}
                notice={stage.notice}
                showRetry={stage.failure !== null}
                onChangePreference={stage.selectPreference}
                onTogglePaused={stage.togglePaused}
                onResetView={handleResetView}
                onRetry={stage.retry}
              />
              {stage.live ? (
                <CameraControlBar
                  ariaLabel="Topology 3D camera controls"
                  onRotateLeft={() =>
                    setManualYaw((y) => Math.max(-1.5, Number((y - 0.25).toFixed(2))))
                  }
                  onRotateRight={() =>
                    setManualYaw((y) => Math.min(1.5, Number((y + 0.25).toFixed(2))))
                  }
                  onZoomIn={() =>
                    setZoomLevel((z) => Math.min(maxZoom, Number((z + 0.15).toFixed(2))))
                  }
                  onZoomOut={() =>
                    setZoomLevel((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))
                  }
                  canZoomIn={zoomLevel < maxZoom}
                  canZoomOut={zoomLevel > 0.71}
                />
              ) : null}
            </div>
          </div>

          <div className="topo-inspector">
            <div>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Filter by activity format"
              >
                <button
                  type="button"
                  className="t-btn"
                  aria-pressed={selectedTrackIndex === null}
                  onClick={() => selectTrack(null)}
                >
                  All tracks ({totalEvents})
                </button>
                {tracks.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    className="t-btn"
                    aria-pressed={selectedTrackIndex === track.index}
                    onClick={() => selectTrack(track.index)}
                    onMouseEnter={() => setHoveredTrackIndex(track.index)}
                    onMouseLeave={() => setHoveredTrackIndex(null)}
                  >
                    {track.shortLabel} ({track.eventCount})
                  </button>
                ))}
              </div>

              <p role="status" className="mt-4 text-sm text-ink-muted tabular-nums">
                Showing {visibleCount} of {totalEvents} documented events
                {activeTrack ? ` in ${activeTrack.label}` : ""}.
              </p>

              {activeTrack ? (
                <div
                  className="mt-3 border-t border-line pt-3"
                  data-topology-selection={activeTrack.id}
                >
                  <p className="topo-track-description">{activeTrack.summary}</p>
                  <ul
                    className="topology-event-picker"
                    aria-label="Events in the selected programme"
                  >
                    {activeTrack.eventSlugs
                      .flatMap((slug) => {
                        const event = catalog?.events[slug];
                        return event ? [event] : [];
                      })
                      .map(([slug, title]) => (
                        <li key={slug}>
                          <button
                            className="t-btn"
                            type="button"
                            data-event-slug={slug}
                            aria-pressed={selectedSlug === slug}
                            onClick={() => selectTrack(activeTrack.index, slug)}
                          >
                            {title}
                          </button>
                        </li>
                      ))}
                  </ul>
                  {!catalog ? (
                    <p className="text-sm text-ink-muted">
                      {unavailable
                        ? "Browse matching sessions in the event archive below."
                        : "Loading event records..."}
                    </p>
                  ) : null}
                  {selectedEvent && catalog ? (
                    <div aria-label="Selected event" data-selected-event={selectedEvent[0]}>
                      <ArchiveEventSelection events={[selectedEvent]} media={catalog.media} />
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="mt-3 text-sm text-ink-muted">
                  Select a programme to browse its events and photographs.
                </p>
              )}
            </div>
          </div>

          <div className="topo-stage order-2">
            {!stage.live ? (
              <div data-standard-stage="topology" className="topology-standard">
                <div className="topology-standard-media">
                  {fallbackSlot ?? (
                    <OptimizedImage
                      src="/images/experiences/topology-still.webp"
                      alt="Four-cluster event topology map representing Hackathons, Coding Contests, Workshops, and Speaker Programmes"
                      width={1280}
                      height={960}
                      priority
                      className="stage-still-img"
                    />
                  )}
                </div>
                <ol
                  className="topology-standard-tracks topology-programme-chart"
                  aria-label="Programme clusters"
                >
                  {tracks.map((track) => (
                    <li key={track.id}>
                      <button
                        type="button"
                        aria-pressed={selectedTrackIndex === track.index}
                        onClick={() => selectTrack(track.index)}
                        onMouseEnter={() => setHoveredTrackIndex(track.index)}
                        onMouseLeave={() => setHoveredTrackIndex(null)}
                      >
                        <span>{track.shortLabel}</span>
                        <span>
                          {track.eventCount}
                          <span className="sr-only"> events</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className="programme-bar"
                          style={{
                            width: `${(track.eventCount / Math.max(...tracks.map(({ eventCount }) => eventCount), 1)) * 100}%`,
                          }}
                        />
                      </button>
                    </li>
                  ))}
                </ol>
                {activeTrack ? (
                  <div className="topology-standard-feature">
                    <div className="topology-focus-card">
                      <p className="eyebrow-label">
                        {activeTrack.label} · {activeTrack.eventCount} records
                      </p>
                      <p className="mt-1 text-sm text-ink-muted">{activeTrack.summary}</p>
                      {selectedEvent ? (
                        <Link
                          prefetch={false}
                          href={`/events/${selectedEvent[0]}/`}
                          className="amber-link mt-2 inline-block"
                        >
                          {selectedEvent[1]} · {selectedEvent[2]} →
                        </Link>
                      ) : activeTrack.exampleSlug ? (
                        <Link
                          prefetch={false}
                          href={`/events/${activeTrack.exampleSlug}/`}
                          className="amber-link mt-2 inline-block"
                        >
                          Explore {activeTrack.exampleTitle} →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <ImmersiveStageHost
              active={stage.shouldRender}
              ready={stage.live}
              attemptKey={stage.attemptKey}
              loadScene={loadTopologyScene}
              sceneProps={sceneProps}
              onFailure={stage.reportFailure}
              className="hero-renderer"
            />
          </div>
        </div>
      </section>

      <section aria-label="Chapter event archive" className="hb-section bg-obsidian">
        <div className="hb-wrap space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
            <div>
              <h2 className="font-display text-2xl font-medium tracking-tight text-ink">
                Event archive
              </h2>
              <p className="mt-1 text-sm text-ink-muted">Browse sessions from newest to oldest.</p>
            </div>
            <Link prefetch={false} href="/chronicle/" className="amber-link shrink-0">
              View 7-year chronicle →
            </Link>
          </div>

          {yearNavSlot}

          <div data-track-filter={activeFilterId}>{children}</div>
        </div>
      </section>

      <p className="sr-only" aria-live="polite">
        {stage.live ? `Interactive Topology is open.` : "Showing the programme overview."}
      </p>
    </div>
  );
}
