import { CONTACT_CHANNELS } from "@/features/contact/contact-details";

export function ContactDetails() {
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="channels-heading">
        <h2 id="channels-heading" className="text-2xl font-bold text-ink">
          Reach the chapter
        </h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {CONTACT_CHANNELS.map((channel) => (
            <li key={channel.value} className="rounded-lg border border-line p-5">
              <p className="text-sm font-semibold text-ink-muted uppercase">{channel.label}</p>
              <a
                href={channel.href}
                className="mt-2 inline-block font-medium break-all text-acm-blue-strong underline underline-offset-4"
              >
                {channel.value}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="form-heading" className="rounded-lg bg-surface-muted p-6">
        <h2 id="form-heading" className="text-lg font-semibold text-ink">
          Online contact form
        </h2>
        <p className="mt-2 max-w-2xl text-ink-muted">
          An online contact form is not available yet. Please use the email addresses or telephone
          number above.
        </p>
      </section>
    </div>
  );
}
