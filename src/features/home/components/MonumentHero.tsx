import Link from "next/link";
import { MonumentExperience } from "@/features/home/components/MonumentExperience";
import type { MonumentStratumSummary } from "@/features/home/types";

export function MonumentHero({
  strata,
  totalEvents,
  yearRangeLabel,
}: {
  strata: readonly MonumentStratumSummary[];
  totalEvents: number;
  yearRangeLabel: string;
}) {
  return (
    <MonumentExperience strata={strata} totalEvents={totalEvents} yearRangeLabel={yearRangeLabel}>
      <p className="hero-kicker">ACM Student Chapter at Coimbatore Institute of Technology</p>

      <h1 id="hero-heading" className="hero-h1">
        Computing, together.
      </h1>

      <p className="hero-lead">
        A student-led computing community at CIT since 2008. Explore the people, programmes and
        ideas that shaped the chapter.
      </p>

      <div className="hero-actions">
        <Link prefetch={false} href="/events/" className="h-btn h-btn-p">
          Browse {totalEvents} events
        </Link>
        <Link prefetch={false} href="/gallery/" className="h-btn h-btn-s">
          View event photographs
        </Link>
      </div>
    </MonumentExperience>
  );
}
