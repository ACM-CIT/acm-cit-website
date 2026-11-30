const DISPLAY_FORMAT = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Formats an ISO calendar date (YYYY-MM-DD) for display, independent of the build machine's time zone. */
export function formatDate(isoDate: string): string {
  return DISPLAY_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}
