import { test, expect } from "@playwright/test";

test("homepage loads and shows create button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /write together/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /create a note/i })).toBeVisible();
});

test("create random note and navigate to editor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /create a note/i }).click();
  await page.waitForURL(/\/[^/]+$/);
  await expect(page.getByLabel("Note editor")).toBeVisible({ timeout: 15000 });
});

test("mobile layout shows editor", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /create a note/i }).click();
  await page.waitForURL(/\/[^/]+$/);
  await expect(page.getByLabel("Note editor")).toBeVisible({ timeout: 15000 });
});
