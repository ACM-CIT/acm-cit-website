export interface ContactChannel {
  label: string;
  value: string;
  href: string;
}

/** Institutional channels from the previous chapter website. No personal student contacts. */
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
  {
    label: "Telephone",
    value: "+91 422 2574071",
    href: "tel:+914222574071",
  },
];
