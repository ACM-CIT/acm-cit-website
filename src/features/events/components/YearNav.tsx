import Link from "next/link";

const PILL_CLASS =
  "inline-block rounded-full border border-line px-4 py-1.5 text-sm font-medium text-ink-muted hover:border-acm-blue hover:text-ink aria-[current=page]:border-acm-blue-strong aria-[current=page]:bg-acm-blue-strong aria-[current=page]:text-white";

export function YearNav({
  academicYears,
  currentAcademicYear,
}: {
  academicYears: readonly string[];
  currentAcademicYear?: string;
}) {
  return (
    <nav aria-label="Event archive by academic year">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/events/"
            aria-current={currentAcademicYear === undefined ? "page" : undefined}
            className={PILL_CLASS}
          >
            All years
          </Link>
        </li>
        {academicYears.map((academicYear) => (
          <li key={academicYear}>
            <Link
              href={`/events/year/${academicYear}/`}
              aria-current={academicYear === currentAcademicYear ? "page" : undefined}
              className={PILL_CLASS}
            >
              {academicYear}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
