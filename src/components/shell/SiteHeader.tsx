"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChapterBrandLockup } from "@/components/shell/ChapterBrandLockup";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { NAV_ITEMS, SITE_NAME } from "@/components/shell/navigation";
import { Container } from "@/components/ui/Container";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/" || pathname === "";
  return pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname() || "/";

  return (
    <header className="site-hdr">
      <a
        href="#main-content"
        className="focus:bg-amber-signal focus:text-obsidian sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to content
      </a>
      <Container>
        <div className="site-hdr-in">
          <Link prefetch={false} href="/" className="inline-flex min-w-0 items-center">
            <ChapterBrandLockup variant="header" decorativeEmblems />
            <span className="sr-only">{SITE_NAME} home</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2 md:gap-1 lg:gap-3">
            <nav aria-label="Main" className="hidden md:block">
              <ul className="flex items-center gap-0.5 md:gap-1 lg:gap-4">
                {NAV_ITEMS.map((item) => {
                  const active = isActiveRoute(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        prefetch={false}
                        href={item.href}
                        className="nav-link"
                        aria-current={active ? "page" : undefined}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <ThemeToggle />

            {/* Native disclosure drawer requires no menu state scripts and works cleanly via keyboard. */}
            <details className="relative md:hidden">
              <summary className="hdr-menu-btn [&::-webkit-details-marker]:hidden">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="text-amber-signal h-4 w-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <line x1="3" y1="6.5" x2="17" y2="6.5" />
                  <line x1="3" y1="13.5" x2="17" y2="13.5" />
                </svg>
                Menu
              </summary>
              <nav aria-label="Main" className="hdr-drawer">
                <ul className="flex flex-col gap-0.5">
                  {NAV_ITEMS.map((item) => {
                    const active = isActiveRoute(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          prefetch={false}
                          href={item.href}
                          className="nav-link flex min-h-11 items-center"
                          aria-current={active ? "page" : undefined}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </details>
          </div>
        </div>
      </Container>
    </header>
  );
}
