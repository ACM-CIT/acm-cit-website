import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { NAV_ITEMS, SITE_NAME } from "@/components/shell/navigation";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface-muted">
      <Container>
        <div className="flex flex-col gap-6 py-10 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-semibold text-ink">{SITE_NAME}</p>
            <p className="mt-1 text-sm text-ink-muted">Coimbatore Institute of Technology</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-ink-muted hover:text-ink">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="https://www.acm.org/" className="text-ink-muted hover:text-ink">
                  acm.org
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
