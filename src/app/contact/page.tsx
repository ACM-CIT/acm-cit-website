import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { ReviewPhoto } from "@/components/ui/ReviewPhoto";
import { ContactDetails } from "@/features/contact/components/ContactDetails";
import { buildContactChannels } from "@/features/contact/contact-details";
import { getPeople } from "@/features/people/get-people";
import { getPhotos } from "@/lib/review-media";

export const metadata: Metadata = {
  alternates: { canonical: "/contact/" },
  title: "Contact",
  description: "Contact the ACM CIT Student Chapter.",
};

export default function ContactPage() {
  const channels = buildContactChannels(getPeople().facultySponsors);
  const campusPhoto = getPhotos("institution/campus").find(
    (image) => image.mediaKind === "photograph",
  );
  return (
    <>
      <header className="editorial-page-hero editorial-page-hero-contact">
        <Container>
          <div className="contact-page-heading">
            <div>
              <p className="eyebrow-label">Get in touch · Chapter Faculty &amp; Office</p>
              <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-6xl">
                Contact
              </h1>
            </div>
            <div className="contact-page-intro">
              <p className="text-base leading-relaxed text-ink-muted">
                For chapter and event inquiries, choose a faculty sponsor or prepare a draft for
                your email app.
              </p>
              {channels[0] ? (
                <a href={channels[0].href} className="amber-link mt-5 inline-block">
                  Email {channels[0].label} →
                </a>
              ) : null}
            </div>
          </div>
        </Container>
      </header>
      <Container>
        <div className="py-10 sm:py-14">
          <ContactDetails
            channels={channels}
            campusMediaSlot={
              campusPhoto ? (
                <ReviewPhoto image={campusPhoto} className="contact-campus-photo" />
              ) : undefined
            }
          />
        </div>
      </Container>
    </>
  );
}
