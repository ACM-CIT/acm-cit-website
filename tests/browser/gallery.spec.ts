import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("Gallery provides filter routes, segmented albums and a keyboard-operable photo viewer", async ({
  page,
  request,
}) => {
  const motionRequests: string[] = [];
  page.on("request", (entry) => {
    if (entry.url().includes(".js")) motionRequests.push(entry.url());
  });
  await page.goto("/gallery/");
  await expect(page.getByRole("heading", { name: "Chapter in pictures" })).toBeVisible();
  await expect(page.locator(".gallery-covers li")).toHaveCount(6);
  await page.getByRole("link", { name: "Page 2" }).click();
  await expect(page).toHaveURL(/gallery\/page\/2\/$/);
  await page.getByRole("link", { name: "2024-2025", exact: true }).click();
  await expect(page).toHaveURL(/gallery\/year\/2024-2025\/$/);
  await page.getByRole("link", { name: "Hackathons", exact: true }).click();
  await expect(page).toHaveURL(/gallery\/programme\/hackathons\/$/);
  await page.getByRole("link", { name: /Prayatna 2.0 National Hackathon/ }).click();
  await expect(page.getByRole("link", { name: "Read the event record" })).toHaveAttribute(
    "href",
    "/events/prayatna-2025/",
  );
  expect((await request.get("/events/prayatna-2025/")).ok()).toBe(true);
  const trigger = page.locator("a[data-gallery-image]").first();
  await trigger.focus();
  const beforeOpen = new Set(motionRequests);
  await trigger.press("Enter");
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole("button", { name: "Close" })).toBeFocused();
  await expect(viewer.getByText("1 of 3")).toBeVisible();
  await expect.poll(() => motionRequests.some((url) => !beforeOpen.has(url))).toBe(true);
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByText("2 of 3")).toBeVisible();
  await viewer.getByRole("button", { name: "Previous image" }).click();
  await expect(viewer.getByText("1 of 3")).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .include("dialog")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("gallery preserves native image links with JavaScript unavailable", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/gallery/album/prayatna-2025/");
    const link = page.locator("a[data-gallery-image]").first();
    await expect(link).toHaveAttribute("href", /\/images\/approved\/[^/]+\.webp$/);
    const response = await link.click().then(() => page.request.get(page.url()));
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toBe("image/webp");
  } finally {
    await context.close();
  }
});

test("gallery album metadata and titles stay normalized across editorial spans", async ({
  page,
}) => {
  await page.goto("/gallery/", { waitUntil: "networkidle" });
  const audit = await page.locator(".gallery-covers").evaluate((list) => {
    const cards = [...list.querySelectorAll("li")].map((li) => {
      const card = li.getBoundingClientRect();
      const label = li.querySelector(".gallery-cover-label")!;
      const meta = label.querySelector(":scope > span")!.getBoundingClientRect();
      const titleEl = label.querySelector("h2")!;
      const title = titleEl.getBoundingClientRect();
      return {
        text: (titleEl.textContent ?? "").trim(),
        cardLeft: card.left,
        cardRight: card.right,
        cardTop: card.top,
        cardBottom: card.bottom,
        cardWidth: card.width,
        metaTop: meta.top,
        metaBottom: meta.bottom,
        metaLeft: meta.left,
        titleTop: title.top,
        titleLeft: title.left,
      };
    });
    const issues: string[] = [];
    for (const c of cards) {
      if (c.metaBottom > c.titleTop + 2) {
        issues.push(`meta-below-title: ${c.text}`);
      }
      if (Math.abs(c.metaLeft - c.titleLeft) > 2) {
        issues.push(`left-misalignment: ${c.text}`);
      }
    }
    for (let i = 0; i < cards.length; i += 1) {
      for (let j = i + 1; j < cards.length; j += 1) {
        const a = cards[i]!;
        const b = cards[j]!;
        const overlap = !(
          a.cardRight <= b.cardLeft + 1 ||
          b.cardRight <= a.cardLeft + 1 ||
          a.cardBottom <= b.cardTop + 1 ||
          b.cardBottom <= a.cardTop + 1
        );
        if (overlap) issues.push(`card-overlap: ${a.text} vs ${b.text}`);
        if (Math.abs(a.cardTop - b.cardTop) <= 2 && Math.abs(a.metaTop - b.metaTop) > 2) {
          issues.push(`row-meta-misalignment: ${a.text} vs ${b.text}`);
        }
      }
    }
    return {
      count: cards.length,
      widths: cards.map((c) => Math.round(c.cardWidth)),
      issues,
    };
  });

  expect(audit.count).toBe(6);
  expect(audit.issues).toEqual([]);
  if ((page.viewportSize()?.width ?? 0) >= 1050) {
    // Preserve asymmetric 12-column editorial mosaic (7/5 then 5/7)
    expect(audit.widths[0]!).toBeGreaterThan(audit.widths[1]!);
    expect(audit.widths[3]!).toBeGreaterThan(audit.widths[2]!);
  }
});
