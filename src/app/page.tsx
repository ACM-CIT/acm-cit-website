import type { Metadata } from "next";
import { getAnnouncements } from "@/features/about/get-announcements";
import { OptimizedImage } from "@/components/ui/OptimizedImage";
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
  const aboutSections = getAboutSections();
  const home = prepareHomeContent(events, getEventAcademicYears(), aboutSections, spotlightSlug);
  const people = getPeople();
  const spotlightImage = home.activitySpotlight
    ? getEventMedia([home.activitySpotlight.slug])[home.activitySpotlight.slug]?.[0]
    : undefined;
  const campusPhoto = getPhotos("institution/campus").find(
    (image) => image.mediaKind === "photograph",
  );

  return (
    <HomePageSections
      {...home}
      announcements={getAnnouncements()}
      facultySponsors={people.facultySponsors}
      officeBearersTerm={people.officeBearers.term}
      spotlightImage={spotlightImage}
      campusMediaSlot={
        campusPhoto ? (
          <figure className="review-photo inst-campus-photo">
            <OptimizedImage
              src={campusPhoto.src}
              width={campusPhoto.width}
              height={campusPhoto.height}
              alt={campusPhoto.alt}
            />
            <figcaption>CIT main entrance arch · ACM CIT Student Chapter</figcaption>
          </figure>
        ) : undefined
      }
    />
  );
}
