import { describe, expect, it } from "vitest";
import { resolveExperienceMode } from "@/lib/experience-capabilities";

describe("resolveExperienceMode", () => {
  const capableDesktop = {
    webgl2Supported: true,
    prefersReducedMotion: false,
    saveData: false,
    coarsePointer: false,
    viewportWidth: 1440,
  };

  it("stays strictly standard before explicit Immersive 3D opt-in regardless of WebGL support", () => {
    expect(resolveExperienceMode("standard", capableDesktop)).toEqual({ mode: "standard" });
    expect(
      resolveExperienceMode("standard", { ...capableDesktop, saveData: true }).notice,
    ).toContain("Data Saver is active");
  });

  it("falls back safely to standard when WebGL2 is unavailable upon Immersive opt-in", () => {
    const res = resolveExperienceMode("immersive", { ...capableDesktop, webgl2Supported: false });
    expect(res.mode).toBe("standard");
    expect(res.notice).toContain("WebGL2 graphics are unavailable");
  });

  it("enables compact or full immersive tiers when explicitly activated and reduced-motion notice", () => {
    const mobile = resolveExperienceMode("immersive", { ...capableDesktop, viewportWidth: 390 });
    expect(mobile.mode).toBe("compact");

    const reduced = resolveExperienceMode(
      "immersive",
      { ...capableDesktop, prefersReducedMotion: true, webgl2Supported: false },
      true,
    );
    expect(reduced.mode).toBe("full");
    expect(reduced.notice).toContain("starts paused");
  });
});
