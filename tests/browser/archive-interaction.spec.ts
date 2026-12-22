import { expect, test } from "@playwright/test";

const years = [
  "2019-2020",
  "2020-2021",
  "2021-2022",
  "2022-2023",
  "2023-2024",
  "2024-2025",
  "2025-2026",
];

test("all Monument strata and Sanctum waypoints show their real event links", async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  for (const spec of [
    { route: "/", controls: "Academic year strata", panel: "data-monument-selection" },
    { route: "/chronicle/", controls: "Sanctum year waypoints", panel: "data-chronicle-selection" },
  ]) {
    await page.goto(spec.route);
    const buttons = page.getByRole("group", { name: spec.controls }).getByRole("button");
    await expect(buttons).toHaveCount(years.length);
    for (const [index, year] of years.entries()) {
      await buttons.nth(index).click();
      await expect(buttons.nth(index)).toHaveAttribute("aria-pressed", "true");
      const panel = page.locator("[" + spec.panel + '="' + year + '"]');
      await expect(panel.locator(".archive-selection li").first()).toBeVisible();
      await expect(panel.locator('a[href="/events/year/' + year + '/"]')).toBeVisible();
      const anchors = await panel
        .locator(".archive-selection a")
        .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).pathname));
      for (const href of anchors) expect((await request.get(href)).ok()).toBe(true);
    }
  }
  await page.getByRole("button", { name: "Previous exhibit" }).click();
  await expect(page.locator('[data-chronicle-selection="2024-2025"]')).toBeVisible();
  await page.getByRole("button", { name: "Next exhibit" }).click();
  await expect(page.locator('[data-chronicle-selection="2025-2026"]')).toBeVisible();
});

test("Chronicle first Next exhibit click from overview advances immediately to the second term", async ({
  page,
}) => {
  await page.goto("/chronicle/", { waitUntil: "networkidle" });
  const stageRoot = page.locator("[data-active-bay]");
  await expect(stageRoot).toHaveAttribute("data-active-bay", "overview");
  await expect(page.locator('[data-chronicle-selection="2019-2020"]')).toBeVisible();

  await page.getByRole("button", { name: "Next exhibit" }).click();
  await expect(stageRoot).toHaveAttribute("data-active-bay", "1");
  await expect(page.locator('[data-chronicle-selection="2020-2021"]')).toBeVisible();

  await page.getByRole("button", { name: "Previous exhibit" }).click();
  await expect(stageRoot).toHaveAttribute("data-active-bay", "0");
  await expect(page.locator('[data-chronicle-selection="2019-2020"]')).toBeVisible();
});

test("all Topology controls and event nodes share the authoritative event catalogue", async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  await page.goto("/events/");
  const controls = page
    .getByRole("group", { name: "Filter by activity format" })
    .getByRole("button");
  await expect(controls).toHaveCount(5);
  const seen = new Set<string>();
  for (let category = 1; category < 5; category++) {
    await controls.nth(category).click();
    await expect(controls.nth(category)).toHaveAttribute("aria-pressed", "true");
    const events = page
      .getByRole("list", { name: "Events in the selected programme" })
      .getByRole("button");
    await expect(events.first()).toBeVisible();
    const count = await events.count();
    expect(count).toBeGreaterThan(0);
    for (let n = 0; n < count; n++) {
      const event = events.nth(n);
      const title = (await event.innerText()).trim();
      const baseTitle = title.replace(/\s*\(\d{4}\)$/, "");
      await event.click();
      const selected = page.locator("[data-selected-event]").getByRole("link", { name: baseTitle });
      await expect(selected).toBeVisible();
      const href = await selected.getAttribute("href");
      expect(href).toMatch(/^\/events\/[a-z0-9-]+\/$/);
      const destination = href ?? "";
      expect(seen.has(destination)).toBe(false);
      seen.add(destination);
      expect((await request.get(destination)).ok()).toBe(true);
    }
  }
  expect(seen.size).toBe(25);
});

test("long event picker titles wrap without horizontal collision across programmes and breakpoints", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto("/events/", { waitUntil: "networkidle" });
  const trackGroup = page.getByRole("group", { name: "Filter by activity format" });
  const tracks = trackGroup.getByRole("button");

  for (let i = 1; i < 5; i += 1) {
    await tracks.nth(i).click();
    await expect(tracks.nth(i)).toHaveAttribute("aria-pressed", "true");
    const list = page.getByRole("list", { name: "Events in the selected programme" });
    await expect(list.getByRole("button").first()).toBeVisible();

    if (i === 2) {
      await expect(
        list.getByRole("button", { name: "Problem Solving on Real World Applications" }),
      ).toBeVisible();
      await expect(list.getByRole("button", { name: "Hour of Code Contest" })).toBeVisible();
    }

    const layoutAudit = await list.evaluate((ul) => {
      const containerRect = ul.getBoundingClientRect();
      const buttons = [...ul.querySelectorAll("button")].map((btn) => {
        const rect = btn.getBoundingClientRect();
        const style = getComputedStyle(btn);
        return {
          text: (btn.textContent ?? "").trim(),
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
          scrollWidth: btn.scrollWidth,
          clientWidth: btn.clientWidth,
          whiteSpace: style.whiteSpace,
        };
      });
      const overlaps: string[] = [];
      for (let aIdx = 0; aIdx < buttons.length; aIdx += 1) {
        const a = buttons[aIdx]!;
        if (a.left < containerRect.left - 2 || a.right > containerRect.right + 2) {
          overlaps.push(`out-of-bounds: ${a.text}`);
        }
        if (a.scrollWidth > a.clientWidth + 2) {
          overlaps.push(`scroll-overflow(${a.scrollWidth}>${a.clientWidth}): ${a.text}`);
        }
        if (a.whiteSpace === "nowrap") {
          overlaps.push(`nowrap-disallowed: ${a.text}`);
        }
        for (let bIdx = aIdx + 1; bIdx < buttons.length; bIdx += 1) {
          const b = buttons[bIdx]!;
          const separated =
            a.right <= b.left + 1 ||
            b.right <= a.left + 1 ||
            a.bottom <= b.top + 1 ||
            b.bottom <= a.top + 1;
          if (!separated) {
            overlaps.push(`overlap: "${a.text}" vs "${b.text}"`);
          }
        }
      }
      return { count: buttons.length, overlaps };
    });

    expect(layoutAudit.count).toBeGreaterThan(0);
    expect(layoutAudit.overlaps, `track index ${i}`).toEqual([]);
  }
});
