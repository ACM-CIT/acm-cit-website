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
    <header className="border-line bg-black border-b">
      <Container>
        <div className="py-12 sm:py-16 lg:py-20">
          {eyebrow ? (
            <p className="font-display text-amber-signal text-sm font-medium tracking-tight tabular-nums">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-display text-ink mt-2 text-3xl font-medium tracking-tight sm:text-5xl">
            {title}
          </h1>
          {children ? (
            <div className="text-ink-muted mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
              {children}
            </div>
          ) : null}
        </div>
      </Container>
    </header>
  );
}
