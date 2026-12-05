export interface NavItem {
  href: string;
  label: string;
}

export const SITE_ORIGIN = "https://cit.acm.org";

export const SITE_NAME = "ACM CIT Student Chapter";

export const EXTERNAL_LINKS: readonly NavItem[] = [
  { href: "https://www.acm.org/", label: "ACM" },
  { href: "https://github.com/ACM-CIT", label: "ACM CIT on GitHub" },
  { href: "https://github.com/ACM-CIT/acm-cit-website", label: "Website repository" },
];

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/events/", label: "Events" },
  { href: "/chronicle/", label: "Chronicle" },
  { href: "/gallery/", label: "Gallery" },
  { href: "/people/", label: "People" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
];
