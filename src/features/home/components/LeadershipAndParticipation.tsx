import Link from "next/link";
import type { HomeFacultySponsor } from "@/features/home/types";

export interface LeadershipAndParticipationProps {
  facultySponsors: readonly HomeFacultySponsor[];
  officeBearersTerm: string | null;
}

export function LeadershipAndParticipation({
  facultySponsors,
  officeBearersTerm,
}: LeadershipAndParticipationProps) {
  return (
    <section
      aria-labelledby="chapter-leadership-heading"
      className="hb-section hb-section-compact bg-obsidian"
    >
      <div className="hb-wrap hb-row">
        <div>
          <h2 id="chapter-leadership-heading" className="hb-h2">
            Faculty sponsorship
          </h2>
          <p className="hb-subnote">
            Faculty sponsors: {facultySponsors.map((s) => s.name).join(" & ")}
            {officeBearersTerm
              ? ` · Office bearers: ${officeBearersTerm}.`
              : " — former sponsors and historical roles archived."}
          </p>
        </div>
        <div className="flex flex-wrap gap-4 shrink-0">
          <Link prefetch={false} href="/people/" className="amber-link">
            View full chapter roster →
          </Link>
          <Link prefetch={false} href="/contact/" className="amber-link">
            Contact →
          </Link>
        </div>
      </div>
    </section>
  );
}
