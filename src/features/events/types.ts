export interface EventSpeaker {
  name: string;
  role?: string;
  organization?: string;
}

/** "day" for YYYY-MM-DD dates, "month" for YYYY-MM dates when the source gives no day. */
export type DatePrecision = "day" | "month";

export interface EventRecord {
  slug: string;
  title: string;
  /** ISO calendar date: YYYY-MM-DD, or YYYY-MM when only the month is known. */
  date: string;
  datePrecision: DatePrecision;
  /** Academic year the legacy archive grouped the event under, for example "2019-2020". */
  academicYear: string;
  description: string;
  speakers: EventSpeaker[];
  tags: string[];
  /** Markdown body. */
  body: string;
}
