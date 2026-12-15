import { expect, test } from "@playwright/test";

test("sign-in page is reachable", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.getByText(/sign in/i).first()).toBeVisible();
});
