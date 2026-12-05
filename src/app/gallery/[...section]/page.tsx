import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GalleryAlbum } from "@/features/events/components/GalleryAlbum";
import { GalleryIndex } from "@/features/events/components/GalleryIndex";
import { getGalleryCatalog, galleryHref, gallerySections } from "@/features/events/gallery-catalog";

export const dynamicParams = false;

export function generateStaticParams() {
  return gallerySections(getGalleryCatalog()).map((section) => ({ section }));
}

type Props = { params: Promise<{ section: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  const [kind, slug] = section;
  const album =
    kind === "album"
      ? getGalleryCatalog().albums.find(({ event }) => event.slug === slug)
      : undefined;
  return {
    title: album ? album.event.title + " | Gallery" : "Gallery",
    alternates: { canonical: galleryHref(section) },
  };
}

export default async function GallerySection({ params }: Props) {
  const { section } = await params;
  const catalog = getGalleryCatalog();
  if (!gallerySections(catalog).some((route) => route.join("/") === section.join("/"))) notFound();
  const pagePosition = section.at(-2) === "page" ? section.length - 2 : -1;
  const page = pagePosition >= 0 ? Number(section[pagePosition + 1]) - 1 : 0;
  const selected = pagePosition >= 0 ? section.slice(0, pagePosition) : section;
  if (selected[0] === "album") {
    const album = catalog.albums.find(({ event }) => event.slug === selected[1]);
    if (!album) notFound();
    return <GalleryAlbum album={album} page={page} />;
  }
  return <GalleryIndex {...catalog} selected={selected} page={page} />;
}
