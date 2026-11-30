import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { AboutSections } from "@/features/about/components/AboutSections";
import { getAboutSections } from "@/features/about/get-about-content";

export const metadata: Metadata = {
  title: "About",
  description: "About the ACM CIT Student Chapter, Coimbatore Institute of Technology and ACM.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader eyebrow="Chapter" title="About" />
      <Container>
        <div className="py-10">
          <AboutSections sections={getAboutSections()} />
        </div>
      </Container>
    </>
  );
}
