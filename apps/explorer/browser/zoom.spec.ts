import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const [path, drawing, label] of [
  ["/", "globe", "Globe zoom"],
  ["/organization", "orbit", "Orbit zoom"],
] as const) {
  test(`${drawing} zoom buttons stay in the tab order at both limits`, async ({ page }) => {
    const errors = await observe(page);
    await visit(page, path);
    const buttons = page.getByRole("group", { name: label });
    const closer = buttons.getByRole("button", { name: "Zoom in" });
    const farther = buttons.getByRole("button", { name: "Zoom out" });
    const reset = buttons.getByRole("button", { name: "Show the whole " + drawing });
    await expect(farther).toBeDisabled();
    await expect(reset).toBeDisabled();
    await closer.focus();
    await page.keyboard.press("Tab");
    await expect(farther).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(reset).toBeFocused();
    await expect(reset).toBeDisabled();

    await closer.focus();
    for (let step = 1; step <= 4; step++) {
      await page.keyboard.press("Enter");
      // Reduced motion applies the step in the next drawing frame.
      await page.evaluate(() => new Promise<void>((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => done()));
      }));
      await expect(closer).toHaveAttribute("aria-disabled", String(step === 4));
    }
    await expect(closer).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(closer).toBeFocused();
    await expect(closer).toBeDisabled();
    await farther.click();
    await expect(closer).toBeEnabled();
    await reset.click();
    await expect(reset).toBeDisabled();
    await expect(farther).toBeDisabled();
    expect(errors).toEqual([]);
  });
}
