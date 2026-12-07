import { expect, test } from "@playwright/test";

test("capture repeatable phone landing timings and a desktop layout", async ({ browser, page, browserName }) => {
  const samples = [];
  for (let index = 0; index < 5; index++) {
    const context = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const phone = await context.newPage();
    await phone.goto("http://127.0.0.1:3067/");
    await expect(phone.getByRole("heading", { name: "Today" })).toBeVisible();
    await phone.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0);
    samples.push(await phone.evaluate(() => ({
      fcpMs: Math.round(performance.getEntriesByName("first-contentful-paint")[0].startTime),
      readyMs: Math.round(performance.now()),
    })));
    await context.close();
  }
  console.log(JSON.stringify({ browser: browserName, version: browser.version(), viewport: "393x851", samples }));
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();
  if (process.env.PLATEWISE_EVIDENCE) await page.screenshot({ path: ".local/evidence/today-desktop.png", fullPage: true, scale: "css" });
});
