import { describe, expect, it } from "vitest";
import { resolveExperienceMode } from "@/lib/experience-capabilities";

describe("resolveExperienceMode (native direct 3D)", () => {
  const capableDesktop = {
    webgl2Supported: true,
    prefersReducedMotion: false,
    saveData: false,
    coarsePointer: false,
    viewportWidth: 1440,
  };

  it("activates full direct 3D automatically on capable desktop devices", () => {
    expect(resolveExperienceMode(capableDesktop)).toEqual({ mode: "full" });
  });

  it("activates compact tier on narrow or coarse-pointer devices", () => {
    expect(resolveExperienceMode({ ...capableDesktop, viewportWidth: 390 })).toEqual({
      mode: "compact",
    });
    expect(resolveExperienceMode({ ...capableDesktop, coarsePointer: true })).toEqual({
      mode: "compact",
    });
  });

  it("falls back automatically without user intervention on Save-Data or missing WebGL2", () => {
    const saveData = resolveExperienceMode({ ...capableDesktop, saveData: true });
    expect(saveData.mode).toBe("fallback");
    expect(saveData.notice).toContain("Data Saver");

    const noWebgl = resolveExperienceMode({ ...capableDesktop, webgl2Supported: false });
    expect(noWebgl.mode).toBe("fallback");
    expect(noWebgl.notice).toContain("WebGL2 graphics are unavailable");
  });

  it("honors explicit WebGL2 check while preserving reduced-motion support", () => {
    const res = resolveExperienceMode(
      { ...capableDesktop, prefersReducedMotion: true, webgl2Supported: false },
      true,
    );
    expect(res.mode).toBe("full");
  });
});
