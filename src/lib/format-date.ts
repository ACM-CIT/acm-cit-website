const DAY_FORMAT = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const MONTH_FORMAT = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Formats an ISO calendar date for display, independent of the build machine's time zone.
 * YYYY-MM-DD shows the day; YYYY-MM shows only month and year, so no precision is invented.
 */
export function formatDate(isoDate: string): string {
  if (/^\d{4}-\d{2}$/.test(isoDate)) {
    return MONTH_FORMAT.format(new Date(`${isoDate}-01T00:00:00Z`));
  }
  return DAY_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}
