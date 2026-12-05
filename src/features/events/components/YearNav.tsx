import Link from "next/link";

export function YearNav({
  academicYears,
  currentAcademicYear,
}: {
  academicYears: readonly string[];
  currentAcademicYear?: string;
}) {
  return (
    <nav aria-label="Event archive by academic year">
      <ul className="pill-nav flex flex-wrap gap-2">
        <li>
          <Link
            prefetch={false}
            href="/events/"
            aria-current={currentAcademicYear === undefined ? "page" : undefined}
          >
            All years
          </Link>
        </li>
        {academicYears.map((academicYear) => (
          <li key={academicYear}>
            <Link
              prefetch={false}
              href={`/events/year/${academicYear}/`}
              aria-current={academicYear === currentAcademicYear ? "page" : undefined}
            >
              {academicYear}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
