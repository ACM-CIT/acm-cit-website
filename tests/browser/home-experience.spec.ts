import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

function stageRoot(page: Page) {
  return page.locator("[data-render-mode]");
}

async function expectFallbackBaseline(page: Page, stageTag: "monument" | "topology" | "sanctum") {
  await expect(page.locator(`[data-standard-stage="${stageTag}"] img`)).toBeVisible();
  await expect(stageRoot(page)).toHaveAttribute("data-render-mode", "fallback");
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-backend", "none");
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-draws", "0");
}

async function expectLiveRenderer(page: Page, stageTag: "monument" | "topology" | "sanctum") {
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "ready", {
    timeout: 25_000,
  });
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-backend", "webgl2");
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-draws", /^[1-9]/);
  await expect(stageRoot(page).locator("canvas")).toHaveCount(1);
  await expect(page.locator(`[data-standard-stage="${stageTag}"]`)).toHaveCount(0);
}

test.describe("Direct 3D experiences eliminate dual-mode and camera toolbars", () => {
  for (const spec of [
    { route: "/", stageTag: "monument" as const },
    { route: "/events/", stageTag: "topology" as const },
    { route: "/chronicle/", stageTag: "sanctum" as const },
  ]) {
    test(`${spec.route} auto-initializes interactive WebGL2 with zero mode selectors or camera buttons`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.goto(spec.route, { waitUntil: "networkidle" });
      await expectLiveRenderer(page, spec.stageTag);

      // Obsolete dual-mode radios and camera toolbar buttons must not exist.
      await expect(page.getByRole("radio", { name: "Standard" })).toHaveCount(0);
      await expect(page.getByRole("radio", { name: "Immersive 3D" })).toHaveCount(0);
      for (const removed of [
        "Pause motion",
        "Resume motion",
        "Reset view",
        "Rotate left",
        "Rotate right",
        "Zoom in",
        "Zoom out",
        "Corridor overview",
        "Step back",
        "Step forward",
      ]) {
        await expect(page.getByRole("button", { name: removed, exact: true })).toHaveCount(0);
      }
    });
  }

  test("Events Topology synchronizes projected HTML pins and filter buttons with the archive", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/events/", { waitUntil: "networkidle" });
    await expectLiveRenderer(page, "topology");
    await expect(page.getByRole("status").first()).toContainText(
      "Showing 25 of 25 documented events",
    );
    const pin = page.locator('[data-track-pin="hackathons"]');
    await expect(pin).toBeVisible();
    await pin.click();
    await expect(pin).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("status").first()).toContainText(
      "Showing 2 of 25 documented events in Hackathons",
    );
    await expect(
      page.locator('.archive-ledger > li[data-track="hackathons"]').first(),
    ).toBeVisible();
    await expect(page.locator('.archive-ledger > li[data-track="contests"]').first()).toBeHidden();
  });

  test("Chronicle Sanctum provides accessible skip link, HUD caption, and full 7-year index", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/chronicle/", { waitUntil: "networkidle" });
    await expectLiveRenderer(page, "sanctum");
    await expect(page.getByRole("link", { name: "Skip to chronological archive" })).toHaveAttribute(
      "href",
      "#chronicle-archive",
    );
    await page.getByRole("button", { name: /2019–20/ }).click();
    await expect(page.getByLabel("Selected academic year dossier")).toContainText("2019-2020");
    await expect(page.locator(".sanctum-hud-caption")).toContainText("2019-2020");
    await expect(page.locator("#chronicle-archive ol > li")).toHaveCount(7);
  });

  test("320 CSS px reflow has zero horizontal overflow across all primary routes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const route of ["/", "/events/", "/chronicle/", "/people/", "/about/", "/contact/"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `expected <= 0 overflow at 320px on ${route}`).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("Direct-manipulation gestures, fallback resilience, and active-3D accessibility", () => {
  test.skip(
    ({ viewport }) => viewport?.width !== 1440,
    "Run GPU lifecycle and gesture suite once on 1440x900 desktop",
  );

  test("Save-Data automatically preserves static fallback without requesting WebGL2", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const connection = (navigator as Navigator & { connection?: object }).connection;
      if (connection) Object.defineProperty(connection, "saveData", { value: true });
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await expectFallbackBaseline(page, "monument");
    await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "fallback");
  });

  test("Chunk failure and WebGL context loss fall back automatically and recover via Retry 3D", async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Extract initial SSR/bootstrap chunk filenames (production Next.js chunks are opaque hashes).
    const homeHtml = await (await request.get("/")).text();
    const initialChunks = new Set(
      [...homeHtml.matchAll(/\/_next\/static\/chunks\/[^"'\s]+\.js/g)].map((m) => m[0]),
    );
    expect(initialChunks.size).toBeGreaterThan(0);

    await page.route("**/_next/static/chunks/*.js", async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      if (!initialChunks.has(pathname)) await route.abort();
      else await route.continue();
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "chunk", {
      timeout: 15_000,
    });
    await expect(page.getByRole("button", { name: "Retry 3D" })).toBeVisible();
    await expect(page.locator('[data-standard-stage="monument"] img')).toBeVisible();

    await page.unroute("**/_next/static/chunks/*.js");
    await page.getByRole("button", { name: "Retry 3D" }).click();
    await expectLiveRenderer(page, "monument");

    await page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
      const ext = canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context");
      if (!ext) throw new Error("Missing WEBGL_lose_context");
      ext.loseContext();
    });
    await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "context");
    await expect(page.locator('[data-standard-stage="monument"] img')).toBeVisible();
    await page.getByRole("button", { name: "Retry 3D" }).click();
    await expectLiveRenderer(page, "monument");
  });

  for (const spec of [
    { route: "/", stageTag: "monument" as const, hasCorridor: false },
    { route: "/events/", stageTag: "topology" as const, hasCorridor: false },
    { route: "/chronicle/", stageTag: "sanctum" as const, hasCorridor: true },
  ]) {
    test(`${spec.route} supports non-trapped page scroll, drag/swipe, keyboard zoom/reset, and AA accessibility`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.goto(spec.route, { waitUntil: "networkidle" });
      await expectLiveRenderer(page, spec.stageTag);

      const canvas = stageRoot(page).locator("canvas");
      const region = page.locator(".stage-interactive-shell");
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();

      // Casual wheel over unfocused canvas must scroll the page normally.
      const scrollBefore = await page.evaluate(() => window.scrollY);
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await page.mouse.wheel(0, 480);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore);
      await expect(stageRoot(page)).toHaveAttribute("data-camera-zoom", "1.00");

      // Keyboard zoom, arrow-key orbit/scrub, and reset work on the focused interactive region.
      await region.focus();
      await page.keyboard.press("+");
      await expect(stageRoot(page)).not.toHaveAttribute("data-camera-zoom", "1.00");
      await page.keyboard.press("0");
      await expect(stageRoot(page)).toHaveAttribute("data-camera-zoom", "1.00");
      const beforeArrowShot = await canvas.screenshot();
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(300);
      if (spec.hasCorridor) {
        await expect
          .poll(async () =>
            Number((await stageRoot(page).getAttribute("data-corridor-depth")) ?? "0"),
          )
          .toBeGreaterThan(0);
      } else {
        const afterArrowShot = await canvas.screenshot();
        expect(Buffer.compare(beforeArrowShot, afterArrowShot)).not.toBe(0);
      }
      await page.keyboard.press("0");
      await page.waitForTimeout(250);

      // Active 3D light-theme composition must satisfy WCAG 2.1 AA.
      const accessibility = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        accessibility.violations,
        `${spec.route} (active direct 3D): ` +
          accessibility.violations
            .map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)
            .join("\n"),
      ).toEqual([]);

      // Direct pointer drag / horizontal corridor scrub updates rendered frame pixels.
      const beforeDragShot = await canvas.screenshot();
      const dragBox = await canvas.boundingBox();
      expect(dragBox).not.toBeNull();
      const cx = dragBox!.x + dragBox!.width / 2;
      const cy = dragBox!.y + dragBox!.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx - 120, cy - 18, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(350);
      const afterDragShot = await canvas.screenshot();
      expect(Buffer.compare(beforeDragShot, afterDragShot)).not.toBe(0);

      if (spec.hasCorridor) {
        await expect
          .poll(async () =>
            Number((await stageRoot(page).getAttribute("data-corridor-depth")) ?? "0"),
          )
          .toBeGreaterThan(0);
        await page.keyboard.press("0");
        await expect(stageRoot(page)).toHaveAttribute("data-corridor-depth", "0.00");
      }
    });
  }

  test("/, /about/, /people/, and /contact/ reconcile faculty roster without stale or duplicated claims", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const homeMain = page.locator("main");
    await expect(homeMain.getByRole("heading", { name: "Faculty sponsorship" })).toBeVisible();
    await expect(
      homeMain.getByRole("link", { name: /nithya@cit\.edu\.in|vivekm@cit\.edu\.in/ }),
    ).toHaveCount(0);
    await expect(homeMain.getByRole("link", { name: /View full chapter roster/ })).toHaveAttribute(
      "href",
      "/people/",
    );

    await page.goto("/about/", { waitUntil: "networkidle" });
    const aboutMain = page.locator("main");
    await expect(
      aboutMain.getByText(/Department of Computer Science and Engineering/),
    ).toBeVisible();
    await expect(aboutMain.getByText(/CIT Sandwich Polytechnic College/)).toBeVisible();
    await expect(aboutMain.getByText(/Sangeetha Mariammal|Geetha/)).toHaveCount(0);
    await expect(aboutMain.getByRole("link", { name: "People directory" })).toHaveAttribute(
      "href",
      "/people/",
    );

    await page.goto("/people/", { waitUntil: "networkidle" });
    const peopleMain = page.locator("main");
    await expect(
      peopleMain.getByText(
        /2 current faculty sponsors · 2 former faculty sponsors · 6 documented student roles/,
      ),
    ).toBeVisible();
    await expect(peopleMain.getByRole("heading", { name: "Ms. S. Nithya" })).toBeVisible();
    await expect(peopleMain.getByRole("heading", { name: "Dr. Vivek M." })).toBeVisible();
    await expect(
      peopleMain.getByRole("heading", { name: "Dr. S. Sangeetha Mariammal" }),
    ).toBeVisible();
    await expect(peopleMain.getByRole("heading", { name: "Dr. N. Geetha" })).toBeVisible();
    const peopleOverlap = await peopleMain.evaluate((main) => {
      const issues: string[] = [];
      for (const selector of [".faculty-grid > li", ".people-ledger > li"]) {
        const boxes = [...main.querySelectorAll(selector)].map((el) => ({
          text: (el.textContent ?? "").trim().slice(0, 40),
          rect: el.getBoundingClientRect(),
        }));
        for (let i = 0; i < boxes.length; i += 1) {
          for (let j = i + 1; j < boxes.length; j += 1) {
            const a = boxes[i]!.rect;
            const b = boxes[j]!.rect;
            const overlap = !(
              a.right <= b.left + 1 ||
              b.right <= a.left + 1 ||
              a.bottom <= b.top + 1 ||
              b.bottom <= a.top + 1
            );
            if (overlap) issues.push(`${selector}: ${boxes[i]!.text} vs ${boxes[j]!.text}`);
          }
        }
      }
      return issues;
    });
    expect(peopleOverlap).toEqual([]);

    await page.goto("/contact/", { waitUntil: "networkidle" });
    const contactMain = page.locator("main");
    await expect(
      contactMain.getByRole("link", { name: "vivekm@cit.edu.in", exact: true }),
    ).toBeVisible();
    await expect(contactMain.getByRole("link", { name: "ssangeetha@cit.edu.in" })).toHaveCount(0);
    await expect(contactMain.getByRole("link", { name: "geetha.n@cit.edu.in" })).toHaveCount(0);
    await expect(contactMain.getByRole("link", { name: "nithya@cit.edu.in" })).toBeVisible();
    await expect(
      contactMain.locator("dd").getByText(/11\.02752\u00b0 N, 77\.02724\u00b0 E/),
    ).toBeVisible();
    await expect(contactMain.getByRole("link", { name: "Google Maps" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );

    await contactMain.getByRole("button", { name: "Prepare inquiry draft" }).click();
    await expect(contactMain.getByText(/Please enter your name/i)).toBeVisible();
    await expect(contactMain.getByText(/not sent automatically/i)).toHaveCount(0);

    await contactMain.getByLabel("Your name").fill("Arjun K");
    await contactMain.getByLabel("Reply email").fill("arjun@cit.edu.in");
    await contactMain.getByLabel("Faculty sponsor recipient").selectOption("nithya@cit.edu.in");
    await contactMain.getByLabel("Subject").fill("Spring technical workshop");
    await contactMain
      .getByLabel("Message")
      .fill("Requesting chapter faculty sponsor coordination for a technical workshop.");
    await contactMain.getByRole("button", { name: "Prepare inquiry draft" }).click();

    await expect(
      contactMain.getByRole("status").filter({ hasText: /not sent automatically/i }),
    ).toBeVisible();
    await expect(contactMain.getByRole("link", { name: "Open in email app" })).toHaveAttribute(
      "href",
      /^mailto:nithya@cit\.edu\.in\?subject=/,
    );
  });
});
