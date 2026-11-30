import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { EventList } from "@/features/events/components/EventList";
import { getAllEvents } from "@/features/events/get-events";

const RECENT_EVENT_COUNT = 3;

export default function HomePage() {
  const recentEvents = getAllEvents().slice(0, RECENT_EVENT_COUNT);
  return (
    <>
      <section className="border-b border-line bg-surface-muted">
        <Container>
          <div className="py-16 sm:py-24">
            <p className="text-sm font-semibold tracking-wide text-acm-blue-strong uppercase">
              Association for Computing Machinery
            </p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-ink sm:text-5xl">
              ACM Student Chapter, Coimbatore Institute of Technology
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-ink-muted">
              Since 2008, the chapter has organised coding contests, hackathons, workshops and ACM
              speaker programmes for the student community of CIT.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/events/"
                className="rounded-md bg-acm-blue-strong px-5 py-2.5 font-semibold text-white hover:bg-ink"
              >
                Browse events
              </Link>
              <Link
                href="/about/"
                className="rounded-md border border-line bg-surface px-5 py-2.5 font-semibold text-ink hover:border-acm-blue"
              >
                About the chapter
              </Link>
            </div>
          </div>
        </Container>
      </section>
      <Container>
        <section aria-labelledby="recent-heading" className="py-12">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recent-heading" className="text-2xl font-bold text-ink">
              Recent events
            </h2>
            <Link
              href="/events/"
              className="font-medium text-acm-blue-strong underline underline-offset-4"
            >
              All events
            </Link>
          </div>
          <div className="mt-6">
            <EventList events={recentEvents} headingLevel={3} />
          </div>
        </section>
      </Container>
    </>
  );
}
