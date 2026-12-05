import type { MetadataRoute } from "next";
import { NAV_ITEMS, SITE_ORIGIN } from "@/components/shell/navigation";
import { getAllEvents, getEventAcademicYears } from "@/features/events/get-events";
import { galleryHref, gallerySections, getGalleryCatalog } from "@/features/events/gallery-catalog";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...NAV_ITEMS.map(({ href }) => href),
    ...getAllEvents().map(({ slug }) => `/events/${slug}/`),
    ...getEventAcademicYears().map((year) => `/events/year/${year}/`),
    ...gallerySections(getGalleryCatalog()).map(galleryHref),
  ].map((route) => ({ url: new URL(route, SITE_ORIGIN).href }));
}
