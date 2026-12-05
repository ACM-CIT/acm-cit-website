import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
import { getApprovedPhotos, getPhotos } from "@/lib/review-media";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Markdown } from "@/components/ui/Markdown";
import { PageHeader } from "@/components/ui/PageHeader";
import type { EventRecord } from "@/features/events/types";
import { formatDate } from "@/lib/format-date";

export function EventDetail({ event }: { event: EventRecord }) {
  const media = getPhotos("event/" + event.slug);
  const photographs = media.filter((image) => image.mediaKind === "photograph");
  const artwork = media.filter((image) => image.mediaKind !== "photograph");

  return (
    <article className="bg-[var(--color-black)]">
      <PageHeader eyebrow={`Academic year ${event.academicYear}`} title={event.title}>
        <p className="text-sm font-medium text-[var(--color-amber-signal)] tabular-nums">
          <time dateTime={event.date}>{formatDate(event.date)}</time>
        </p>
      </PageHeader>

      <section className="py-12 sm:py-16">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="max-w-[68ch] lg:col-span-8">
              {photographs.length > 0 ? (
                <section aria-label="Event photographs" className="event-photo-gallery">
                  {photographs.slice(0, 2).map((image) => (
                    <ReviewPhoto key={image.src} image={image} />
                  ))}
                </section>
              ) : null}
              <Markdown source={event.body} />
              {artwork.length > 0 ? (
                <section aria-label="Event artwork" className="event-artwork-gallery">
                  <h2 className="eyebrow-label">Event material</h2>
                  {artwork.slice(0, 1).map((image) => (
                    <ReviewPhoto key={image.src} image={image} />
                  ))}
                </section>
              ) : null}
              {getApprovedPhotos("event/" + event.slug).length ? (
                <p className="mt-8">
                  <Link
                    prefetch={false}
                    href={`/gallery/album/${event.slug}/`}
                    className="amber-link"
                  >
                    View the event album
                  </Link>
                </p>
              ) : null}
            </div>

            <aside className="space-y-8 border-t border-[var(--color-line-strong)] pt-6 lg:col-span-4 lg:border-t-0 lg:border-l lg:border-[var(--color-line)] lg:pl-8 lg:pt-0">
              {event.speakers.length > 0 ? (
                <div>
                  <h2 className="text-xs font-medium text-[var(--color-amber-signal)]">
                    {event.speakers.length === 1 ? "Speaker" : "Speakers"}
                  </h2>
                  <ul className="mt-4 space-y-4">
                    {event.speakers.map((speaker) => (
                      <li
                        key={`${speaker.name}-${speaker.organization ?? ""}`}
                        className="border-t border-[var(--color-line)] pt-3 first:border-t-0 first:pt-0"
                      >
                        <p className="text-sm font-medium text-[var(--color-ink)]">
                          {speaker.name}
                        </p>
                        {speaker.role ? (
                          <p className="mt-0.5 text-sm text-[var(--color-ink-muted)]">
                            {speaker.role}
                          </p>
                        ) : null}
                        {speaker.organization ? (
                          <p className="mt-0.5 text-xs text-[var(--color-ink-subtle)]">
                            {speaker.organization}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {event.tags.length > 0 ? (
                <div className="border-t border-[var(--color-line)] pt-6">
                  <h2 className="text-xs font-medium text-[var(--color-ink-subtle)]">Topics</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {event.tags.map((tag) => (
                      <li
                        key={tag}
                        className="border-b border-[var(--color-line-strong)] pb-0.5 text-xs text-[var(--color-ink-muted)]"
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="space-y-2.5 border-t border-[var(--color-line)] pt-6 text-sm">
                <Link
                  prefetch={false}
                  href={`/events/year/${event.academicYear}/`}
                  className="amber-link block"
                >
                  More events from {event.academicYear} →
                </Link>
                <Link
                  prefetch={false}
                  href="/events/"
                  className="block text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
                >
                  Back to all documented events →
                </Link>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </article>
  );
}
