import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";

const nav = (page: Page, name: string) => page.getByRole("navigation").getByRole("button", { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const alert = (page: Page) => page.getByRole("main").getByRole("alert");
const photo = "public/meal-photo.webp";

async function takeEvidence(page: Page, name: string) {
  if (process.env.PLATEWISE_EVIDENCE) await page.screenshot({ path: ".local/evidence/" + name + ".png", fullPage: true, scale: "css" });
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((entry) => ({ id: entry.id, nodes: entry.nodes.map((node) => node.target) }))).toEqual([]);
}

test("manual search, correction, undo, persistence, history, goals and delete data in phone Chrome", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(heading(page, "Today")).toBeVisible();
  await takeEvidence(page, "today-phone");
  const hitTargets = await page.getByRole("button").evaluateAll((nodes) =>
    nodes.filter((node) => node.getBoundingClientRect().width > 0).map((node) => {
      const { width, height } = node.getBoundingClientRect();
      return { name: node.textContent, width, height };
    }));
  expect(hitTargets.every(({ width, height }) => width >= 44 && height >= 44)).toBe(true);
  expect(await page.getByRole("navigation").evaluate((node) => node.getBoundingClientRect().width)).toBe(await page.evaluate(() => innerWidth));
  await axe(page);
  await page.getByRole("button", { name: "Search food", exact: true }).click();
  await page.getByRole("button", { name: "Back to meal" }).click();
  await expect(heading(page, "Scan a meal")).toBeVisible();
  await page.getByRole("button", { name: "Search food instead" }).click();
  await page.getByRole("searchbox", { name: "Food name" }).fill("banana");
  await expect(page.getByRole("status").filter({ hasText: "Top matches" })).toBeVisible();
  await takeEvidence(page, "search-phone");
  await page.getByRole("button", { name: /bananas?, raw/i }).first().click();
  await page.getByRole("button", { name: /Medium · 150 g/ }).click();
  await expect(page.getByLabel("Portion (g)")).toHaveValue("150");
  await page.getByRole("button", { name: "2×" }).click();
  await expect(page.getByLabel("Portion (g)")).toHaveValue("300");
  await page.getByLabel("Portion (g)").fill("125");
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(heading(page, "Add a meal")).toBeVisible();
  await page.reload();
  await nav(page, "Scan").click();
  await expect(page.getByText(/125 g ·/)).toBeVisible();
  await page.getByRole("button", { name: /^Remove / }).click();
  await expect(page.getByRole("button", { name: "Save to log" })).toBeDisabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText(/125 g ·/)).toBeVisible();
  await page.getByRole("button", { name: "Save to log" }).click({ clickCount: 2 });
  await expect(heading(page, "Today")).toBeVisible();
  await expect(page.locator(".meal-row")).toHaveCount(1);
  await takeEvidence(page, "logged-phone");
  await page.getByRole("button", { name: "Search food", exact: true }).click();
  await expect(page.getByText("Recent foods")).toBeVisible();
  await page.getByRole("button", { name: /125 g ·/ }).first().click();
  await page.getByRole("button", { name: "Save food" }).click();
  await page.getByRole("button", { name: "Discard draft" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Discard draft" }).click();
  await nav(page, "Today").click();
  await page.locator(".meal-row").first().click();
  await page.getByRole("button", { name: "Log again today" }).click();
  await expect(heading(page, "Add a meal")).toBeVisible();
  await page.getByRole("button", { name: "Save to log" }).click();
  await expect(page.locator(".meal-row")).toHaveCount(2);
  await nav(page, "History").click();
  await expect(heading(page, "Last 7 days")).toBeVisible();
  await expect(page.getByText(/Avg .* kcal\/day/)).toBeVisible();
  await expect(page.locator(".meal-row")).toHaveCount(1);
  await takeEvidence(page, "history-phone");
  await axe(page);
  await nav(page, "Goals").click();
  await page.getByLabel("Calories (kcal)").fill("1800");
  await page.getByLabel("Protein (g)").fill("80");
  await page.getByRole("button", { name: "Save goals" }).click();
  await expect(page.getByText("Goals saved", { exact: true })).toBeVisible();
  await takeEvidence(page, "goals-phone");
  await axe(page);
  await nav(page, "Today").click();
  await expect(page.getByRole("progressbar", { name: "Calorie goal" })).toHaveAttribute("max", "1800");
  await expect(page.getByText(/left of 1,800 goal/)).toBeVisible();
  await nav(page, "Goals").click();
  await page.getByRole("button", { name: "Delete my data" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Delete my data" })).toBeFocused();
  await page.getByRole("button", { name: "Delete my data" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete my data" }).click();
  await page.reload();
  await expect(heading(page, "No meals logged")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("browser handles camera unavailable, a blurry photo, API failure and real offline recovery", async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { value: async () => { throw new DOMException("No device", "NotFoundError"); } });
  });
  await page.goto("/");
  await nav(page, "Scan").click();
  const phone = page.viewportSize()!;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(phone.width);
  await page.setViewportSize({ width: 320, height: phone.height });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize(phone);
  await takeEvidence(page, "scan-phone");
  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(alert(page)).toContainText("The camera couldn’t open");
  const blurry = await sharp({ create: { width: 260, height: 260, channels: 3, background: "#aaa" } }).png().toBuffer();
  const chooser = page.locator("input[type=file]");
  await chooser.setInputFiles({ name: "blur.png", mimeType: "image/png", buffer: blurry });
  await page.getByRole("button", { name: "Scan photo" }).click();
  await expect(alert(page)).toContainText("The meal is hard to see");
  await chooser.setInputFiles(photo);
  await page.route("**/api/scan", (route) => route.fulfill({ status: 503, json: { code: "unavailable" } }));
  await page.getByRole("button", { name: "Scan photo" }).click();
  await expect(alert(page)).toContainText("The meal scanner is unavailable");
  await page.unroute("**/api/scan");
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.waitForFunction(async () => (await caches.match("/foods.json")) !== undefined);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Scan photo" }).click();
  await expect(alert(page)).toContainText("The scanner can’t be reached");
  await page.reload();
  await expect(heading(page, "Today")).toBeVisible();
  await page.getByRole("button", { name: "Search food", exact: true }).click();
  await page.getByRole("searchbox", { name: "Food name" }).fill("banana");
  await expect(page.getByRole("status").filter({ hasText: "Top matches" })).toBeVisible();
});

test("finish a manual entry from the keyboard and check 320 px and doubled text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await expect(heading(page, "Today")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const start = page.getByRole("button", { name: "Search food", exact: true });
  for (let step = 0; step < 10 && !await start.evaluate((node) => node === document.activeElement); step++) await page.keyboard.press("Tab");
  await expect(start).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("searchbox", { name: "Food name" })).toBeFocused();
  await page.keyboard.type("banana");
  await expect(page.getByRole("status").filter({ hasText: "Top matches" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".search-result").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Food name")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.type("100");
  await expect(page.getByLabel("Portion (g)")).toHaveValue("100");
  await page.keyboard.press("Enter");
  await expect(heading(page, "Add a meal")).toBeVisible();
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  for (const tab of ["Scan", "Today", "History", "Goals"]) {
    await nav(page, tab).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("camera capture produces a photo preview and closes the camera", async ({ page }) => {
  await page.goto("/");
  await nav(page, "Scan").click();
  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(page.locator("video")).toBeVisible();
  await page.waitForFunction(() => Boolean(document.querySelector("video")?.videoWidth));
  await page.getByRole("button", { name: "Capture photo" }).click();
  await expect(page.getByRole("img", { name: "Your selected meal photo" })).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
});

test("cancel a pending scan and keep the selected photo", async ({ page }) => {
  await page.goto("/");
  await nav(page, "Scan").click();
  await page.locator("input[type=file]").setInputFiles(photo);
  let finishRequest: () => void = () => {};
  const blocked = new Promise<void>((resolve) => { finishRequest = resolve; });
  await page.route("**/api/scan", async (route) => {
    await blocked;
    await route.abort().catch(() => {});
  });
  try {
    await page.getByRole("button", { name: "Scan photo" }).click();
    await expect(page.getByText("Reading your photo…")).toBeVisible();
    await page.getByRole("button", { name: "Cancel scan" }).click();
  } finally {
    finishRequest();
  }
  await expect(page.getByRole("img", { name: "Your selected meal photo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Scan photo" })).toBeEnabled();
  await expect(page.getByRole("status").filter({ hasText: "Scan canceled" })).toBeVisible();
});

test("privacy policy route is linked from Goals and passes accessibility", async ({ page }) => {
  await page.goto("/");
  await nav(page, "Goals").click();
  await page.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(heading(page, "Privacy Policy")).toBeVisible();
  await axe(page);
  await page.getByRole("link", { name: "Back to Platewise" }).click();
  await expect(heading(page, "Today")).toBeVisible();
});

test("real photo to corrected meal, with actual AI response and USDA source", async ({ page }) => {
  test.skip(!process.env.PLATEWISE_LIVE, "Run explicitly with the local vision model available.");
  test.setTimeout(145_000);
  await page.goto("/");
  await nav(page, "Scan").click();
  await page.locator("input[type=file]").setInputFiles(process.env.PLATEWISE_LIVE_PHOTO || photo);
  await page.getByRole("button", { name: "Scan photo" }).click();
  await expect(page.getByText("Reading your photo…")).toBeVisible();
  await expect(heading(page, "Review your meal")).toBeVisible({ timeout: 118_000 });
  await takeEvidence(page, "scan-review-phone");
  await axe(page);
  const items = page.locator(".food-row");
  expect(await items.count()).toBeGreaterThan(0);
  for (let i = await items.count() - 1; i > 0; i--) await items.nth(i).getByRole("button", { name: /^Remove / }).click();
  await items.first().getByRole("button", { name: /^Edit / }).click();
  if (await page.getByRole("button", { name: "Find USDA match" }).isVisible()) {
    await page.getByRole("button", { name: "Find USDA match" }).click();
    await page.getByRole("searchbox", { name: "Food name" }).fill("salmon");
    await page.locator(".search-result").first().click();
  }
  await page.getByLabel("Food name").fill("Checked food");
  await page.getByLabel("Portion (g)").fill("120");
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(items.first()).toContainText("120 g");
  await expect(items.first().getByRole("link", { name: /USDA/ })).toHaveAttribute("href", /fdc.nal.usda.gov\/food-details/);
  await items.first().getByRole("button", { name: /^Edit / }).click();
  await page.getByLabel("Enter nutrition for this portion").check();
  await page.getByLabel("Calories (kcal)").fill("190");
  await page.getByLabel("Protein (g)").fill("18");
  await page.getByLabel("Carbs (g)").fill("10");
  await page.getByLabel("Fat (g)").fill("8");
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(items.first()).toContainText("190 kcal");
  await expect(items.first()).toContainText("18 g protein · 10 g carbs · 8 g fat");
  await page.getByRole("button", { name: "Save to log" }).click();
  await expect(page.locator(".meal-row")).toContainText("Checked food");
  await expect(page.locator(".meal-row")).toContainText("190 kcal");
});

test("real non-food image returns recovery without a meal total", async ({ page }) => {
  test.skip(!process.env.PLATEWISE_LIVE, "Run explicitly with the local vision model available.");
  test.setTimeout(135_000);
  await page.goto("/");
  await nav(page, "Scan").click();
  await page.locator("input[type=file]").setInputFiles("public/platewise-512.png");
  await page.getByRole("button", { name: "Scan photo" }).click();
  await expect(alert(page)).toContainText("No food was found", { timeout: 118_000 });
  await expect(page.getByRole("button", { name: "Search food instead" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save to log" })).toHaveCount(0);
});
