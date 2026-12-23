import { expect, test, type Page } from "@playwright/test";

const MANUAL = "Start with an empty trip";
const AI = "Start with an AI plan";

async function createTrip(page: Page, name: string) {
  await page.goto("/trips/new");
  const form = page.getByRole("region", { name: MANUAL });
  await form.getByLabel("Trip name").fill(name);
  await form.getByLabel("Days").fill("2");
  await form.getByLabel("Start date").fill("2027-01-31");
  await form.getByLabel("Total budget").fill("200000");
  await form.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

const day = (page: Page, label: string) => page.getByRole("region", { name: label });

async function addPlace(page: Page, dayLabel: string, name: string) {
  const section = day(page, dayLabel);
  await section.getByRole("button", { name: "Add a place" }).click();
  await section.getByLabel("Find a place").fill(name);
  await section.getByRole("button", { name: "Find" }).click();
  await section.getByRole("button", { name: `Add ${name}` }).click();
  await expect(section.getByRole("link", { name })).toBeVisible();
}

test("plans a trip by hand", async ({ page }) => {
  await createTrip(page, "Bali weekend");
  const first = day(page, "Day 1 · Sun, 31 Jan");
  const second = day(page, "Day 2 · Mon, 1 Feb");

  await addPlace(page, "Day 1 · Sun, 31 Jan", "Tanah Lot");
  await expect(first.getByText("2 hr · Est. Rp105.000")).toBeVisible();

  await first.getByRole("button", { name: "Add a custom stop" }).click();
  await first.getByLabel("Stop name").fill("Lunch");
  await first.getByLabel("Start time").fill("12:30");
  await first.getByLabel("Estimated cost").fill("150000");
  await first.getByRole("button", { name: "Save stop" }).click();
  await expect(page.getByText("Over budget by Rp55.000")).toBeVisible();

  await page.getByRole("button", { name: "Move Lunch up" }).click();
  await expect(first.getByRole("listitem").first()).toContainText("Lunch");

  await page.getByRole("button", { name: "Edit Lunch" }).click();
  await first.getByLabel("Day").selectOption("2");
  await first.getByRole("button", { name: "Save stop" }).click();
  await expect(second.getByText("12:30 · Est. Rp150.000")).toBeVisible();

  await page.getByRole("button", { name: "Trip settings" }).click();
  const settings = page.getByRole("region", { name: "Trip settings" });
  await settings.getByLabel("Days").fill("1");
  await settings.getByRole("button", { name: "Save settings" }).click();
  await expect(settings.getByRole("alert")).toContainText("Move or remove the stops");

  await page.reload();
  await expect(second.getByText("Lunch")).toBeVisible();
  await page.getByRole("button", { name: "Remove Lunch" }).click();
  await expect(second.getByText("Nothing planned yet.")).toBeVisible();
});

test("the view link is read-only, and deleting the trip ends it", async ({ page, context }) => {
  await createTrip(page, "Shared trip");
  await addPlace(page, "Day 1 · Sun, 31 Jan", "Tanah Lot");
  const editUrl = page.url();
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByLabel("Edit link", { exact: true })).toHaveValue(editUrl);
  const viewUrl = await page.getByLabel("View link", { exact: true }).inputValue();

  const viewer = await context.newPage();
  await viewer.goto(viewUrl);
  await expect(viewer.getByText("View only")).toBeVisible();
  await expect(viewer.getByRole("link", { name: "Tanah Lot" })).toBeVisible();
  await expect(viewer.getByRole("main").getByRole("button")).toHaveCount(0);
  expect(await viewer.content()).not.toContain(editUrl.split("/").pop());
  await expect(viewer.locator("meta[name=referrer]")).toHaveAttribute("content", "no-referrer");

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Trip settings" }).click();
  await page.getByRole("button", { name: "Delete trip" }).click();
  await expect(page).toHaveURL("/");
  await viewer.reload();
  await expect(viewer.getByText("We could not find that trip")).toBeVisible();
});

test("keeps the form when the server cannot be reached", async ({ page }) => {
  await page.goto("/trips/new");
  await page.route("**/api/itineraries", (route) => route.abort());
  const form = page.getByRole("region", { name: MANUAL });
  await form.getByLabel("Trip name").fill("Offline");
  await form.getByRole("button", { name: "Create trip" }).click();
  await expect(form.getByRole("alert")).toContainText("could not reach the server");
  await expect(form.getByLabel("Trip name")).toHaveValue("Offline");
});

test("plans a trip with AI, after a failed attempt", async ({ page }) => {
  await page.goto("/trips/new");
  const form = page.getByRole("region", { name: AI });
  await form.getByLabel("Province").selectOption("DI Yogyakarta");
  await form.getByLabel("Days").fill("2");
  await form.getByLabel("Language").selectOption("id");
  await form.getByText("culture", { exact: true }).click();
  await form.getByLabel("Anything else").fill("FAIL");
  await form.getByRole("button", { name: "Plan it for me" }).click();
  await expect(form.getByRole("alert")).toContainText("could not make a plan");

  await form.getByLabel("Anything else").fill("Slow mornings");
  await form.getByRole("button", { name: "Plan it for me" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Plan for DI Yogyakarta in Indonesian" }),
  ).toBeVisible();
  await expect(page.getByText("started as an AI suggestion")).toBeVisible();
  // Model text must be shown as text, never as HTML.
  await expect(page.getByText("<b>Go</b> early.").first()).toBeVisible();
});

test("pages fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await createTrip(page, "Phone trip");
  await addPlace(page, "Day 1 · Sun, 31 Jan", "Tanah Lot");
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await fits()).toBe(true);
  for (const [path, text] of [["/listings", "31 results"], ["/trips/new", "Plan it for me"]]) {
    await page.goto(path);
    await expect(page.getByText(text)).toBeVisible();
    expect(await fits(), path).toBe(true);
  }
});
