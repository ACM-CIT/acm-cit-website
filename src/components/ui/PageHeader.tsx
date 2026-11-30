import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-line bg-surface-muted">
      <Container>
        <div className="py-12 sm:py-16">
          {eyebrow ? (
            <p className="text-sm font-semibold tracking-wide text-acm-blue-strong uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {children ? (
            <div className="mt-4 max-w-2xl text-lg text-ink-muted">{children}</div>
          ) : null}
        </div>
      </Container>
    </div>
  );
}
