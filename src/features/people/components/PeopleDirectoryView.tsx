import type { PeopleDirectory } from "@/features/people/types";

export function PeopleDirectoryView({ directory }: { directory: PeopleDirectory }) {
  const { facultySponsors, officeBearers } = directory;
  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="faculty-heading">
        <h2 id="faculty-heading" className="text-2xl font-bold text-ink">
          Faculty sponsors
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facultySponsors.map((sponsor) => (
            <li key={sponsor.email} className="rounded-lg border border-line p-5">
              <p className="font-semibold text-ink">{sponsor.name}</p>
              <p className="text-sm text-ink-muted">{sponsor.designation}</p>
              <p className="text-sm text-ink-muted">{sponsor.role}</p>
              <p className="mt-3 text-sm">
                <a
                  href={`mailto:${sponsor.email}`}
                  className="text-acm-blue-strong underline underline-offset-4"
                >
                  {sponsor.email}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bearers-heading">
        <h2 id="bearers-heading" className="text-2xl font-bold text-ink">
          Office bearers
        </h2>
        <p className="mt-2 max-w-2xl text-ink-muted">
          {officeBearers.term
            ? `Office bearers for ${officeBearers.term}.`
            : "Office bearers as last listed on the previous chapter website. That listing did not state their term, so they may not be the current office bearers."}
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {officeBearers.members.map((member) => (
            <li key={`${member.role}-${member.name}`} className="rounded-lg bg-surface-muted p-5">
              <p className="font-semibold text-ink">{member.name}</p>
              <p className="text-sm text-ink-muted">{member.role}</p>
              <p className="text-sm text-ink-muted">{member.programme}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
