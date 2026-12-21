import Link from "next/link";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
import type { ReviewImage } from "@/lib/archive-preview";
import type { HomeEventSummary } from "@/features/home/types";

export interface FeaturedArchiveShowcaseProps {
  leadEvent: HomeEventSummary | null;
  activitySpotlight: HomeEventSummary | null;
  spotlightImage?: ReviewImage;
  secondaryEvents: readonly HomeEventSummary[];
  totalEvents: number;
}

export function FeaturedArchiveShowcase({
  leadEvent,
  activitySpotlight,
  spotlightImage,
  secondaryEvents,
  totalEvents,
}: FeaturedArchiveShowcaseProps) {
  const recent = leadEvent ? [leadEvent, ...secondaryEvents] : secondaryEvents;

  return (
    <section aria-labelledby="recent-sessions-heading" className="hb-section bg-black">
      <div className="hb-wrap">
        <div className="hb-row">
          <h2 id="recent-sessions-heading" className="hb-h2">
            Chapter life, in focus
          </h2>
          <Link prefetch={false} href="/events/" className="h-btn h-btn-s shrink-0">
            All {totalEvents} events
          </Link>
        </div>

        {activitySpotlight ? (
          <article className="archive-spotlight">
            <div className="archive-spotlight-copy">
              <p className="eyebrow-label">{activitySpotlight.academicYear}</p>
              <h3>
                <a href={`/events/${activitySpotlight.slug}/`}>{activitySpotlight.title}</a>
              </h3>
              <p>{activitySpotlight.description}</p>
              <div className="archive-spotlight-meta">
                <time dateTime={activitySpotlight.date}>{activitySpotlight.formattedDate}</time>
                <a href={`/events/${activitySpotlight.slug}/`} className="amber-link">
                  Read record →
                </a>
              </div>
            </div>
            {spotlightImage ? (
              <figure className="review-photo archive-spotlight-photo">
                <OptimizedImage
                  src={spotlightImage.coverSrc ?? spotlightImage.src}
                  width={spotlightImage.coverWidth ?? spotlightImage.width}
                  height={
                    spotlightImage.coverWidth
                      ? Math.round(
                          (spotlightImage.height * spotlightImage.coverWidth) /
                            spotlightImage.width,
                        )
                      : spotlightImage.height
                  }
                  alt={spotlightImage.alt}
                />
                <figcaption>
                  {activitySpotlight.title} on-campus session · ACM CIT Student Chapter
                </figcaption>
              </figure>
            ) : null}
          </article>
        ) : null}

        <ul className="feat-list mt-8">
          {recent.map((event) => (
            <li key={event.slug} className="feat-card">
              <div className="feat-card-meta">
                <time dateTime={event.date}>{event.formattedDate}</time>
                <span>{event.academicYear}</span>
              </div>
              <h3>
                <a href={`/events/${event.slug}/`}>{event.title}</a>
              </h3>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
