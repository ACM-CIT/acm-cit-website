import type { ReactNode } from "react";
import { Markdown } from "@/components/ui/Markdown";
import type { AboutSection } from "@/features/about/get-about-content";

export function AboutSections({
  sections,
  campusMediaSlot,
}: {
  sections: readonly AboutSection[];
  campusMediaSlot?: ReactNode;
}) {
  return (
    <div className="about-story">
      {sections.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`about-sec-${section.id}`}
          className="about-story-section"
        >
          <div className="about-story-heading">
            <h2
              id={`about-sec-${section.id}`}
              className="mt-2 font-display text-2xl font-medium tracking-tight text-[var(--color-ink)]"
            >
              {section.title}
            </h2>
            {section.id === "cit" && campusMediaSlot ? (
              <div className="mt-6">{campusMediaSlot}</div>
            ) : null}
          </div>

          <div className="about-story-content">
            <Markdown source={section.body} />
          </div>
        </section>
      ))}
    </div>
  );
}
