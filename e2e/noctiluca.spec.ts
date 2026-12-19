import { expect, test } from "@playwright/test";

test.describe("Noctiluca", () => {
  test("the walk: scrolling moves the camera and the rail follows", async ({ page }) => {
    await page.goto("/");
    await page.setViewportSize({ width: 1280, height: 800 });
    const track = page.locator(".nl-track");
    await expect(track).toBeVisible();
    await page.mouse.wheel(0, 1600);
    await page.waitForTimeout(600);
    await expect(page.locator("#nl-rail-readout")).toContainText(/m$/);
  });

  test("deep link lands on the Aurora station", async ({ page }) => {
    await page.goto("/#nl-aurora");
    await page.waitForTimeout(900);
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBeGreaterThan((1.6 * 0.9 * await page.evaluate(() => window.innerHeight)));
  });

  test("tabbing into a room walks the camera to its station", async ({ page }) => {
    await page.goto("/");
    await page.locator('a[href="#nl-visit"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(900);
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBeGreaterThan(0);
  });

  test("the mixer updates the readout", async ({ page }) => {
    await page.goto("/#nl-score");
    await page.waitForTimeout(600);
    const dial = page.locator('.nl-dial input[type="range"]').first();
    await dial.fill("200");
    await expect(page.locator(".nl-readout")).toContainText("490 nm");
    await expect(page.locator(".nl-readout")).toContainText("drift 0.30");
  });

  test("the booking form validates and holds", async ({ page }) => {
    await page.goto("/#nl-visit");
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: "Hold this entry" }).click();
    await expect(page.locator(".nl-error").first()).toContainText("Pick a day to visit.");

    const day = new Date();
    day.setDate(day.getDate() + 3);
    while (day.getDay() === 1) day.setDate(day.getDate() + 1);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    await page.locator('input[type="date"]').fill(iso);
    await page.locator(".nl-slot input").first().check();
    await page.locator('input[type="email"]').fill("you@house.pt");
    await page.getByRole("button", { name: "Hold this entry" }).click();
    await expect(page.locator(".nl-held")).toContainText("Held:");
    await expect(page.locator(".nl-held")).toContainText("€54 at the door");
  });

  test("reduced motion: no canvas, no corridor", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.locator(".nl-track")).toHaveCSS("height", /auto|0px/);
    await expect(page.locator(".nl-gl")).toHaveCSS("opacity", "0");
    await ctx.close();
  });
});
