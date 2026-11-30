import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { NAV_ITEMS, SITE_NAME } from "@/components/shell/navigation";

const LINK_CLASS =
  "rounded-md px-3 py-2 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-acm-blue-strong focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Container>
        <div className="flex items-center justify-between gap-4 py-4">
          <Link href="/" className="flex items-baseline gap-2 rounded-md">
            <span className="text-xl font-extrabold tracking-tight text-acm-blue-strong">ACM</span>
            <span className="text-base font-semibold text-ink">CIT Student Chapter</span>
            <span className="sr-only">{SITE_NAME} home</span>
          </Link>

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={LINK_CLASS}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Native disclosure: works without JavaScript and is keyboard accessible. */}
          <details className="group relative md:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md border border-line px-3 py-2 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="text-lg leading-none">
                ☰
              </span>
              Menu
            </summary>
            <nav
              aria-label="Main"
              className="absolute right-0 z-40 mt-2 w-56 rounded-lg border border-line bg-surface p-2 shadow-lg"
            >
              <ul className="flex flex-col">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={`block ${LINK_CLASS}`}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}
