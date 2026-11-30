import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { PeopleDirectoryView } from "@/features/people/components/PeopleDirectoryView";
import { getPeople } from "@/features/people/get-people";

export const metadata: Metadata = {
  title: "People",
  description: "Faculty sponsors and office bearers of the ACM CIT Student Chapter.",
};

export default function PeoplePage() {
  return (
    <>
      <PageHeader eyebrow="Chapter" title="People" />
      <Container>
        <div className="py-10">
          <PeopleDirectoryView directory={getPeople()} />
        </div>
      </Container>
    </>
  );
}
