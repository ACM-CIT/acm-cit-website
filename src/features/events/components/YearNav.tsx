import Link from "next/link";

export function YearNav({
  years,
  currentYear,
}: {
  years: readonly number[];
  currentYear?: number;
}) {
  return (
    <nav aria-label="Event archive by year">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/events/"
            aria-current={currentYear === undefined ? "page" : undefined}
            className="inline-block rounded-full border border-line px-4 py-1.5 text-sm font-medium text-ink-muted hover:border-acm-blue hover:text-ink aria-[current=page]:border-acm-blue-strong aria-[current=page]:bg-acm-blue-strong aria-[current=page]:text-white"
          >
            All years
          </Link>
        </li>
        {years.map((year) => (
          <li key={year}>
            <Link
              href={`/events/year/${year}/`}
              aria-current={year === currentYear ? "page" : undefined}
              className="inline-block rounded-full border border-line px-4 py-1.5 text-sm font-medium text-ink-muted hover:border-acm-blue hover:text-ink aria-[current=page]:border-acm-blue-strong aria-[current=page]:bg-acm-blue-strong aria-[current=page]:text-white"
            >
              {year}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
