import type { ImgHTMLAttributes } from "react";

export interface OptimizedImageProps extends Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt"
> {
  src: string;
  alt: string;
  priority?: boolean;
  fill?: boolean;
}

/**
 * Native static image boundary compatible with static export (`output: "export"`,
 * `images: { unoptimized: true }`). Avoids pulling Next.js's client image runtime
 * into static routes while preserving sizing, priority, and accessibility attributes.
 */
export function OptimizedImage({
  src,
  alt,
  width,
  height,
  priority = false,
  fill = false,
  className,
  style,
  decoding = "async",
  loading,
  fetchPriority,
  ...rest
}: OptimizedImageProps) {
  const fillStyle = fill
    ? {
        position: "absolute" as const,
        inset: 0,
        height: "100%",
        width: "100%",
        ...style,
      }
    : style;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- Static export serves unoptimized assets directly via native <img> with zero client runtime JS.
    <img
      src={src}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      decoding={decoding}
      loading={loading ?? (priority ? "eager" : "lazy")}
      fetchPriority={fetchPriority ?? (priority ? "high" : undefined)}
      className={className}
      style={fillStyle}
      {...rest}
    />
  );
}
