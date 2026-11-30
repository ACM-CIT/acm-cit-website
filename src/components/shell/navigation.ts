export interface NavItem {
  href: string;
  label: string;
}

export const SITE_NAME = "ACM CIT Student Chapter";

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/events/", label: "Events" },
  { href: "/people/", label: "People" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
];
