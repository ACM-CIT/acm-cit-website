import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { EventList } from "@/features/events/components/EventList";
import { YearNav } from "@/features/events/components/YearNav";
import { getEventAcademicYears, getEventsByAcademicYear } from "@/features/events/get-events";

// The [year] segment holds an academic year such as "2019-2020".
interface YearPageProps {
  params: Promise<{ year: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getEventAcademicYears().map((year) => ({ year }));
}

export async function generateMetadata({ params }: YearPageProps): Promise<Metadata> {
  const { year } = await params;
  return {
    title: `Events in ${year}`,
    alternates: { canonical: `/events/year/${year}/` },
    description: `ACM CIT Student Chapter events in the ${year} academic year.`,
  };
}

export default async function EventYearPage({ params }: YearPageProps) {
  const { year } = await params;
  const events = getEventsByAcademicYear(year);
  if (events.length === 0) notFound();
  return (
    <>
      <PageHeader eyebrow="Documented academic term" title={`Events in ${year}`}>
        <p>
          {events.length} documented {events.length === 1 ? "event" : "events"} from academic year{" "}
          {year}.
        </p>
      </PageHeader>
      <Container>
        <div className="flex flex-col gap-8 py-10">
          <YearNav academicYears={getEventAcademicYears()} currentAcademicYear={year} />
          <section aria-label={`Events recorded in ${year}`} className="year-archive-intro">
            <p className="eyebrow-label">A year in chapter life</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Browse source event records in date order. Archival photographs and posters appear
              with each individual event record where verified media is available.
            </p>
          </section>
          <EventList events={events} headingLevel={2} />
        </div>
      </Container>
    </>
  );
}
