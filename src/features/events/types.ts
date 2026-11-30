export interface EventSpeaker {
  name: string;
  role?: string;
  organization?: string;
}

export interface EventRecord {
  slug: string;
  title: string;
  /** ISO calendar date, YYYY-MM-DD. */
  date: string;
  year: number;
  description: string;
  speakers: EventSpeaker[];
  tags: string[];
  /** Markdown body. */
  body: string;
}
