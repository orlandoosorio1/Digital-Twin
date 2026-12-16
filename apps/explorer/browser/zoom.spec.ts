import { expect, test } from "@playwright/test";
import { observe, visit } from "./visit";

for (const [path, drawing, label] of [
  ["/", "globe", "Globe zoom"],
  ["/organization", "orbit", "Orbit zoom"],
] as const) {
  test(`${drawing} returns the wheel to the page at the whole view`, async ({ page }) => {
    const errors = await observe(page);
    await visit(page, path);
    const canvas = page.locator("main canvas");
    const out = page.getByRole("group", { name: label }).getByRole("button", { name: "Zoom out" });
    await canvas.scrollIntoViewIfNeeded();
    const wheel = (deltaY: number, deltaMode: number) => canvas.evaluate((node, delta) => {
      const box = node.getBoundingClientRect();
      const event = new WheelEvent("wheel", {
        ...delta, bubbles: true, cancelable: true,
        clientX: box.left + box.width / 2, clientY: box.top + box.height / 2,
      });
      node.dispatchEvent(event);
      return event.defaultPrevented;
    }, { deltaY, deltaMode });

    await expect(out).toBeDisabled();
    expect(await wheel(10, 0)).toBe(false);
    expect(await wheel(-10, 1)).toBe(true);
    await expect(out).toBeEnabled();
    expect(await wheel(1, 2)).toBe(true);
    await expect(out).toBeDisabled();
    expect(await wheel(10, 0)).toBe(false);
    expect(errors).toEqual([]);
  });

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
