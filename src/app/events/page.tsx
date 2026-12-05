import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
import { getPhotos } from "@/lib/review-media";
import type { Metadata } from "next";
import { EventArchiveList } from "@/features/events/components/EventArchiveList";
import { EventsTopologyExplorer } from "@/features/events/components/EventsTopologyExplorer";
import { YearNav } from "@/features/events/components/YearNav";
import { buildTopologyTracks } from "@/features/events/event-taxonomy";
import { getAllEvents, getEventAcademicYears } from "@/features/events/get-events";

export const metadata: Metadata = {
  alternates: { canonical: "/events/" },
  title: "Events",
  description:
    "Contests, hackathons, workshops, webinars, and ACM speaker programmes organised by the chapter.",
};

export default function EventsPage() {
  const allEvents = getAllEvents();
  const years = getEventAcademicYears();
  const tracks = buildTopologyTracks(allEvents);
  const eventPhoto = getPhotos("event/code-clash-2024").find(
    (image) => image.mediaKind === "photograph",
  );

  return (
    <EventsTopologyExplorer
      tracks={tracks}
      totalEvents={allEvents.length}
      fallbackSlot={eventPhoto ? <ReviewPhoto image={eventPhoto} /> : null}
      yearNavSlot={<YearNav academicYears={years} />}
    >
      <EventArchiveList events={allEvents} />
    </EventsTopologyExplorer>
  );
}
