export interface ContactInquiryInput {
  senderName: string;
  senderEmail: string;
  recipientEmail: string;
  subject: string;
  message: string;
}

export type ContactInquiryField = keyof ContactInquiryInput;

export type ContactInquiryErrors = Partial<Record<ContactInquiryField, string>>;

export interface ContactSubmissionResult {
  status: "draft-ready";
  mailtoUrl: string;
  formattedDraft: string;
  notice: string;
}

export interface ContactSubmissionAdapter {
  readonly mode: "static-mailto";
  prepareSubmission(
    payload: ContactInquiryInput,
    recipients: readonly string[],
  ): ContactSubmissionResult;
}

const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactInquiry(
  input: ContactInquiryInput,
  recipients: readonly string[],
): ContactInquiryErrors {
  const errors: ContactInquiryErrors = {};
  const name = input.senderName.trim();
  const email = input.senderEmail.trim();
  const subject = input.subject.trim();
  const message = input.message.trim();

  if (name.length < 2) {
    errors.senderName = "Please enter your name (at least 2 characters).";
  }
  if (!BASIC_EMAIL_RE.test(email)) {
    errors.senderEmail = "Please enter a valid email address so a sponsor can reply.";
  }
  if (
    !recipients.includes(input.recipientEmail) ||
    !/^[a-z0-9._-]+@cit\.edu\.in$/i.test(input.recipientEmail)
  ) {
    errors.recipientEmail = "Select one of the verified institutional faculty sponsor addresses.";
  }
  if (subject.length < 4) {
    errors.subject = "Please enter a concise subject (at least 4 characters).";
  }
  if (message.length < 10) {
    errors.message = "Please enter at least 10 characters describing your chapter inquiry.";
  }

  return errors;
}

/**
 * Narrow static export submission boundary replacing the non-functional legacy
 * PHP endpoint. Prepares validated client mailto dispatch and copyable text
 * without inventing automated server delivery. Swap adapter when a static-safe
 * form endpoint is approved.
 */
export const STATIC_MAILTO_ADAPTER: ContactSubmissionAdapter = {
  mode: "static-mailto",
  prepareSubmission(payload, recipients) {
    const errors = validateContactInquiry(payload, recipients);
    if (Object.keys(errors).length > 0) {
      throw new Error("Cannot prepare contact inquiry draft with validation errors.");
    }

    const name = payload.senderName.trim();
    const senderEmail = payload.senderEmail.trim();
    const subject = `[ACM CIT] ${payload.subject.trim()}`;
    const body = `${payload.message.trim()}\n\n--\nSender: ${name}\nReply email: ${senderEmail}`;
    const recipient = payload.recipientEmail;

    const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const formattedDraft = `To: ${recipient}\nSubject: ${subject}\n\n${body}`;

    return {
      status: "draft-ready",
      mailtoUrl,
      formattedDraft,
      notice:
        "No automated web-form endpoint is connected. Open your email app or copy the draft to send it.",
    };
  },
};
