import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const width of [1440, 390]) {
  test(`the orbit picker traces, clears and opens a person at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: width === 390 ? "reduce" : "no-preference" });
    const errors = await observe(page);
    await visit(page, "/organization");

    const panel = page.getByRole("complementary", { name: "Person in the orbit" });
    const picker = panel.getByRole("combobox", { name: "Find a person" });
    const options = panel.getByRole("option");
    const person = panel.locator("h2 a");
    const head = await person.getAttribute("href");
    const reset = page.getByRole("button", { name: "Show the whole orbit" });
    await expect(reset).toBeDisabled();

    await picker.fill("zzqx");
    await expect(panel.getByText("No one matches that.")).toBeVisible();
    await picker.press("Escape");
    await expect(picker).toHaveValue("");
    await picker.fill("manager");
    await expect(options).toHaveCount(8);
    await picker.press("ArrowUp");
    await expect(options.last()).toHaveAttribute("aria-selected", "true");
    await picker.press("ArrowDown");
    await expect(picker).toHaveAttribute("aria-activedescendant", (await options.first().getAttribute("id"))!);
    await picker.press("Escape");
    await expect(picker).toHaveValue("manager");
    await expect(picker).toHaveAttribute("aria-expanded", "false");

    await picker.fill("maria elena garcia");
    await expect(options.first()).toContainText("María Elena García");
    await picker.press("Enter");
    await expect(picker).toBeFocused();
    await expect(picker).toHaveValue("");
    await expect(person).toHaveAttribute("href", "/people/EMP-000006");
    await expect(panel.locator(".orbit-chain a").last()).toHaveAttribute("href", head!);
    await expect(panel.locator("[aria-live]")).toContainText("María Elena García");
    await reset.scrollIntoViewIfNeeded();
    await expect(reset).toBeEnabled();
    await reset.click();
    await expect(reset).toBeDisabled();
    await expect(person).toHaveAttribute("href", "/people/EMP-000006");
    await panel.getByRole("button", { name: "Clear choice" }).click();
    await expect(person).toHaveAttribute("href", head!);
    await expect(panel.locator("[aria-live]")).toBeEmpty();
    await expect(page).toHaveURL("/organization");

    await picker.fill("maría elena");
    await options.filter({ hasText: "María Elena García" }).click();
    await expect(person).toHaveAttribute("href", "/people/EMP-000006");
    await person.focus();
    await person.press("Enter");
    await expect(page.locator("main h1")).toHaveText("María Elena García");
    await expect(page.locator("main")).toBeFocused();
    expect(errors).toEqual([]);
  });
}
