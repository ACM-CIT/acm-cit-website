import Link from "next/link";
import { formatDate } from "@/lib/format-date";
import type { EventRecord } from "@/features/events/types";

/** Compact complete-archive view; detail pages own the longer event descriptions. */
export function EventArchiveList({ events }: { events: readonly EventRecord[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line [&_a]:grid [&_a]:gap-1 [&_a]:py-4 [&_a:hover]:text-acm-blue-strong sm:[&_a]:grid-cols-[10rem_1fr] sm:[&_a]:items-baseline [&_span]:font-semibold [&_time]:text-sm [&_time]:text-ink-muted">
      {events.map((event) => (
        <li key={event.slug}>
          <Link href={`/events/${event.slug}/`}>
            <time dateTime={event.date}>{formatDate(event.date)}</time>
            <span>{event.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
