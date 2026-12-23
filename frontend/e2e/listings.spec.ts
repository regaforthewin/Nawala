import { expect, test } from "@playwright/test";

test("filters stay in the URL through paging, reload, clear and back", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Backend Connected")).toBeVisible();
  await page.getByRole("link", { name: "Explore listings" }).click();
  await expect(page.getByText("31 results")).toBeVisible();

  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();

  await page.getByLabel("Province").selectOption("Bali");
  await page.getByLabel("Type").selectOption("food");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("2 results")).toBeVisible();
  expect(page.url()).not.toContain("page=");

  await page.reload();
  await expect(page.getByLabel("Province")).toHaveValue("Bali");
  await page.getByRole("link", { name: "Clear" }).click();
  await expect(page.getByText("31 results")).toBeVisible();
  await expect(page.getByLabel("Province")).toHaveValue("");
  await page.goBack();
  await expect(page.getByText("2 results")).toBeVisible();
  await expect(page.getByLabel("Type")).toHaveValue("food");
});

test("shows a listing, and a message for an unknown one", async ({ page }) => {
  await page.goto("/listings?q=tanah");
  await page.getByRole("link", { name: "Tanah Lot" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tanah Lot" })).toBeVisible();
  await expect(page).toHaveTitle(/Tanah Lot/);
  // Next.js keeps the previous page mounted but hidden, so look only at the visible one.
  await expect(page.getByRole("main").getByText("Est. Rp30.000–75.000 / person")).toBeVisible();

  await page.goto("/listings/does-not-exist");
  await expect(page.getByText("We could not find that listing")).toBeVisible();
});

test("invalid filters and empty results do not break the page", async ({ page }) => {
  await page.goto("/listings?type=bogus&page=-3");
  await expect(page.getByText("31 results")).toBeVisible();
  await page.goto("/listings?q=zzzz");
  await expect(page.getByText("No listings match your search")).toBeVisible();
  await page.goto("/listings?page=99");
  await expect(page.getByText("There is nothing on this page")).toBeVisible();
});
