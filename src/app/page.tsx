import type { Metadata } from "next";
import { getAnnouncements } from "@/features/about/get-announcements";
import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
import { getEventMedia, getPhotos } from "@/lib/review-media";
import { getAboutSections } from "@/features/about/get-about-content";
import { getAllEvents, getEventAcademicYears } from "@/features/events/get-events";
import { HomePageSections } from "@/features/home/components/HomePageSections";
import { prepareHomeContent } from "@/features/home/home-content";
import { getPeople } from "@/features/people/get-people";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  const events = getAllEvents();
  const spotlightSlug = events.some((event) => event.slug === "prayatna-2025")
    ? "prayatna-2025"
    : undefined;
  const home = prepareHomeContent(
    events,
    getEventAcademicYears(),
    getAboutSections()[0]?.body ?? "",
    spotlightSlug,
  );
  const people = getPeople();
  const spotlightImage = home.activitySpotlight
    ? getEventMedia([home.activitySpotlight.slug])[home.activitySpotlight.slug]?.[0]
    : undefined;
  const activityPhoto = getPhotos("institution/activity")[0];

  return (
    <HomePageSections
      {...home}
      announcements={getAnnouncements()}
      facultySponsors={people.facultySponsors}
      officeBearersTerm={people.officeBearers.term}
      spotlightImage={spotlightImage}
      activityMediaSlot={
        activityPhoto ? (
          <ReviewPhoto image={activityPhoto} className="home-activity-photo" />
        ) : undefined
      }
    />
  );
}
