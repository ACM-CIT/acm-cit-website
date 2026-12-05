import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section aria-labelledby="not-found-heading" className="bg-[var(--color-black)] py-20 sm:py-28">
      <Container>
        <div className="max-w-2xl border-t-2 border-[var(--color-amber-core)] pt-8">
          <p className="text-sm font-medium text-[var(--color-amber-signal)] tabular-nums">
            Error 404
          </p>
          <h1
            id="not-found-heading"
            className="mt-3 font-display text-4xl font-medium tracking-tight text-[var(--color-ink)] sm:text-5xl"
          >
            Page not found
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--color-ink-muted)]">
            The requested path does not match a published chapter page or archived event record.
            Continue from the chapter home page or explore the documented events directory.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link prefetch={false} href="/" className="h-btn h-btn-p">
              Return home
            </Link>
            <Link prefetch={false} href="/events/" className="h-btn h-btn-s">
              Browse events
            </Link>
            <Link prefetch={false} href="/chronicle/" className="h-btn h-btn-s">
              Open chronicle
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
