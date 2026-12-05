import { OptimizedImage } from "@/components/ui/OptimizedImage";

export interface ChapterBrandLockupProps {
  variant?: "header" | "footer" | "compact";
  decorativeEmblems?: boolean;
}

/**
 * Centralized brand lockup displaying both owner-supplied institutional emblems verbatim
 * with original colors, transparency, exact proportions, and guaranteed contrast backing.
 */
export function ChapterBrandLockup({
  variant = "header",
  decorativeEmblems = false,
}: ChapterBrandLockupProps) {
  const sz =
    variant === "footer"
      ? "h-10 w-auto object-contain"
      : variant === "compact"
        ? "h-7 w-auto object-contain"
        : "h-8 w-auto object-contain sm:h-9";

  return (
    <span className="brand-row">
      <span className="brand-imgs">
        <span className="brand-cit-wrap">
          <OptimizedImage
            src="/images/brand/cit-logo.png"
            alt={decorativeEmblems ? "" : "Coimbatore Institute of Technology official seal"}
            width={223}
            height={226}
            priority={variant === "header"}
            className={sz}
          />
        </span>
        <OptimizedImage
          src="/images/brand/acm-logo.png"
          alt={decorativeEmblems ? "" : "Association for Computing Machinery emblem"}
          width={148}
          height={148}
          priority={variant === "header"}
          className={`${sz} shrink-0`}
        />
      </span>
      <span className="brand-sep" aria-hidden="true" />
      <span className="brand-txt">
        <span className="brand-title">ACM CIT Student Chapter</span>
        <span className="brand-sub">Coimbatore Institute of Technology</span>
      </span>
    </span>
  );
}
