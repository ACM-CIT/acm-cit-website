import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { PeopleDirectoryView } from "@/features/people/components/PeopleDirectoryView";
import { getPeople } from "@/features/people/get-people";

export const metadata: Metadata = {
  alternates: { canonical: "/people/" },
  title: "People",
  description: "Faculty sponsors and office bearers of the ACM CIT Student Chapter.",
};

export default function PeoplePage() {
  const directory = getPeople();
  const historicalPeople = directory.officeBearers.members.length;

  return (
    <>
      <header className="editorial-page-hero editorial-page-hero-people">
        <Container>
          <div className="people-page-heading">
            <div>
              <p className="eyebrow-label">The people behind the chapter</p>
              <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-6xl">
                People
              </h1>
            </div>
            <div className="people-page-intro">
              <p className="text-base leading-relaxed text-ink-muted">
                Faculty sponsors and documented student office-bearers who have shaped chapter
                activity at CIT.
              </p>
              <p className="mt-4 text-sm text-ink-subtle tabular-nums">
                {directory.facultySponsors.length} current faculty sponsors ·{" "}
                {directory.pastFacultySponsors?.length ?? 0} former faculty sponsors ·{" "}
                {historicalPeople} documented student roles
              </p>
            </div>
          </div>
        </Container>
      </header>
      <Container>
        <div className="py-10 sm:py-14">
          <PeopleDirectoryView directory={directory} />
        </div>
      </Container>
    </>
  );
}
