import type { ReactNode } from "react";
import { CampusLocation } from "@/features/contact/components/CampusLocation";
import { ContactInquiryComposer } from "@/features/contact/components/ContactInquiryComposer";
import type { ContactChannel } from "@/features/contact/contact-details";

export function ContactDetails({
  campusMediaSlot,
  channels,
}: {
  campusMediaSlot?: ReactNode;
  channels: readonly ContactChannel[];
}) {
  return (
    <div className="space-y-12">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
        <section aria-labelledby="institutional-contact-heading" className="lg:col-span-6">
          <div className="border-b border-[var(--color-line)] pb-5">
            <h2 id="institutional-contact-heading" className="hb-h2">
              Institutional correspondence
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Reach the chapter’s current faculty sponsors using their institutional email
              addresses.
            </p>
          </div>

          <dl className="divide-y divide-[var(--color-line)] border-b border-[var(--color-line)]">
            {channels.map((channel) => (
              <div key={channel.href} className="grid gap-2 py-5 sm:grid-cols-12 sm:items-baseline">
                <dt className="text-sm font-medium text-[var(--color-ink)] sm:col-span-7">
                  {channel.label}
                </dt>
                <dd className="sm:col-span-5 sm:text-right">
                  <a
                    href={channel.href}
                    className="text-sm text-[var(--color-amber-signal)] underline decoration-[var(--color-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--color-amber-signal)]"
                  >
                    {channel.value}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <ContactInquiryComposer channels={channels} />
      </div>

      <CampusLocation campusMediaSlot={campusMediaSlot} />
    </div>
  );
}
