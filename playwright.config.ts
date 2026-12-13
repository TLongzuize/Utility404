import { defineConfig, devices } from '@playwright/test'

import {port} from './tests/e2e/origin'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 35_000,
  workers: 2,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: { command: `node node_modules/vite/bin/vite.js preview --bypass-lock --host 127.0.0.1 --port ${port} --strictPort`, port, reuseExistingServer: !process.env.CI },
})
