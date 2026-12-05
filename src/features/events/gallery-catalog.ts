import { buildTopologyTracks, classifyEventTrack } from "@/features/events/event-taxonomy";
import { getAllEvents } from "@/features/events/get-events";
import { getApprovedPhotos } from "@/lib/review-media";

export const ALBUMS_PER_PAGE = 6;
export const IMAGES_PER_PAGE = 12;

export function getGalleryCatalog() {
  const events = getAllEvents();
  const albums = events.flatMap((event) => {
    const images = getApprovedPhotos("event/" + event.slug);
    const cover = images.find((image) => image.mediaKind === "photograph") ?? images[0];
    return cover ? [{ event, images, cover, track: classifyEventTrack(event.tags) }] : [];
  });
  const filters = {
    years: [...new Set(albums.map(({ event }) => event.academicYear))],
    tracks: buildTopologyTracks(events).filter(({ id }) =>
      albums.some(({ track }) => track === id),
    ),
  };
  return { albums, filters };
}

export type GalleryCatalog = ReturnType<typeof getGalleryCatalog>;
export type GalleryAlbum = GalleryCatalog["albums"][number];

export function galleryPaths(prefix: string[], count: number, limit: number): string[][] {
  const total = Math.max(1, Math.ceil(count / limit));
  return Array.from({ length: total }, (_, index) =>
    index === 0 ? prefix : [...prefix, "page", String(index + 1)],
  );
}

export function galleryHref(segments: string[]): string {
  return segments.length ? "/gallery/" + segments.join("/") + "/" : "/gallery/";
}

export function gallerySections(catalog: GalleryCatalog) {
  const { albums, filters } = catalog;
  return [
    ...galleryPaths([], albums.length, ALBUMS_PER_PAGE).slice(1),
    ...filters.years.flatMap((year) =>
      galleryPaths(
        ["year", year],
        albums.filter(({ event }) => event.academicYear === year).length,
        ALBUMS_PER_PAGE,
      ),
    ),
    ...filters.tracks.flatMap((track) =>
      galleryPaths(
        ["programme", track.id],
        albums.filter((album) => album.track === track.id).length,
        ALBUMS_PER_PAGE,
      ),
    ),
    ...albums.flatMap(({ event, images }) =>
      galleryPaths(["album", event.slug], images.length, IMAGES_PER_PAGE),
    ),
  ];
}
