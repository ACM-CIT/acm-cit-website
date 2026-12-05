import Link from "next/link";
import { GalleryLightboxTrigger } from "@/features/events/components/GalleryLightboxTrigger";
import { GalleryPages } from "@/features/events/components/GalleryIndex";
import { galleryPaths, IMAGES_PER_PAGE } from "@/features/events/gallery-catalog";
import type { GalleryAlbum as Album } from "@/features/events/gallery-catalog";
import { formatDate } from "@/lib/format-date";

export function GalleryAlbum({ album, page = 0 }: { album: Album; page?: number }) {
  const { event, images } = album;
  const start = page * IMAGES_PER_PAGE;
  return (
    <section className="gallery-container">
      <header className="gallery-intro gallery-album-intro">
        <Link href="/gallery/" prefetch={false} className="amber-link">
          All albums
        </Link>
        <h1>{event.title}</h1>
        <div className="gallery-album-meta">
          <time dateTime={event.date}>{formatDate(event.date)}</time>
          <a href={`/events/${event.slug}/`} className="amber-link">
            Read the event record
          </a>
        </div>
      </header>
      <GalleryLightboxTrigger title={event.title}>
        <ul className="gallery-photo-grid">
          {images.slice(start, start + IMAGES_PER_PAGE).map((image) => (
            <li key={image.src}>
              <figure>
                <a href={image.src} data-gallery-image data-caption={image.alt}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Sized offline derivatives. */}
                  <img
                    src={image.smallSrc ?? image.src}
                    srcSet={
                      image.smallSrc
                        ? `${image.smallSrc} ${image.smallWidth}w, ${image.src} ${image.width}w`
                        : undefined
                    }
                    sizes="(max-width: 620px) 91vw, 47vw"
                    width={image.width}
                    height={image.height}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </a>
                <figcaption>{image.alt}</figcaption>
                {image.video ? (
                  <video
                    controls
                    preload="none"
                    poster={image.smallSrc ?? image.src}
                    aria-label={image.alt}
                  >
                    <source src={image.video.src} />
                    {image.video.captions ? (
                      <track
                        kind="captions"
                        src={image.video.captions}
                        srcLang="en"
                        label="English"
                        default
                      />
                    ) : null}
                  </video>
                ) : null}
              </figure>
            </li>
          ))}
        </ul>
      </GalleryLightboxTrigger>
      <GalleryPages
        paths={galleryPaths(["album", event.slug], images.length, IMAGES_PER_PAGE)}
        current={page}
      />
    </section>
  );
}
