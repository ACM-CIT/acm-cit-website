import { describe, expect, it } from "vitest";
import { CAMPUS_LOCATION, buildContactChannels } from "@/features/contact/contact-details";

describe("contact channels and campus location", () => {
  it("publishes all verified institutional faculty sponsor addresses", () => {
    const channels = buildContactChannels([
      { name: "Ms. S. Nithya", email: "nithya@cit.edu.in" },
      { name: "Dr. Vivek M.", email: "vivekm@cit.edu.in" },
    ]);
    expect(channels).toHaveLength(2);
    for (const channel of channels) {
      expect(channel.href).toBe(`mailto:${channel.value}`);
      expect(channel.value).toMatch(/@cit\.edu\.in$/);
    }
  });

  it("publishes verified Coimbatore Institute of Technology coordinates and map links", () => {
    expect(CAMPUS_LOCATION.latitude).toBeCloseTo(11.02752, 6);
    expect(CAMPUS_LOCATION.longitude).toBeCloseTo(77.02724, 6);
    expect(CAMPUS_LOCATION.googleMapsHref).toContain("11.02752,77.02724");
    const map = new URL(CAMPUS_LOCATION.openStreetMapHref);
    expect(map.searchParams.get("mlat")).toBe("11.02752");
    expect(map.searchParams.get("mlon")).toBe("77.02724");
    expect(CAMPUS_LOCATION.plusCode).toBe("7J3V22HG+2V");
  });
});
