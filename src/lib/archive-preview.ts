export type ArchiveEventPreview = readonly [slug: string, title: string, dateLabel: string];

export interface ReviewImage {
  src: string;
  smallSrc?: string;
  smallWidth?: number;
  coverSrc?: string;
  coverWidth?: number;
  width: number;
  height: number;
  alt: string;
  mediaKind: "photograph" | "poster" | "graphic";
  credit?: string;
  video?: { src: string; captions?: string };
}

export type EventMedia = Readonly<Partial<Record<string, readonly ReviewImage[]>>>;

export interface ArchiveCatalog {
  events: Readonly<Partial<Record<string, ArchiveEventPreview>>>;
  media: EventMedia;
}
