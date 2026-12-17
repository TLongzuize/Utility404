import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

// Keep the default Playwright matrix. A partial local run must name its engines.
export function selectEngines(names) {
  const requested = new Set(names)
  const browsers = [chromium, firefox, webkit]
  if (!requested.size) return browsers
  const selected = browsers.filter((engine) => requested.has(engine.name()))
  assert.equal(selected.length, requested.size, 'Expected chromium, firefox or webkit')
  return selected
}

export function launchBrowser(engine) {
  const firefoxBin = engine === firefox && process.env.UTILITY404_FIREFOX_BIN
  if (firefoxBin) return engine.launch({ channel: 'moz-firefox', executablePath: firefoxBin })
  if (engine === chromium) return engine.launch({ executablePath: process.env.UTILITY404_CHROMIUM_BIN })
  return engine.launch()
}
