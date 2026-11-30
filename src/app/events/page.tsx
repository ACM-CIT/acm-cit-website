import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { EventArchiveList } from "@/features/events/components/EventArchiveList";
import { YearNav } from "@/features/events/components/YearNav";
import { getAllEvents, getEventAcademicYears } from "@/features/events/get-events";

export const metadata: Metadata = {
  title: "Events",
  description: "Events organised by the ACM CIT Student Chapter.",
};

export default function EventsPage() {
  return (
    <>
      <PageHeader eyebrow="Archive" title="Events">
        <p>Contests, hackathons, workshops and speaker programmes organised by the chapter.</p>
      </PageHeader>
      <Container>
        <div className="flex flex-col gap-8 py-10">
          <YearNav academicYears={getEventAcademicYears()} />
          <EventArchiveList events={getAllEvents()} />
        </div>
      </Container>
    </>
  );
}
