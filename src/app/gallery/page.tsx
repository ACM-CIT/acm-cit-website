import type { Metadata } from "next";
import { GalleryIndex } from "@/features/events/components/GalleryIndex";
import { getGalleryCatalog } from "@/features/events/gallery-catalog";

export const metadata: Metadata = {
  alternates: { canonical: "/gallery/" },
  title: "Gallery",
  description: "Photographs and event artwork from the ACM CIT Student Chapter archive.",
};

export default function GalleryPage() {
  return <GalleryIndex {...getGalleryCatalog()} />;
}
