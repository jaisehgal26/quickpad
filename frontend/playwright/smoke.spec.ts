import { test, expect } from "@playwright/test";

test("homepage loads and shows the pad", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /write it down/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /tear off this sheet/i })).toBeVisible();
});

test("create random note and navigate to editor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /tear off this sheet/i }).click();
  await page.waitForURL(/\/[^/]+$/);
  await expect(page.getByLabel("Note editor")).toBeVisible({ timeout: 15000 });
});

test("mobile layout shows editor", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /tear off this sheet/i }).click();
  await page.waitForURL(/\/[^/]+$/);
  await expect(page.getByLabel("Note editor")).toBeVisible({ timeout: 15000 });
});
