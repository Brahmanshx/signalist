import { expect, test } from "@playwright/test";

test("public landing page exposes account entry points", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /track the market/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Create your account" }),
  ).toHaveAttribute("href", "/sign-up");
  await expect(
    page
      .getByRole("navigation", { name: "Account" })
      .getByRole("link", { name: "Sign in" }),
  ).toHaveAttribute("href", "/sign-in");
  await expect(
    page.getByRole("link", { name: "Create your account" }),
  ).toHaveClass(/bg-positive/);
  await expect(
    page.getByRole("heading", { name: "A clearer view of today’s market" }),
  ).toBeVisible();
  await expect(
    page.getByTitle("S&P 500 daily chart using SPY ETF proxy"),
  ).toBeVisible();
  await expect(
    page.getByTitle("Nasdaq 100 daily chart using QQQ ETF proxy"),
  ).toBeVisible();
  await expect(
    page.getByTitle("Dow Jones daily chart using DIA ETF proxy"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Trending market news" }),
  ).toBeVisible();
});
