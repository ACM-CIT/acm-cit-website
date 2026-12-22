import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Request } from "@playwright/test";
import { get } from "node:http";

test.use({ reducedMotion: "reduce" });

const PORT = Number.parseInt(process.env.PLAYWRIGHT_PORT ?? "4173", 10);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const ABOUT_SEGMENT = "/about/__next.about.__PAGE__.txt";

const ROUTES = [
  { name: "home", path: "/", heading: "Computing, together." },
  { name: "event listing", path: "/events/", heading: "Events" },
  {
    name: "chronicle",
    path: "/chronicle/",
    heading: "Chronicle of Chapter Programmes",
  },
  {
    name: "event detail",
    path: "/events/aws-workshop-2019/",
    heading: "AWS Workshop",
  },
  {
    name: "academic-year archive",
    path: "/events/year/2019-2020/",
    heading: "Events in 2019-2020",
  },
  { name: "people", path: "/people/", heading: "People" },
  { name: "about", path: "/about/", heading: "About" },
  { name: "contact", path: "/contact/", heading: "Contact" },
  { name: "custom 404", path: "/not-a-real-route/", heading: "Page not found", status: 404 },
] as const;

interface RuntimeProblems {
  consoleErrors: string[];
  pageErrors: string[];
  requestErrors: string[];
  responseErrors: string[];
  successfulResources: Set<string>;
  pendingRequests: Set<Request>;
}

function observeRuntime(page: Page, allowedResponseUrl?: string): RuntimeProblems {
  const problems: RuntimeProblems = {
    consoleErrors: [],
    pageErrors: [],
    requestErrors: [],
    responseErrors: [],
    successfulResources: new Set(),
    pendingRequests: new Set(),
  };

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const isExpectedNotFoundNavigation =
      allowedResponseUrl &&
      message.location().url === allowedResponseUrl &&
      message.text() ===
        "Failed to load resource: the server responded with a status of 404 (Not Found)";
    if (!isExpectedNotFoundNavigation) problems.consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => problems.pageErrors.push(error.message));
  page.on("request", (request) => problems.pendingRequests.add(request));
  page.on("requestfinished", (request) => problems.pendingRequests.delete(request));
  page.on("requestfailed", (request) => {
    problems.pendingRequests.delete(request);
    problems.requestErrors.push(
      `${request.url()}: ${request.failure()?.errorText ?? "unknown error"}`,
    );
  });
  page.on("response", (response) => {
    const expected404 =
      response.url() === allowedResponseUrl &&
      response.status() === 404 &&
      response.request().isNavigationRequest();
    if (response.status() >= 400 && !expected404) {
      problems.responseErrors.push(`${response.status()} ${response.url()}`);
    }
    const url = new URL(response.url());
    if (response.ok() && url.origin === BASE_URL) problems.successfulResources.add(url.pathname);
  });
  return problems;
}

async function expectNavigation(
  page: Page,
  problems: RuntimeProblems,
  path: string,
  heading: string,
) {
  await expect(page).toHaveURL(`${BASE_URL}${path}`, { timeout: 10_000 });
  await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
  await expect
    .poll(
      () =>
        [...problems.successfulResources].some(
          (resource) =>
            resource === path ||
            resource === `${path}index.txt` ||
            resource.startsWith(`${path}__next.`),
        ),
      { message: `expected a successful document or route-payload response for ${path}` },
    )
    .toBe(true);
  await expect.poll(() => problems.pendingRequests.size).toBe(0);
  expectCleanRuntime(problems);
}

async function primaryLink(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 0) < 768) {
    const menu = page.locator("header details");
    if ((await menu.getAttribute("open")) === null) await menu.locator("summary").click();
    await expect(menu).toHaveAttribute("open", "");
  }
  return page.locator("header").getByRole("navigation", { name: "Main" }).getByRole("link", {
    name,
    exact: true,
  });
}

