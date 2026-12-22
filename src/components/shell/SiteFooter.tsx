"use client";

import Link from "next/link";
import { ChapterBrandLockup } from "@/components/shell/ChapterBrandLockup";
import { EXTERNAL_LINKS, NAV_ITEMS } from "@/components/shell/navigation";
import { Container } from "@/components/ui/Container";

export function SiteFooter() {
  return (
    <footer className="site-ftr">
      <Container>
        <div className="site-ftr-in">
          <div className="flex flex-col gap-3">
            <ChapterBrandLockup variant="footer" />
            <p className="text-ink-muted max-w-md text-sm leading-relaxed">
              Department of Computer Science and Engineering &amp; Information Technology,
              Coimbatore Institute of Technology, Civil Aerodrome, Coimbatore 641014. ACM Student
              Chapter Group <span className="tabular-nums">65644</span> (est.{" "}
              <span className="tabular-nums">2008</span>).
            </p>
            <p className="text-ink-subtle text-xs">© 2026 ACM CIT Student Chapter</p>
          </div>

          <div className="flex flex-col gap-4 lg:items-end">
            <nav aria-label="Footer">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm lg:justify-end">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      prefetch={false}
                      href={item.href}
                      className="text-ink-muted hover:text-amber-signal transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <ul
                className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm"
                aria-label="Chapter links"
              >
                {EXTERNAL_LINKS.map(({ href, label }) => (
                  <li key={href}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="amber-link font-normal"
                    >
                      {label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </Container>
    </footer>
  );
}
