export interface ContactChannel {
  label: string;
  value: string;
  href: string;
}

/**
 * Institutional faculty-sponsor addresses from the previous chapter website.
 * No personal student contacts. The legacy landline is withheld until its ownership is
 * verified from an authoritative institutional source (see docs/event-coverage.md).
 */
export const CONTACT_CHANNELS: readonly ContactChannel[] = [
  {
    label: "Faculty sponsor",
    value: "ssangeetha@cit.edu.in",
    href: "mailto:ssangeetha@cit.edu.in",
  },
  {
    label: "Faculty sponsor",
    value: "geetha.n@cit.edu.in",
    href: "mailto:geetha.n@cit.edu.in",
  },
];
