import { EventCard } from "@/features/events/components/EventCard";
import type { EventRecord } from "@/features/events/types";

export function EventList({
  events,
  headingLevel,
}: {
  events: readonly EventRecord[];
  headingLevel: 2 | 3;
}) {
  if (events.length === 0) {
    return <p className="text-ink-muted">No events are recorded for this period.</p>;
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.slug}>
          <EventCard event={event} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
