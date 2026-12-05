import Link from "next/link";
import type { EventRecord } from "@/features/events/types";
import { formatDate } from "@/lib/format-date";

export function EventCard({ event, headingLevel }: { event: EventRecord; headingLevel: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="event-card">
      <div className="event-card-meta">
        <time dateTime={event.date}>{formatDate(event.date)}</time>
        <span className="text-ink-subtle tabular-nums">{event.academicYear}</span>
      </div>
      <Heading>
        <Link prefetch={false} href={`/events/${event.slug}/`}>
          {event.title}
        </Link>
      </Heading>
      <p>{event.description}</p>
    </article>
  );
}
