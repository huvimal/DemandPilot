import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4323', launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {} },
  webServer: { command: 'npx vite preview --port 4323 --strictPort', url: 'http://localhost:4323', reuseExistingServer: !process.env.CI },
})
