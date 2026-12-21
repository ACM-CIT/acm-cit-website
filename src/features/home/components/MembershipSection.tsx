import Link from "next/link";

export function MembershipSection() {
  return (
    <section
      id="membership"
      aria-labelledby="membership-heading"
      className="hb-section bg-obsidian"
    >
      <div className="hb-wrap">
        <div className="hb-row">
          <h2 id="membership-heading" className="hb-h2">
            ACM Student Membership
          </h2>
          <Link prefetch={false} href="/contact/" className="amber-link shrink-0">
            Ask sponsors →
          </Link>
        </div>

        <ul className="mem-grid">
          <li>
            <h3>Community</h3>
            <p>Global peers, educators and Special Interest Groups.</p>
          </li>
          <li>
            <h3>Publications</h3>
            <p>
              <em>Communications of the ACM</em>, <em>XRDS</em> student magazine, TechNews and
              CareerNews.
            </p>
          </li>
          <li>
            <h3>Learning</h3>
            <p>TechTalks, Career Center, conference discounts and Student Research Competition.</p>
          </li>
          <li>
            <h3>Identity &amp; Library</h3>
            <p>
              acm.org forwarding; Digital Library Premium (ACM India student: included; global:
              add-on).
            </p>
          </li>
        </ul>

        <p className="mt-4 text-sm text-ink-muted">
          Open to all CIT students. Check the official portal for current student fees.
        </p>

        <div className="mem-actions">
          <a
            href="https://india.acm.org/membership"
            rel="noopener noreferrer"
            className="h-btn h-btn-p"
          >
            Join via ACM India
          </a>
          <a
            href="https://www.acm.org/membership/membership-options"
            rel="noopener noreferrer"
            className="h-btn h-btn-s"
          >
            Membership options
          </a>
          <a
            href="https://www.acm.org/membership/join"
            rel="noopener noreferrer"
            className="amber-link"
          >
            Global join →
          </a>
        </div>

        <details className="mem-guide">
          <summary>
            How to register
            <span className="mem-guide-meta">
              3 steps <span aria-hidden="true" className="mem-guide-toggle" />
            </span>
          </summary>
          <ol className="list-decimal pl-9">
            <li>
              Review ACM India student application (includes Digital Library Premium) or global
              add-on tiers.
            </li>
            <li>Register on the official ACM India or ACM.org portal.</li>
            <li>Share enrolment with CIT faculty sponsors to join Group 65644.</li>
          </ol>
        </details>
      </div>
    </section>
  );
}