function expectCleanRuntime(problems: RuntimeProblems) {
  expect(problems.consoleErrors, "browser console errors").toEqual([]);
  expect(problems.pageErrors, "uncaught page errors").toEqual([]);
  expect(problems.requestErrors, "failed browser requests").toEqual([]);
  expect(problems.responseErrors, "unexpected HTTP error responses").toEqual([]);
}

async function expectValidHeadingOrder(page: Page) {
  const headings = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((elements) =>
    elements.map((element) => ({
      level: Number(element.tagName.slice(1)),
      text: element.textContent?.trim() ?? "",
    })),
  );
  expect(
    headings.filter(({ level }) => level === 1),
    "page must contain exactly one h1",
  ).toHaveLength(1);
  expect(headings[0]?.level, "the first heading must be h1").toBe(1);
  for (let index = 1; index < headings.length; index += 1) {
    const previous = headings[index - 1];
    const current = headings[index];
    expect(
      current!.level - previous!.level,
      `heading level skips from h${previous!.level} (${previous!.text}) to h${current!.level} (${current!.text})`,
    ).toBeLessThanOrEqual(1);
  }
}

async function expectInternalLinksResolve(page: Page) {
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href"))
        .filter((href): href is string => Boolean(href)),
    );
  const pageUrl = page.url();
  const localUrls = [
    ...new Set(
      hrefs
        .filter((href) => !href.startsWith("#"))
        .map((href) => new URL(href, pageUrl))
        .filter((url) => url.origin === BASE_URL)
        .map((url) => url.href),
    ),
  ];

  for (const url of localUrls) {
    const response = await page.request.get(url, { failOnStatusCode: false });
    expect(response.status(), `internal link must resolve: ${url}`).toBeLessThan(400);
  }
}

