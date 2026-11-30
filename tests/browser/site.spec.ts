import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { get } from "node:http";

const BASE_URL = "http://127.0.0.1:4173";

const ROUTES = [
  { name: "home", path: "/", heading: "ACM Student Chapter, Coimbatore Institute of Technology" },
  { name: "event listing", path: "/events/", heading: "Events" },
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
}

function observeRuntime(page: Page, allowedResponseUrl?: string): RuntimeProblems {
  const problems: RuntimeProblems = {
    consoleErrors: [],
    pageErrors: [],
    requestErrors: [],
    responseErrors: [],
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
  page.on("requestfailed", (request) => {
    problems.requestErrors.push(
      `${request.url()}: ${request.failure()?.errorText ?? "unknown error"}`,
    );
  });
  page.on("response", (response) => {
    if (
      response.url().startsWith(BASE_URL) &&
      response.status() >= 400 &&
      response.url() !== allowedResponseUrl
    ) {
      problems.responseErrors.push(`${response.status()} ${response.url()}`);
    }
  });
  return problems;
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
  await page.goto("/");
  const isMobile = (page.viewportSize()?.width ?? 0) < 768;

  if (isMobile) {
    const disclosure = page.locator("header details");
    const summary = disclosure.locator("summary");
    await summary.focus();
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(disclosure).toHaveAttribute("open", "");
    const mobileNavigation = disclosure.getByRole("navigation", { name: "Main" });
    await expect(mobileNavigation.getByRole("link", { name: "Events" })).toBeVisible();
  } else {
    const navigation = page.locator("header").getByRole("navigation", { name: "Main" });
    await expect(navigation.getByRole("link")).toHaveCount(5);
    const eventsLink = navigation.getByRole("link", { name: "Events" });
    await eventsLink.focus();
    await expect(eventsLink).toBeFocused();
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
    get({ hostname: "127.0.0.1", port: 4173, path: requestPath }, (response) => {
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
