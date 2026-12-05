import Link from "next/link";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
import type { ChronicleYearChapter } from "@/features/events/event-taxonomy";
import type { EventMedia } from "@/lib/archive-preview";

export function SanctumStandardVisual({
  chapters,
  activeYearIndex,
  media,
}: {
  chapters: readonly ChronicleYearChapter[];
  activeYearIndex: number | null;
  media: EventMedia;
}) {
  const isOverview = activeYearIndex === null;
  const featuredChapter = chapters[activeYearIndex ?? 0];
  const featuredMediaList =
    featuredChapter?.eventTitles.flatMap(({ slug }) => media[slug] ?? []) ?? [];
  const featuredPhoto =
    featuredMediaList.find((image) => image.mediaKind === "photograph") ?? featuredMediaList[0];
  const showTermPhoto = !isOverview && featuredPhoto !== undefined;

  if (!featuredChapter) return null;

  return (
    <div data-standard-stage="sanctum" className="sanctum-standard">
      <article className="sanctum-standard-feature">
        <div className="sanctum-standard-copy">
          <p className="eyebrow-label">
            {isOverview
              ? `${chapters.length} academic terms · 2019–2026 · Focus ${featuredChapter.bayCode}`
              : `${featuredChapter.bayCode} · ${featuredChapter.academicYear} · ${featuredChapter.eventCount} ${featuredChapter.eventCount === 1 ? "session" : "sessions"}`}
          </p>
          <h2 className="mt-2.5 font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            <Link
              prefetch={false}
              href={`/events/${featuredChapter.featuredEvent.slug}/`}
              className="hover:text-amber-signal"
            >
              {featuredChapter.featuredEvent.title}
            </Link>
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
            {featuredChapter.featuredEvent.description}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link
              prefetch={false}
              href={`/events/${featuredChapter.featuredEvent.slug}/`}
              className="amber-link"
            >
              Read session record →
            </Link>
            <Link
              prefetch={false}
              href={featuredChapter.href}
              className="text-ink-muted transition-colors hover:text-ink"
            >
              Open {featuredChapter.academicYear} archive →
            </Link>
          </div>
        </div>
        <div className="sanctum-standard-visual">
          {showTermPhoto ? (
            <ReviewPhoto image={featuredPhoto} />
          ) : (
            <OptimizedImage
              src="/images/experiences/sanctum-still.webp"
              alt="Spatial Sanctum corridor displaying seven obsidian monolith bays from 2019-2020 through 2025-2026"
              width={1280}
              height={720}
              priority
              className="sanctum-standard-still"
            />
          )}
        </div>
      </article>
    </div>
  );
}
