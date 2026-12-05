import type { Metadata } from "next";
import { SanctumExperience } from "@/features/events/components/SanctumExperience";
import { buildChronicleChapters } from "@/features/events/event-taxonomy";
import { getAllEvents, getEventAcademicYears } from "@/features/events/get-events";

export const metadata: Metadata = {
  alternates: { canonical: "/chronicle/" },
  title: "Chronicle",
  description:
    "Spatial exhibition of documented ACM CIT Student Chapter programmes across seven academic years.",
};

export default function ChroniclePage() {
  const events = getAllEvents();
  const chapters = buildChronicleChapters(events, getEventAcademicYears());

  return <SanctumExperience chapters={chapters} totalEventCount={events.length} />;
}
