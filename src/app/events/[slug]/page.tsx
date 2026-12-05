import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetail } from "@/features/events/components/EventDetail";
import { getAllEvents, getEventBySlug } from "@/features/events/get-events";

interface EventPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllEvents().map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const event = getEventBySlug((await params).slug);
  return event
    ? {
        title: event.title,
        description: event.description,
        alternates: { canonical: `/events/${event.slug}/` },
      }
    : {};
}

export default async function EventPage({ params }: EventPageProps) {
  const event = getEventBySlug((await params).slug);
  if (!event) notFound();
  return <EventDetail event={event} />;
}
