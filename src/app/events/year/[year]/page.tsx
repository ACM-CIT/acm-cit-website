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
    description: `ACM CIT Student Chapter events in the ${year} academic year.`,
  };
}

export default async function EventYearPage({ params }: YearPageProps) {
  const { year } = await params;
  const events = getEventsByAcademicYear(year);
  if (events.length === 0) notFound();
  return (
    <>
      <PageHeader eyebrow="Archive" title={`Events in ${year}`}>
        <p>Academic year {year}.</p>
      </PageHeader>
      <Container>
        <div className="flex flex-col gap-8 py-10">
          <YearNav academicYears={getEventAcademicYears()} currentAcademicYear={year} />
          <EventList events={events} headingLevel={2} />
        </div>
      </Container>
    </>
  );
}
