import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Container>
      <div className="py-24">
        <p className="text-sm font-semibold tracking-wide text-acm-blue-strong uppercase">404</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Page not found</h1>
        <p className="mt-4 max-w-xl text-ink-muted">
          This page does not exist. The chapter website has moved to a new structure, so older links
          may no longer work.
        </p>
        <p className="mt-6">
          <Link href="/" className="font-medium text-acm-blue-strong underline underline-offset-4">
            Go to the home page
          </Link>
        </p>
      </div>
    </Container>
  );
}
