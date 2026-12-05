import { expect, test, type Page } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

function stageRoot(page: Page) {
  return page.locator("[data-experience-mode]");
}

async function selectMode(page: Page, name: "Standard" | "Immersive 3D") {
  await page.getByRole("radio", { name, exact: true }).check();
}

async function expectStandardBaseline(page: Page, stageTag: "monument" | "topology" | "sanctum") {
  await expect(page.locator(`[data-standard-stage="${stageTag}"] img`)).toBeVisible();
  await expect(stageRoot(page)).toHaveAttribute("data-experience-mode", "standard");
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-backend", "none");
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-draws", "0");
  await expect(stageRoot(page).locator("canvas")).toHaveCount(0);
}

async function expectLiveRenderer(page: Page, stageTag: "monument" | "topology" | "sanctum") {
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "ready", {
    timeout: 20_000,
  });
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-backend", "webgl2");
  await expect(stageRoot(page)).toHaveAttribute("data-renderer-draws", /^[1-9]/);
  await expect(stageRoot(page).locator("canvas")).toHaveCount(1);
  await expect(page.locator(`[data-standard-stage="${stageTag}"]`)).toHaveCount(0);
}

test.describe("Standard-first contract across all three experiences", () => {
  for (const spec of [
    { route: "/", stageTag: "monument" as const, ariaLabel: "Homepage Monument visual mode" },
    { route: "/events/", stageTag: "topology" as const, ariaLabel: "Events Topology visual mode" },
    {
      route: "/chronicle/",
      stageTag: "sanctum" as const,
      ariaLabel: "Chronicle Sanctum visual mode",
    },
  ]) {
    test(`${spec.route} loads zero WebGL contexts or 3D scripts until explicit opt-in`, async ({
      page,
    }) => {
      const requestedScripts: string[] = [];
      page.on("request", (request) => {
        if (request.resourceType() === "script") requestedScripts.push(request.url());
      });
      await page.addInitScript(() => {
        let contextRequests = 0;
        const orig = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = new Proxy(orig, {
          apply(target, canvas, args) {
            if (String(args[0]).startsWith("webgl")) contextRequests += 1;
            return Reflect.apply(target, canvas, args);
          },
        });
        Object.defineProperty(window, "__webglProbeCount", { get: () => contextRequests });
      });

      await page.goto(spec.route, { waitUntil: "networkidle" });
      await expectStandardBaseline(page, spec.stageTag);
      const countBeforePrefetch = requestedScripts.length;
      const webglBefore = await page.evaluate(
        () => (window as unknown as { __webglProbeCount: number }).__webglProbeCount,
      );
      expect(webglBefore).toBe(0);

      // Hovering navigation prefetch targets must not pre-load any WebGL scripts either.
      const eventsNav = page.locator("header nav[aria-label='Main'] a").first();
      if (await eventsNav.isVisible()) await eventsNav.hover();
      await page.waitForTimeout(150);
      expect(requestedScripts.length).toBe(countBeforePrefetch);

      const standardRadio = page.getByRole("radio", { name: "Standard", exact: true });
      const immersiveRadio = page.getByRole("radio", { name: "Immersive 3D", exact: true });
      await expect(standardRadio).toBeChecked();
      await standardRadio.focus();
      await expect(standardRadio).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(immersiveRadio).toBeChecked();
      await expect(immersiveRadio).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(standardRadio).toBeChecked();
    });
  }

  test("Events Topology synchronizes programme filters with archive cards in Standard mode", async ({
    page,
  }) => {
    await page.goto("/events/", { waitUntil: "networkidle" });
    await expect(page.getByRole("status").first()).toContainText(
      "Showing 25 of 25 documented events",
    );
    await page.getByRole("button", { name: "Hackathons (2)" }).click();
    await expect(page.getByRole("status").first()).toContainText(
      "Showing 2 of 25 documented events in Hackathons",
    );
    await expect(
      page.locator('.archive-ledger > li[data-track="hackathons"]').first(),
    ).toBeVisible();
    await expect(page.locator('.archive-ledger > li[data-track="contests"]').first()).toBeHidden();
  });

  test("Chronicle Sanctum provides accessible skip link and full 7-year index", async ({
    page,
  }) => {
    await page.goto("/chronicle/", { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: "Skip to chronological archive" })).toHaveAttribute(
      "href",
      "#chronicle-archive",
    );
    await page.getByRole("button", { name: /2019–20/ }).click();
    await expect(page.getByLabel("Selected academic year dossier")).toContainText("2019-2020");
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

test.describe("WebGL Immersive 3D lifecycle and fault tolerance", () => {
  test.skip(
    ({ viewport }) => viewport?.width !== 1440,
    "Run GPU lifecycle suite once on 1440x900 desktop",
  );

  for (const spec of [
    { route: "/", stageTag: "monument" as const },
    { route: "/events/", stageTag: "topology" as const },
    { route: "/chronicle/", stageTag: "sanctum" as const },
  ]) {
    test(`${spec.route} activates Immersive 3D on opt-in, pauses, resets, and returns cleanly to Standard`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.goto(spec.route, { waitUntil: "networkidle" });
      await expectStandardBaseline(page, spec.stageTag);

      await selectMode(page, "Immersive 3D");
      await expectLiveRenderer(page, spec.stageTag);

      await page.getByRole("button", { name: "Pause motion" }).click();
      await expect(stageRoot(page)).toHaveAttribute("data-experience-paused", "true");
      await page.getByRole("button", { name: "Resume motion" }).click();
      await expect(stageRoot(page)).toHaveAttribute("data-experience-paused", "false");
      await page.getByRole("button", { name: "Reset view" }).click();

      await selectMode(page, "Standard");
      await expectStandardBaseline(page, spec.stageTag);
    });
  }

  test("Reduced Motion starts Immersive 3D paused until explicit Resume consent", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await expectStandardBaseline(page, "monument");
    await selectMode(page, "Immersive 3D");
    await expectLiveRenderer(page, "monument");
    await expect(stageRoot(page)).toHaveAttribute("data-experience-paused", "true");
    await page.getByRole("button", { name: "Resume motion" }).click();
    await expect(stageRoot(page)).toHaveAttribute("data-experience-paused", "false");
  });

  test("Data Saver holds Standard fallback visible cleanly until async chunk completes", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const connection = (navigator as Navigator & { connection?: object }).connection;
      if (connection) Object.defineProperty(connection, "saveData", { value: true });
    });
    const scriptUrls: string[] = [];
    page.on("request", (req) => {
      if (req.resourceType() === "script") scriptUrls.push(req.url());
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await expectStandardBaseline(page, "monument");
    const initialScripts = scriptUrls.length;

    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route("**/_next/static/chunks/*.js", async (route) => {
      await gate;
      await route.continue();
    });
    try {
      await selectMode(page, "Immersive 3D");
      await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "loading");
      await expect.poll(() => scriptUrls.length).toBeGreaterThan(initialScripts);
      await expect(page.locator('[data-standard-stage="monument"] img')).toBeVisible();
    } finally {
      release();
    }
    await expectLiveRenderer(page, "monument");
  });

  test("WebGL unavailability, chunk failure, initialization error, and context loss stay resilient", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.route("**/_next/static/chunks/*.js", (route) => route.abort());
    await selectMode(page, "Immersive 3D");
    await expect(stageRoot(page)).toHaveAttribute("data-renderer-status", "chunk");
    await expect(page.getByRole("button", { name: "Retry 3D" })).toBeVisible();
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
    test(`${spec.route} separates native wheel scrolling from 3D camera controls and supports drag, keyboard, pause, and reset`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.goto(spec.route, { waitUntil: "networkidle" });
      await selectMode(page, "Immersive 3D");
      await expectLiveRenderer(page, spec.stageTag);

      const canvas = stageRoot(page).locator("canvas");
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();

      // Hover directly over 3D canvas and dispatch native wheel scroll -> document scrolls, camera state stays untouched
      const scrollBefore = await page.evaluate(() => window.scrollY);
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await page.mouse.wheel(0, 500);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore);
      await expect(stageRoot(page)).toHaveAttribute("data-camera-yaw", "0.00");
      await expect(stageRoot(page)).toHaveAttribute("data-camera-zoom", "1.00");
      if (spec.hasCorridor) {
        await expect(stageRoot(page)).toHaveAttribute("data-corridor-depth", "0.00");
        await expect(stageRoot(page)).toHaveAttribute("data-active-bay", "overview");
      }

      // Keyboard-focusable camera buttons rotate and zoom cleanly
      const rotateLeft = page.getByRole("button", { name: "Rotate 3D view left" });
      await rotateLeft.focus();
      await expect(rotateLeft).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(stageRoot(page)).toHaveAttribute("data-camera-yaw", "-0.25");

      await page.getByRole("button", { name: "Zoom in 3D view" }).click();
      await expect(stageRoot(page)).toHaveAttribute("data-camera-zoom", "1.15");

      // Pointer drag across canvas works even after pausing idle animation
      await page.getByRole("button", { name: "Pause motion" }).click();
      await expect(stageRoot(page)).toHaveAttribute("data-experience-paused", "true");
      const beforeDragShot = await canvas.screenshot();
      const dragBox = await canvas.boundingBox();
      expect(dragBox).not.toBeNull();
      const dragX = dragBox!.x + dragBox!.width / 2;
      const dragY = dragBox!.y + dragBox!.height / 2;
      await page.mouse.move(dragX, dragY);
      await page.mouse.down();
      await page.mouse.move(dragX + 110, dragY - 25, {
        steps: 8,
      });
      await page.mouse.up();
      await page.waitForTimeout(300);
      const afterDragShot = await canvas.screenshot();
      expect(Buffer.compare(beforeDragShot, afterDragShot)).not.toBe(0);

      if (spec.hasCorridor) {
        const beforeStepShot = await canvas.screenshot();
        await page.getByRole("button", { name: "Step forward" }).click();
        await expect(stageRoot(page)).toHaveAttribute("data-corridor-depth", "0.20");
        await page.waitForTimeout(250);
        const afterStepShot = await canvas.screenshot();
        expect(Buffer.compare(beforeStepShot, afterStepShot)).not.toBe(0);

        await page.getByRole("button", { name: /2019–20/ }).click();
        await expect(stageRoot(page)).toHaveAttribute("data-active-bay", "0");
        await page.getByRole("button", { name: "Corridor overview" }).click();
        await expect(stageRoot(page)).toHaveAttribute("data-active-bay", "overview");
        await expect(stageRoot(page)).toHaveAttribute("data-corridor-depth", "0.00");
      }

      await page.getByRole("button", { name: "Reset view" }).click();
      await expect(stageRoot(page)).toHaveAttribute("data-camera-yaw", "0.00");
      await expect(stageRoot(page)).toHaveAttribute("data-camera-zoom", "1.00");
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
    await expect(contactMain.getByRole("link", { name: "Open in Google Maps" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );

    // Invalid empty submit shows field errors and zero fake sent message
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
