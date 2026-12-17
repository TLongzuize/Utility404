import { test, expect, type Locator } from '@playwright/test'

// Stock Firefox over BiDi can append to a numeric default, or set the DOM
// property without updating React. Use native keys only on that transport.
export async function fillField(field: Locator, value: string) {
  if (test.info().project.use.launchOptions?.channel !== 'moz-firefox') return field.fill(value)
  // Keep the selected range in the foreground when a second tab just opened.
  await field.page().bringToFront()
  await field.focus()
  await field.press('ControlOrMeta+a')
  if (!value) await field.press('Backspace')
  else {
    const lines = value.split('\n')
    for (const [index, line] of lines.entries()) {
      if (index) await field.press('Enter')
      if (line) await field.pressSequentially(line)
    }
    // Non-keyboard glyphs are inserted by BiDi. A native edit at the end
    // commits the composed string to controlled inputs (including emoji).
    if (value.charCodeAt(value.length - 1) > 127) {
      await field.press('x')
      await field.press('Backspace')
    }
  }
  await expect(field).toHaveValue(value)
}
