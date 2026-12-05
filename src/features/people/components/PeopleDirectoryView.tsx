import { OptimizedImage } from "@/components/ui/OptimizedImage";
import { getPhotos } from "@/lib/review-media";
import type { FacultySponsor, PeopleDirectory } from "@/features/people/types";

function FacultyPortrait({ sponsor, current }: { sponsor: FacultySponsor; current: boolean }) {
  const portrait = getPhotos("person/" + sponsor.email)[0];
  return (
    <li className="faculty-entry">
      {portrait ? (
        <OptimizedImage
          src={portrait.smallSrc ?? portrait.src}
          width={portrait.width}
          height={portrait.height}
          alt={portrait.alt}
          className="faculty-portrait"
        />
      ) : null}
      <div className="faculty-caption">
        <h3>{sponsor.name}</h3>
        <p>{sponsor.designation}</p>
        {current ? (
          <a href={`mailto:${sponsor.email}`} className="amber-link">
            {sponsor.email}
          </a>
        ) : null}
      </div>
    </li>
  );
}

export function PeopleDirectoryView({ directory }: { directory: PeopleDirectory }) {
  const { facultySponsors, officeBearers, pastFacultySponsors } = directory;
  return (
    <div className="people-directory">
      <section aria-labelledby="faculty-sponsors-heading">
        <h2 id="faculty-sponsors-heading" className="hb-h2">
          Faculty sponsors
        </h2>
        <ul className="faculty-grid">
          {facultySponsors.map((sponsor) => (
            <FacultyPortrait key={sponsor.email} sponsor={sponsor} current />
          ))}
        </ul>
      </section>

      {pastFacultySponsors?.length ? (
        <section aria-labelledby="past-sponsors-heading">
          <h2 id="past-sponsors-heading" className="hb-h2">
            Former faculty sponsors
          </h2>
          <p className="faculty-history-note">
            Faculty recorded in the chapter’s historical directory.
          </p>
          <ul className="faculty-grid faculty-grid-archive">
            {pastFacultySponsors.map((sponsor) => (
              <FacultyPortrait key={sponsor.email} sponsor={sponsor} current={false} />
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="office-bearers-heading">
        <h2 id="office-bearers-heading" className="hb-h2">
          Student office bearers
        </h2>
        <p className="faculty-history-note">
          {officeBearers.term
            ? `Academic term: ${officeBearers.term}`
            : "Documented student office bearers from chapter records."}
        </p>
        <ul className="people-ledger">
          {officeBearers.members.map((member) => (
            <li key={`${member.role}-${member.name}`}>
              <p>{member.role}</p>
              <h3>{member.name}</h3>
              <p>{member.programme}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
