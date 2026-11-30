import { Markdown } from "@/components/ui/Markdown";
import type { AboutSection } from "@/features/about/get-about-content";

export function AboutSections({ sections }: { sections: readonly AboutSection[] }) {
  return (
    <div className="flex flex-col gap-12">
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`${section.id}-heading`}>
          <h2 id={`${section.id}-heading`} className="text-2xl font-bold text-ink">
            {section.title}
          </h2>
          <div className="mt-4 max-w-3xl">
            <Markdown source={section.body} />
          </div>
        </section>
      ))}
    </div>
  );
}
