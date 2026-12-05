import { getAllEvents } from "@/features/events/get-events";
import { formatDate } from "@/lib/format-date";
import { getEventMedia } from "@/lib/review-media";
import type { ArchiveCatalog } from "@/lib/archive-preview";

export const dynamic = "force-static";

export function GET() {
  const events = getAllEvents();
  const catalog: ArchiveCatalog = {
    events: Object.fromEntries(
      events.map(({ slug, title, date }) => [slug, [slug, title, formatDate(date)]]),
    ),
    media: Object.fromEntries(
      Object.entries(getEventMedia(events.map(({ slug }) => slug))).map(([slug, images]) => [
        slug,
        images?.slice(0, 1),
      ]),
    ),
  };
  return Response.json(catalog);
}
