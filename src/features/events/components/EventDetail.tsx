import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Markdown } from "@/components/ui/Markdown";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatDate } from "@/lib/format-date";
import type { EventRecord } from "@/features/events/types";

export function EventDetail({ event }: { event: EventRecord }) {
  return (
    <article>
      <PageHeader eyebrow={`Event · ${event.academicYear}`} title={event.title}>
        <p>
          <time dateTime={event.date}>{formatDate(event.date)}</time>
        </p>
      </PageHeader>
      <Container>
        <div className="grid gap-10 py-10 lg:grid-cols-[2fr_1fr]">
          <Markdown source={event.body} />
          <aside className="flex flex-col gap-6">
            {event.speakers.length > 0 ? (
              <section aria-labelledby="speakers-heading">
                <h2 id="speakers-heading" className="text-sm font-semibold text-ink uppercase">
                  {event.speakers.length === 1 ? "Speaker" : "Speakers"}
                </h2>
                <ul className="mt-3 flex flex-col gap-3">
                  {event.speakers.map((speaker) => (
                    <li key={speaker.name} className="rounded-lg bg-surface-muted p-4">
                      <p className="font-semibold text-ink">{speaker.name}</p>
                      {speaker.role ? (
                        <p className="text-sm text-ink-muted">{speaker.role}</p>
                      ) : null}
                      {speaker.organization ? (
                        <p className="text-sm text-ink-muted">{speaker.organization}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <p>
              <Link
                href={`/events/year/${event.academicYear}/`}
                className="font-medium text-acm-blue-strong underline underline-offset-4"
              >
                More events from {event.academicYear}
              </Link>
            </p>
          </aside>
        </div>
      </Container>
    </article>
  );
}
