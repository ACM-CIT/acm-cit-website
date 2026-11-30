import people from "@/content/people/people.json";
import type { PeopleDirectory } from "@/features/people/types";

const INSTITUTIONAL_EMAIL = /@cit\.edu\.in$/;

/** Returns the people directory, rejecting any non-institutional email address. */
export function getPeople(): PeopleDirectory {
  const directory: PeopleDirectory = people;
  for (const sponsor of directory.facultySponsors) {
    if (!INSTITUTIONAL_EMAIL.test(sponsor.email)) {
      throw new Error(`Non-institutional email for ${sponsor.name} in people.json.`);
    }
  }
  return directory;
}
