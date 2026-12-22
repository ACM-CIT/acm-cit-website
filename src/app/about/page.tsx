import Link from "next/link";
import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
import { getPhotos } from "@/lib/review-media";
import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { AboutSections } from "@/features/about/components/AboutSections";
import { getAboutSections } from "@/features/about/get-about-content";

export const metadata: Metadata = {
  alternates: { canonical: "/about/" },
  title: "About",
  description: "About the ACM CIT Student Chapter, Coimbatore Institute of Technology and ACM.",
};

export default function AboutPage() {
  const hallPhoto =
    getPhotos("event/algorithms-seminar-2025").find((image) => image.mediaKind === "photograph") ??
    getPhotos("institution/chapter-hall").find((image) => image.mediaKind === "photograph");
  const campus = getPhotos("institution/campus")[0];
  const sections = getAboutSections();

  return (
    <>
      <header className="editorial-page-hero editorial-page-hero-about">
        <Container>
          <div className="editorial-page-grid">
            <div className="editorial-page-copy">
              <p className="eyebrow-label">ACM at Coimbatore Institute of Technology</p>
              <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-6xl">
                About
              </h1>
              <p className="mt-4 text-lg font-medium text-ink">
                Curious minds, computing in community.
              </p>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
                A student chapter bringing computing conversations, practical learning and
                collaborative events to the CIT community.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link prefetch={false} href="/events/" className="h-btn h-btn-p">
                  Explore chapter events
                </Link>
                <Link prefetch={false} href="/people/" className="h-btn h-btn-s">
                  Meet the chapter
                </Link>
              </div>
            </div>
            {hallPhoto ? (
              <ReviewPhoto image={hallPhoto} className="about-campus-photo" />
            ) : (
              <div className="about-chapter-note">
                <span className="eyebrow-label">Student chapter · CIT</span>
                <span className="font-display text-5xl font-medium text-amber-signal">ACM</span>
                <span className="text-sm text-ink-muted">Computing, shared.</span>
              </div>
            )}
          </div>
        </Container>
      </header>
      <Container>
        <div className="py-6 sm:py-10">
          <AboutSections
            sections={sections}
            campusMediaSlot={campus ? <ReviewPhoto image={campus} /> : undefined}
          />
        </div>
      </Container>
    </>
  );
}
