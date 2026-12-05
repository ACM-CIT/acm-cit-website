import Link from "next/link";
import { classifyEventTrack } from "@/features/events/event-taxonomy";
import type { EventRecord } from "@/features/events/types";
import { formatDate } from "@/lib/format-date";

/** Compact complete-archive view; detail pages own the longer event descriptions. */
export function EventArchiveList({ events }: { events: readonly EventRecord[] }) {
  return (
    <ul className="archive-ledger">
      {events.map((event) => (
        <li key={event.slug} data-track={classifyEventTrack(event.tags)}>
          <Link prefetch={false} href={`/events/${event.slug}/`}>
            <time dateTime={event.date}>{formatDate(event.date)}</time>
            <span className="yr">{event.academicYear}</span>
            <span className="ttl">{event.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
