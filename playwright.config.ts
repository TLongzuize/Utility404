import { defineConfig, devices } from '@playwright/test'

import { port } from './tests/e2e/origin'
const chromeBin = process.env.UTILITY404_CHROMIUM_BIN
const launchChrome = chromeBin ? { launchOptions: { executablePath: chromeBin } } : {}
const firefoxBin = process.env.UTILITY404_FIREFOX_BIN
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 35_000,
  workers: 2,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...launchChrome } },
    { name: 'mobile', use: { ...devices['Pixel 7'], ...launchChrome } },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        ...(firefoxBin && { launchOptions: { channel: 'moz-firefox', executablePath: firefoxBin } }),
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `node node_modules/vite/bin/vite.js preview --bypass-lock --host 127.0.0.1 --port ${port} --strictPort`,
    port,
    reuseExistingServer: !process.env.CI,
  },
})
