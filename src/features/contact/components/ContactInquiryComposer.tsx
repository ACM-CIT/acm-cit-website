"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import type { ContactChannel } from "@/features/contact/contact-details";
import {
  STATIC_MAILTO_ADAPTER,
  validateContactInquiry,
  type ContactInquiryErrors,
  type ContactSubmissionResult,
} from "@/features/contact/contact-submission";

export function ContactInquiryComposer({ channels }: { channels: readonly ContactChannel[] }) {
  const recipients = channels.map(({ value }) => value);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [recipientEmail, setRecipientEmail] = useState(channels[0]?.value ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<ContactInquiryErrors>({});
  const [result, setResult] = useState<ContactSubmissionResult | null>(null);
  const [copyFeedback, setCopyFeedback] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCopyFeedback("");
    const payload = { senderName, senderEmail, recipientEmail, subject, message };
    const nextErrors = validateContactInquiry(payload, recipients);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setResult(null);
      return;
    }
    setResult(STATIC_MAILTO_ADAPTER.prepareSubmission(payload, recipients));
  };

  const handleCopyDraft = async () => {
    if (!result) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(result.formattedDraft);
        setCopyFeedback("Copied prepared inquiry draft to clipboard.");
        return;
      }
      setCopyFeedback("Select and copy the prepared inquiry text below.");
    } catch {
      setCopyFeedback("Select and copy the prepared inquiry text below.");
    }
  };

  return (
    <aside
      aria-labelledby="inquiry-composer-heading"
      className="border-t-2 border-[var(--color-amber-core)] pt-6 lg:col-span-6"
    >
      <h2
        id="inquiry-composer-heading"
        className="font-display text-xl font-medium tracking-tight text-[var(--color-ink)]"
      >
        Prepare an inquiry
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
        Validate your details below to compose a draft email addressed to a faculty sponsor for
        sending through your own mail client.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="contact-recipient"
            className="block text-xs font-medium text-[var(--color-ink)]"
          >
            Faculty sponsor recipient
          </label>
          <select
            id="contact-recipient"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            aria-invalid={Boolean(errors.recipientEmail)}
            aria-describedby={errors.recipientEmail ? "contact-recipient-error" : undefined}
            className="mt-1.5 min-h-[44px] w-full border border-[var(--color-line-strong)] bg-[var(--color-carbon)] px-3 py-2 text-sm text-[var(--color-ink)]"
          >
            {channels.map((channel) => (
              <option key={channel.value} value={channel.value}>
                {channel.label} ({channel.value})
              </option>
            ))}
          </select>
          {errors.recipientEmail ? (
            <p
              id="contact-recipient-error"
              className="mt-1 text-xs text-[var(--color-amber-signal)]"
            >
              {errors.recipientEmail}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs font-medium text-[var(--color-ink)]"
            >
              Your name
            </label>
            <input
              id="contact-name"
              type="text"
              autoComplete="name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              aria-invalid={Boolean(errors.senderName)}
              aria-describedby={errors.senderName ? "contact-name-error" : undefined}
              placeholder="Full name"
              className="mt-1.5 min-h-[44px] w-full border border-[var(--color-line-strong)] bg-[var(--color-carbon)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]"
            />
            {errors.senderName ? (
              <p id="contact-name-error" className="mt-1 text-xs text-[var(--color-amber-signal)]">
                {errors.senderName}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-xs font-medium text-[var(--color-ink)]"
            >
              Reply email
            </label>
            <input
              id="contact-email"
              type="email"
              autoComplete="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              aria-invalid={Boolean(errors.senderEmail)}
              aria-describedby={errors.senderEmail ? "contact-email-error" : undefined}
              placeholder="student@cit.edu.in"
              className="mt-1.5 min-h-[44px] w-full border border-[var(--color-line-strong)] bg-[var(--color-carbon)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]"
            />
            {errors.senderEmail ? (
              <p id="contact-email-error" className="mt-1 text-xs text-[var(--color-amber-signal)]">
                {errors.senderEmail}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="contact-subject"
            className="block text-xs font-medium text-[var(--color-ink)]"
          >
            Subject
          </label>
          <input
            id="contact-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? "contact-subject-error" : undefined}
            placeholder="Chapter activity, speaker session, or student membership"
            className="mt-1.5 min-h-[44px] w-full border border-[var(--color-line-strong)] bg-[var(--color-carbon)] px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]"
          />
          {errors.subject ? (
            <p id="contact-subject-error" className="mt-1 text-xs text-[var(--color-amber-signal)]">
              {errors.subject}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="block text-xs font-medium text-[var(--color-ink)]"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "contact-message-error" : undefined}
            placeholder="Share event details, proposed dates, or questions for the faculty sponsors."
            className="mt-1.5 w-full border border-[var(--color-line-strong)] bg-[var(--color-carbon)] px-3 py-2.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)]"
          />
          {errors.message ? (
            <p id="contact-message-error" className="mt-1 text-xs text-[var(--color-amber-signal)]">
              {errors.message}
            </p>
          ) : null}
        </div>

        <button type="submit" className="h-btn h-btn-p">
          Prepare inquiry draft
        </button>
      </form>

      {result ? (
        <div role="status" aria-live="polite" className="inquiry-slip mt-5 text-sm">
          <p className="font-medium text-[var(--color-amber-signal)]">
            Inquiry draft prepared (not sent automatically)
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">
            {result.notice}
          </p>
          <pre className="mt-3 overflow-x-auto border border-[var(--color-line)] bg-[var(--color-black)] p-3 text-xs whitespace-pre-wrap text-[var(--color-ink)]">
            {result.formattedDraft}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={result.mailtoUrl} className="h-btn h-btn-p">
              Open in email app
            </a>
            <button type="button" onClick={handleCopyDraft} className="h-btn h-btn-s">
              Copy inquiry text
            </button>
          </div>
          {copyFeedback ? (
            <p className="mt-2 text-xs text-[var(--color-amber-signal)]">{copyFeedback}</p>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
