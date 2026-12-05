import Link from "next/link";
import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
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
  return (
    <section aria-labelledby="recent-sessions-heading" className="hb-section bg-black">
      <div className="hb-wrap">
        <div className="hb-row">
          <div>
            <p className="eyebrow-label">Archive, 2019–2026</p>
            <h2 id="recent-sessions-heading" className="hb-h2 mt-2">
              Chapter life, in focus
            </h2>
          </div>
          <Link prefetch={false} href="/events/" className="h-btn h-btn-s shrink-0">
            Explore all {totalEvents} events
          </Link>
        </div>

        {activitySpotlight ? (
          <article className="archive-spotlight">
            <div className="archive-spotlight-copy">
              <p className="eyebrow-label">From the {activitySpotlight.academicYear} archive</p>
              <h3>
                <Link prefetch={false} href={`/events/${activitySpotlight.slug}/`}>
                  {activitySpotlight.title}
                </Link>
              </h3>
              <p>{activitySpotlight.description}</p>
              <div className="archive-spotlight-meta">
                <time dateTime={activitySpotlight.date}>{activitySpotlight.formattedDate}</time>
                <span>{activitySpotlight.academicYear}</span>
                <Link
                  prefetch={false}
                  href={`/events/${activitySpotlight.slug}/`}
                  className="amber-link"
                >
                  Read record →
                </Link>
              </div>
            </div>
            {spotlightImage ? (
              <ReviewPhoto image={spotlightImage} className="archive-spotlight-photo" />
            ) : null}
          </article>
        ) : null}

        <div className="hb-subgrid archive-recent">
          {leadEvent ? (
            <article className="feat-spot lg:col-span-5">
              <div>
                <div className="feat-spot-meta">
                  <time dateTime={leadEvent.date}>{leadEvent.formattedDate}</time>
                  <span>{leadEvent.academicYear}</span>
                </div>

                <h3>
                  <Link prefetch={false} href={`/events/${leadEvent.slug}/`}>
                    {leadEvent.title}
                  </Link>
                </h3>

                <p>{leadEvent.description}</p>
              </div>

              <div className="hb-foot">
                <span>{leadEvent.tags.slice(0, 3).join(" · ")}</span>
                <span className="font-medium text-amber-signal">Read notes →</span>
              </div>
            </article>
          ) : null}

          <ul className="feat-list lg:col-span-7">
            {secondaryEvents.map((event) => (
              <li key={event.slug}>
                <article className="feat-card">
                  <div className="feat-card-meta">
                    <time dateTime={event.date}>{event.formattedDate}</time>
                    <span>{event.academicYear}</span>
                  </div>
                  <h3>
                    <Link prefetch={false} href={`/events/${event.slug}/`}>
                      {event.title}
                    </Link>
                  </h3>
                  <p>{event.description}</p>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