for (const route of ROUTES) {
  test(`${route.name} has sound structure and accessibility`, async ({ page }) => {
    const expectedStatus = "status" in route ? route.status : 200;
    const expectedUrl = expectedStatus === 404 ? `${BASE_URL}${route.path}` : undefined;
    const problems = observeRuntime(page, expectedUrl);
    const response = await page.goto(route.path, { waitUntil: "networkidle" });

    expect(response?.status()).toBe(expectedStatus);
    await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible();
    await expectValidHeadingOrder(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "page must not overflow horizontally").toBeLessThanOrEqual(0);

    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      accessibility.violations,
      accessibility.violations
        .map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} nodes)`)
        .join("\n"),
    ).toEqual([]);

    await expectInternalLinksResolve(page);
    await expect(page.locator('a[href*="ACM-CIT/acm-cit-website"]')).toHaveCount(0);
    expectCleanRuntime(problems);
  });
}

test("keyboard users can skip repeated navigation and see focus", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  const focusStyle = await skipLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  expect(focusStyle.outlineStyle).not.toBe("none");
  expect(Number.parseFloat(focusStyle.outlineWidth)).toBeGreaterThanOrEqual(3);

  await page.keyboard.press("Enter");
  await expect(page.locator("main#main-content")).toBeFocused();
  await expect(page).toHaveURL(/#main-content$/);
});

test("primary navigation works by keyboard at each breakpoint", async ({ page }) => {
  const problems = observeRuntime(page);
  await page.goto("/", { waitUntil: "networkidle" });
  const isMobile = (page.viewportSize()?.width ?? 0) < 768;

  if (isMobile) {
    const disclosure = page.locator("header details");
    const summary = disclosure.locator("summary");
    await summary.focus();
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(disclosure).toHaveAttribute("open", "");
  }
  const navigation = page.locator("header").getByRole("navigation", { name: "Main" });
  await expect(navigation.getByRole("link")).toHaveCount(7);
  await expect(navigation.getByRole("link", { name: "Gallery", exact: true })).toHaveAttribute(
    "href",
    "/gallery/",
  );
  const eventsLink = navigation.getByRole("link", { name: "Events" });
  await eventsLink.focus();
  await expect(eventsLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expectNavigation(page, problems, "/events/", "Events");
});

test("event links and browser history work on the strict static export", async ({ page }) => {
  const problems = observeRuntime(page);
  await page.goto("/", { waitUntil: "networkidle" });
  await (await primaryLink(page, "Events")).click();
  await expectNavigation(page, problems, "/events/", "Events");

  await page.getByRole("link", { name: /AWS Workshop/ }).click();
  await expectNavigation(page, problems, "/events/aws-workshop-2019/", "AWS Workshop");

  await page.goBack();
  await expectNavigation(page, problems, "/events/", "Events");
  await page.goForward();
  await expectNavigation(page, problems, "/events/aws-workshop-2019/", "AWS Workshop");
  await page.goBack();
  await expectNavigation(page, problems, "/events/", "Events");

  await page.getByRole("link", { name: "2019-2020", exact: true }).click();
  await expectNavigation(page, problems, "/events/year/2019-2020/", "Events in 2019-2020");
  await page.getByRole("link", { name: /AWS Workshop/ }).click();
  await expectNavigation(page, problems, "/events/aws-workshop-2019/", "AWS Workshop");
});

test("About, People and Contact load on navigation without speculative route fetches", async ({
  page,
}) => {
  const problems = observeRuntime(page);
  const speculative: string[] = [];
  page.on("request", (request) => {
    if (
      request.headers()["next-router-prefetch"] === "1" ||
      request.headers()["next-router-segment-prefetch"]
    ) {
      speculative.push(request.url());
    }
  });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(speculative).toEqual([]);
  const aboutLink = await primaryLink(page, "About");
  const requestedAbout = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname.startsWith("/about/") &&
      new URL(response.url()).pathname.endsWith(".txt"),
  );
  await aboutLink.click();
  const response = await requestedAbout;
  expect(response.status()).toBe(200);
  expect(await response.finished()).toBeNull();
  await expectNavigation(page, problems, "/about/", "About");

  await (await primaryLink(page, "People")).click();
  await expectNavigation(page, problems, "/people/", "People");
  await (await primaryLink(page, "Contact")).click();
  await expectNavigation(page, problems, "/contact/", "Contact");
  await (await primaryLink(page, "Events")).click();
  await expectNavigation(page, problems, "/events/", "Events");
  await (await primaryLink(page, "Chronicle")).click();
  await expectNavigation(page, problems, "/chronicle/", "Chronicle of Chapter Programmes");
  await (await primaryLink(page, "Gallery")).click();
  await expectNavigation(page, problems, "/gallery/", "Chapter in pictures");
  expect(speculative).toEqual([]);
});

test("strict server serves the emitted segment filename and rejects aliases", async ({
  request,
}) => {
  const exact = await request.get(`${ABOUT_SEGMENT}?_rsc=probe`);
  expect(exact.status()).toBe(200);
  expect(exact.headers()["content-type"]).toContain("text/plain");
  for (const alias of ["/about/__next.about/__PAGE__.txt", "/about/__next.about.__page__.txt"]) {
    const response = await request.get(alias);
    expect(response.status(), alias).toBe(404);
  }
});

test("reduced-motion preference suppresses transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(
    true,
  );

  const transitionDuration = await page
    .locator("article")
    .first()
    .evaluate((element) => {
      const durations = getComputedStyle(element).transitionDuration.split(",");
      return Math.max(
        ...durations.map((duration) =>
          duration.trim().endsWith("ms")
            ? Number.parseFloat(duration) / 1_000
            : Number.parseFloat(duration),
        ),
      );
    });
  expect(transitionDuration).toBeLessThanOrEqual(0.000_01);
});

function rawRequest(requestPath: string): Promise<{ body: string; status: number | undefined }> {
  return new Promise((resolve, reject) => {
    get({ hostname: "127.0.0.1", port: PORT, path: requestPath }, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => (body += chunk));
      response.on("end", () => resolve({ body, status: response.statusCode }));
    }).on("error", reject);
  });
}

test("static server rejects plain and encoded traversal", async () => {
  for (const requestPath of ["/../package.json", "/%2e%2e/package.json", "/..%2fpackage.json"]) {
    const response = await rawRequest(requestPath);
    expect(response.status, requestPath).toBe(404);
    expect(response.body, requestPath).toContain("Page not found");
    expect(response.body, requestPath).not.toContain('"name": "acm-cit-website"');
  }
});

test("favicon.ico resolves cleanly without 404 errors", async ({ request }) => {
  const response = await request.get("/favicon.ico");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/icon/i);
  expect((await response.body()).byteLength).toBeGreaterThan(0);
});

test("theme toggle defaults to light, persists dark mode across reload, and passes dark-theme accessibility", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const problems = observeRuntime(page);
  await page.goto("/", { waitUntil: "networkidle" });
  const toggle = page.getByRole("button", { name: "Dark theme" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await toggle.click();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Dark theme" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Verify persistence across full reload (theme-init.js applies before hydration).
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  for (const route of [
    "/",
    "/events/",
    "/chronicle/",
    "/gallery/",
    "/people/",
    "/about/",
    "/contact/",
  ]) {
    await page.goto(route, { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      accessibility.violations,
      `${route} (dark): ` +
        accessibility.violations
          .map(
            (violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} nodes)`,
          )
          .join("\n"),
    ).toEqual([]);
  }

  await page.getByRole("button", { name: "Dark theme" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  expectCleanRuntime(problems);
});

