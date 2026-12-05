import { describe, expect, it } from "vitest";
import { getPeople, parsePeopleDirectory } from "@/features/people/get-people";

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

  it("rejects malformed JSON and excess fields", () => {
    expect(() => parsePeopleDirectory("{", "malformed-people.json")).toThrow(
      /malformed-people\.json: malformed JSON/,
    );
    const withExcessField = JSON.stringify({
      facultySponsors: [],
      officeBearers: { term: null, members: [], phone: "redacted" },
    });
    expect(() => parsePeopleDirectory(withExcessField, "excess-people.json")).toThrow(
      /unexpected field "phone"/,
    );
  });

  it("rejects personal contacts and wrong field types", () => {
    const personalEmail = JSON.stringify({
      facultySponsors: [
        {
          name: "Example",
          designation: "Professor",
          role: "Sponsor",
          email: ["example", "gmail.com"].join("@"),
        },
      ],
      officeBearers: { term: null, members: [] },
    });
    expect(() => parsePeopleDirectory(personalEmail, "personal-people.json")).toThrow(
      /institutional @cit\.edu\.in/,
    );

    const wrongTerm = JSON.stringify({
      facultySponsors: [],
      officeBearers: { term: 2026, members: [] },
    });
    expect(() => parsePeopleDirectory(wrongTerm, "typed-people.json")).toThrow(
      /"term" must be a non-empty string or null/,
    );
  });
});
