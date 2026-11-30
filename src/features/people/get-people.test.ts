import { describe, expect, it } from "vitest";
import { getPeople } from "@/features/people/get-people";

describe("people content", () => {
  const directory = getPeople();

  it("lists faculty sponsors with institutional email addresses only", () => {
    expect(directory.facultySponsors.length).toBeGreaterThan(0);
    for (const sponsor of directory.facultySponsors) {
      expect(sponsor.email).toMatch(/@cit\.edu\.in$/);
    }
  });

  it("does not publish phone numbers or contact details for office bearers", () => {
    for (const member of directory.officeBearers.members) {
      expect(Object.keys(member).sort()).toEqual(["name", "programme", "role"]);
    }
  });
});