test("mobile navigation drawer renders an opaque surface over scrolled content", async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 768, "Mobile drawer exists below md breakpoint");
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, 180));
  const disclosure = page.locator("header details");
  await disclosure.locator("summary").click();
  await expect(disclosure).toHaveAttribute("open", "");

  const drawer = disclosure.locator(".hdr-drawer");
  await expect(drawer).toBeVisible();
  const audit = await drawer.evaluate((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    const rect = el.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return { bg, containsHit: el.contains(hit) };
  });
  expect(audit.bg).toMatch(/^rgb\(\d+,\s*\d+,\s*\d+\)$/);
  expect(audit.containsHit).toBe(true);
});

test("homepage integrates institutional narrative, campus arch photo, verified stats, and ACM membership", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const main = page.locator("main");
  await expect(main.getByRole("heading", { name: "About the chapter, CIT and ACM" })).toBeVisible();
  await expect(main.getByRole("heading", { name: "About CIT" })).toBeVisible();
  await expect(main.getByRole("heading", { name: "About ACM" })).toBeVisible();
  await expect(main.locator('img[src="/images/approved/campus-cit-gate.webp"]')).toBeVisible();
  await expect(main.getByText(/Group ID 65644/)).toBeVisible();
  const stats = main.getByLabel("Chapter facts from documented records");
  await expect(stats).toContainText("2008");
  await expect(stats).toContainText("25");
  await expect(stats).toContainText("7");
  await expect(stats).not.toContainText("65644");

  await expect(main.getByRole("link", { name: "Join ACM" })).toHaveAttribute("href", "#membership");
  const membership = main.locator("#membership");
  await expect(membership.getByRole("heading", { name: "ACM Student Membership" })).toBeVisible();
  await expect(membership.getByRole("link", { name: "Join via ACM India" })).toHaveAttribute(
    "href",
    "https://india.acm.org/membership",
  );
  await expect(membership.getByRole("link", { name: "Membership options" })).toHaveAttribute(
    "href",
    "https://www.acm.org/membership/membership-options",
  );
  await expect(membership.getByRole("link", { name: /Global join/ })).toHaveAttribute(
    "href",
    "https://www.acm.org/membership/join",
  );
  await expect(membership).toContainText("ACM India student: included; global: add-on");
  const guide = membership.locator("details.mem-guide");
  await guide.locator("summary").click();
  await expect(guide).toHaveAttribute("open", "");
  await expect(guide).toContainText("ACM India student application");
  await expect(guide).toContainText("includes Digital Library Premium");
  await expect(guide).toContainText("global add-on tiers");
  await expect(guide).toContainText("65644");
});
