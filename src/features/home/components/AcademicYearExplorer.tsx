import Link from "next/link";
import type { HomeYearSummary } from "@/features/home/types";

export function AcademicYearExplorer({
  yearSummaries,
}: {
  yearSummaries: readonly HomeYearSummary[];
}) {
  return (
    <section
      aria-labelledby="year-index-heading"
      className="hb-section hb-section-compact bg-black"
    >
      <div className="hb-wrap">
        <div className="hb-row">
          <h2 id="year-index-heading" className="hb-h2">
            Browse by academic year
          </h2>
          <Link prefetch={false} href="/chronicle/" className="amber-link shrink-0">
            Open exhibition →
          </Link>
        </div>

        <nav aria-label="Academic year archive index" className="mt-6">
          <ul className="pill-nav">
            {yearSummaries.map((year) => (
              <li key={year.academicYear}>
                <a href={`/events/year/${year.academicYear}/`}>
                  {year.academicYear} ({year.eventCount})
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
