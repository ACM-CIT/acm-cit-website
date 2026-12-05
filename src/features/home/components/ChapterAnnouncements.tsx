import Link from "next/link";
import type { ChapterAnnouncementItem } from "@/features/home/types";

export interface ChapterAnnouncementsProps {
  items: readonly ChapterAnnouncementItem[];
}

export function ChapterAnnouncements({ items }: ChapterAnnouncementsProps) {
  if (items.length === 0) return null;

  return (
    <aside aria-labelledby="chapter-notices-heading" className="border-t border-line-strong pt-5">
      <h3 id="chapter-notices-heading" className="text-sm font-medium text-amber-signal">
        Chapter notices
      </h3>
      <ul className="mt-4 space-y-4">
        {items.map((item) => (
          <li key={item.id} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium text-ink">{item.title}</p>
              <span className="text-xs text-ink-subtle tabular-nums">{item.publishedDate}</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.summary}</p>
            {item.href && item.ctaLabel ? (
              <p className="mt-2">
                <Link prefetch={false} href={item.href} className="amber-link">
                  {item.ctaLabel} →
                </Link>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </aside>
  );
}
