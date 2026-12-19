import { expect, test } from "@playwright/test";

test.describe("APEX INT — راهروی نور", () => {
  test("the walk: scrolling moves the camera and the rail follows", async ({ page }) => {
    await page.goto("/");
    await page.setViewportSize({ width: 1280, height: 800 });
    const track = page.locator(".nl-track");
    await expect(track).toBeVisible();
    await page.mouse.wheel(0, 1600);
    await page.waitForTimeout(600);
    await expect(page.locator("#nl-rail-readout")).toContainText(/m$/);
  });

  test("deep link lands on the NFC station", async ({ page }) => {
    await page.goto("/#nl-nfc");
    await page.waitForTimeout(900);
    const y = await page.evaluate(() => window.scrollY);
    const vh = await page.evaluate(() => window.innerHeight);
    expect(y).toBeGreaterThan(1.6 * 0.9 * vh);
  });

  test("tabbing into a room walks the camera to its station", async ({ page }) => {
    await page.goto("/");
    await page.locator('a[href="#nl-visit"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(900);
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBeGreaterThan(0);
  });

  test("the works gallery links to the live projects", async ({ page }) => {
    await page.goto("/#nl-works");
    await page.waitForTimeout(600);
    await expect(page.locator(".nl-workcard")).toHaveCount(3);
    await expect(page.locator('a[href*="brainwash1011"]')).toHaveCount(1);
    await expect(page.locator('a[href*="photo.sevin-shiraz"]')).toHaveCount(1);
    await expect(page.locator('a[href*="paris-clothing"]')).toHaveCount(1);
  });

  test("the quick order composes a WhatsApp message", async ({ page }) => {
    await page.goto("/#nl-visit");
    await page.waitForTimeout(600);
    await page.locator(".nl-quickorder input").first().fill("امیر");
    const href = await page.locator(".nl-quickorder .nl-btn").getAttribute("href");
    expect(href).toContain("wa.me/989363141024");
    expect(href).toContain(encodeURIComponent("امیر"));
    expect(href).toContain(encodeURIComponent("کارت ویزیت NFC"));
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
