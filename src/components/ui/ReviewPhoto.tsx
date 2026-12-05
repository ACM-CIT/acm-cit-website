import type { ReviewImage } from "@/lib/archive-preview";

export function ReviewPhoto({
  image,
  className = "",
  loading = "lazy",
}: {
  image: ReviewImage;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  return (
    <figure className={"review-photo " + className} data-media-kind={image.mediaKind}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Pre-sized local image derivatives. */}
      <img
        src={image.src}
        srcSet={
          image.smallSrc
            ? `${image.smallSrc} ${image.smallWidth}w, ${image.src} ${image.width}w`
            : undefined
        }
        sizes="(max-width: 640px) 90vw, 480px"
        width={image.width}
        height={image.height}
        loading={loading}
        decoding="async"
        alt={image.alt}
      />
      <figcaption>
        {image.alt}
        {image.credit ? <span className="review-photo-credit">{image.credit}</span> : null}
      </figcaption>
    </figure>
  );
}
