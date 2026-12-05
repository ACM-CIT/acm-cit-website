import type { ArchiveEventPreview, EventMedia } from "@/lib/archive-preview";
import { ReviewPhoto } from "@/components/ui/ReviewPhoto";

export function ArchiveEventSelection({
  events,
  media,
}: {
  events: readonly ArchiveEventPreview[];
  media: EventMedia;
}) {
  const photos = events
    .flatMap(([slug]) => media[slug] ?? [])
    .filter((image) => image.mediaKind === "photograph")
    .slice(0, 2);
  return (
    <>
      <ul className="archive-selection">
        {events.map(([slug, title, date]) => (
          <li key={slug}>
            <a href={"/events/" + slug + "/"}>{title}</a>
            <span>{date}</span>
          </li>
        ))}
      </ul>
      {photos.length > 0 ? (
        <div className="review-photo-strip">
          {photos.map((image) => (
            <ReviewPhoto key={image.src} image={image} loading="eager" />
          ))}
        </div>
      ) : null}
    </>
  );
}
