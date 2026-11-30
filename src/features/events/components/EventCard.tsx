import Link from "next/link";
import { formatDate } from "@/lib/format-date";
import type { EventRecord } from "@/features/events/types";

export function EventCard({ event, headingLevel }: { event: EventRecord; headingLevel: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="relative flex h-full flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-acm-blue">
      <p className="text-sm text-ink-muted">
        <time dateTime={event.date}>{formatDate(event.date)}</time>
      </p>
      <Heading className="mt-2 text-lg font-semibold text-ink">
        <Link href={`/events/${event.slug}/`} className="after:absolute after:inset-0">
          {event.title}
        </Link>
      </Heading>
      <p className="mt-2 text-ink-muted">{event.description}</p>
    </article>
  );
}
