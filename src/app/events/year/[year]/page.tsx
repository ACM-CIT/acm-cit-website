import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { EventList } from "@/features/events/components/EventList";
import { YearNav } from "@/features/events/components/YearNav";
import { getEventYears, getEventsByYear } from "@/features/events/get-events";

interface YearPageProps {
  params: Promise<{ year: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getEventYears().map((year) => ({ year: String(year) }));
}

export async function generateMetadata({ params }: YearPageProps): Promise<Metadata> {
  const { year } = await params;
  return { title: `Events in ${year}`, description: `ACM CIT Student Chapter events in ${year}.` };
}

export default async function EventYearPage({ params }: YearPageProps) {
  const year = Number((await params).year);
  const events = getEventsByYear(year);
  if (events.length === 0) notFound();
  return (
    <>
      <PageHeader eyebrow="Archive" title={`Events in ${year}`} />
      <Container>
        <div className="flex flex-col gap-8 py-10">
          <YearNav years={getEventYears()} currentYear={year} />
          <EventList events={events} />
        </div>
      </Container>
    </>
  );
}
