import Link from "next/link";
import { galleryHref, galleryPaths, ALBUMS_PER_PAGE } from "@/features/events/gallery-catalog";
import type { GalleryAlbum, GalleryCatalog } from "@/features/events/gallery-catalog";
import { OptimizedImage } from "@/components/ui/OptimizedImage";

export function GalleryPages({ paths, current }: { paths: string[][]; current: number }) {
  if (paths.length < 2) return null;
  return (
    <nav className="gallery-pagination" aria-label="Gallery pages">
      {paths.map((path, index) => (
        <a
          key={index}
          href={galleryHref(path)}
          aria-current={current === index ? "page" : undefined}
        >
          <span className="sr-only">Page </span>
          {index + 1}
        </a>
      ))}
    </nav>
  );
}

export function GalleryIndex({
  albums,
  filters,
  selected = [],
  page = 0,
}: {
  albums: GalleryAlbum[];
  filters: GalleryCatalog["filters"];
  selected?: string[];
  page?: number;
}) {
  const [kind, id] = selected;
  const filtered = albums.filter(({ event, track }) =>
    kind === "year" ? event.academicYear === id : kind === "programme" ? track === id : true,
  );
  const visible = filtered.slice(page * ALBUMS_PER_PAGE, (page + 1) * ALBUMS_PER_PAGE);
  return (
    <section className="gallery-container">
      <header className="gallery-intro">
        <h1>Chapter in pictures</h1>
        <p>Inside the labs, lecture halls and competitions of ACM CIT.</p>
      </header>
      <nav className="gallery-filters" aria-label="Filter albums">
        <Link href="/gallery/" prefetch={false} aria-current={!kind ? "page" : undefined}>
          All albums
        </Link>
        {filters.years.map((year) => (
          <a
            key={year}
            href={galleryHref(["year", year])}
            aria-current={kind === "year" && id === year ? "page" : undefined}
          >
            {year}
          </a>
        ))}
        {filters.tracks.map((track) => (
          <a
            key={track.id}
            href={galleryHref(["programme", track.id])}
            aria-current={kind === "programme" && id === track.id ? "page" : undefined}
          >
            {track.shortLabel}
          </a>
        ))}
      </nav>
      <p className="gallery-result">
        {filtered.length} {filtered.length === 1 ? "album" : "albums"}
      </p>
      <ul className="gallery-covers">
        {visible.map(({ event, images, cover }, index) => (
          <li key={event.slug}>
            <a className="gallery-cover" href={galleryHref(["album", event.slug])}>
              <div className="gallery-cover-picture" data-format={cover.mediaKind}>
                <OptimizedImage
                  src={cover.src}
                  alt={cover.alt}
                  width={cover.width}
                  height={cover.height}
                  srcSet={
                    cover.smallSrc
                      ? [
                          `${cover.smallSrc} ${cover.smallWidth}w`,
                          cover.coverSrc ? `${cover.coverSrc} ${cover.coverWidth}w` : null,
                          `${cover.src} ${cover.width}w`,
                        ]
                          .filter(Boolean)
                          .join(", ")
                      : undefined
                  }
                  sizes="(max-width: 600px) 94vw, (max-width: 1023px) 48vw, 600px"
                  priority={index === 0}
                />
              </div>
              <div className="gallery-cover-label">
                <span>
                  {event.academicYear} <span aria-hidden="true">/</span> {images.length}{" "}
                  {images.length === 1 ? "image" : "images"}
                </span>
                <h2>{event.title}</h2>
              </div>
            </a>
          </li>
        ))}
      </ul>
      <GalleryPages
        paths={galleryPaths(selected, filtered.length, ALBUMS_PER_PAGE)}
        current={page}
      />
    </section>
  );
}
