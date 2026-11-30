import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { ContactDetails } from "@/features/contact/components/ContactDetails";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the ACM CIT Student Chapter.",
};

export default function ContactPage() {
  return (
    <>
      <PageHeader eyebrow="Chapter" title="Contact" />
      <Container>
        <div className="py-10">
          <ContactDetails />
        </div>
      </Container>
    </>
  );
}
