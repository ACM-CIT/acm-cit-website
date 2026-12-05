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
    <section aria-labelledby="chapter-leadership-heading" className="hb-section bg-black">
      <div className="hb-wrap">
        <div className="hb-row border-b border-line pb-6">
          <div>
            <h2 id="chapter-leadership-heading" className="hb-h2">
              Faculty sponsorship
            </h2>
            <p className="hb-subnote">
              Academic stewardship within the Department of CSE &amp; IT at Coimbatore Institute of
              Technology.
            </p>
          </div>
          <Link prefetch={false} href="/people/" className="amber-link shrink-0">
            View full chapter roster →
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="hb-card">
            <p className="eyebrow-label">Chapter stewardship</p>
            <p className="hb-p">
              Guided by {facultySponsors.length} faculty sponsors across the chapter&apos;s ongoing
              technical programmes and seminars, alongside documented former faculty sponsors.
            </p>
            <Link prefetch={false} href="/people/" className="amber-link mt-4 inline-block">
              Current &amp; historical roster →
            </Link>
          </div>
          <div className="hb-card">
            <p className="eyebrow-label">Institutional correspondence</p>
            <p className="hb-p">
              Official enquiries, session proposals, and event records are routed through verified
              faculty sponsor addresses on the Contact page.
            </p>
            <Link prefetch={false} href="/contact/" className="amber-link mt-4 inline-block">
              Contact faculty sponsors →
            </Link>
          </div>
        </div>

        <div className="hb-foot-bar">
          <p>
            {officeBearersTerm
              ? `Current office bearers (${officeBearersTerm}) are published in the directory.`
              : "Historical student office bearers are listed in the People directory."}
          </p>
          <Link prefetch={false} href="/people/" className="amber-link shrink-0">
            People directory →
          </Link>
        </div>
      </div>
    </section>
  );
}
