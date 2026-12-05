import { describe, expect, it } from "vitest";
import {
  STATIC_MAILTO_ADAPTER,
  validateContactInquiry,
} from "@/features/contact/contact-submission";

const recipients = ["nithya@cit.edu.in", "vivekm@cit.edu.in"];

describe("contact submission boundary", () => {
  it("flags incomplete or non-institutional recipients", () => {
    const errors = validateContactInquiry(
      {
        senderName: "A",
        senderEmail: "not-an-email",
        recipientEmail: "unknown@example.org",
        subject: "Hi",
        message: "Short",
      },
      recipients,
    );

    expect(errors.senderName).toBeDefined();
    expect(errors.senderEmail).toBeDefined();
    expect(errors.recipientEmail).toBeDefined();
    expect(errors.subject).toBeDefined();
    expect(errors.message).toBeDefined();
  });

  it("prepares a validated mailto dispatch and copyable draft without claiming server delivery", () => {
    const result = STATIC_MAILTO_ADAPTER.prepareSubmission(
      {
        senderName: "Priya N",
        senderEmail: "priya@cit.edu.in",
        recipientEmail: "nithya@cit.edu.in",
        subject: "Hackathon collaboration inquiry",
        message: "We would like to discuss joint technical workshop scheduling for this semester.",
      },
      recipients,
    );

    expect(result.status).toBe("draft-ready");
    expect(result.mailtoUrl).toMatch(/^mailto:nithya@cit\.edu\.in\?subject=/);
    expect(result.formattedDraft).toContain("To: nithya@cit.edu.in");
    expect(result.formattedDraft).toContain("Reply email: priya@cit.edu.in");
    expect(result.notice).toMatch(/No automated web-form endpoint is connected/i);
  });
});
