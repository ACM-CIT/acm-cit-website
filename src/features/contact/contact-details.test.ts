import { describe, expect, it } from "vitest";
import { CONTACT_CHANNELS } from "@/features/contact/contact-details";

describe("contact channels", () => {
  it("publishes only institutional email addresses", () => {
    expect(CONTACT_CHANNELS.length).toBeGreaterThan(0);
    for (const channel of CONTACT_CHANNELS) {
      expect(channel.href).toBe(`mailto:${channel.value}`);
      expect(channel.value).toMatch(/@cit\.edu\.in$/);
    }
  });
});
