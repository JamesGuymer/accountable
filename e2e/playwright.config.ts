import { defineConfig } from '@playwright/test'
import { copy, root, signedInStorage, testEnv } from './app'

const url = `http://localhost:${testEnv.ACCOUNTABLE_WEB_PORT}`

export default defineConfig({
  testDir: '.',
  outputDir: `../test-results/${copy}`,
  // The tests share one database, so they take turns. A run can still be split with --shard and E2E_COPY.
  workers: 1,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: url,
    actionTimeout: 5_000,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  // Alex Rivera signs in once, through the form, and every other test starts from the storage that leaves.
  projects: [
    { name: 'sign in', testMatch: 'signin.setup.ts' },
    { name: 'signed in', dependencies: ['sign in'], use: { storageState: signedInStorage } },
  ],
  webServer: {
    command: 'npm run dev',
    cwd: root,
    env: testEnv,
    url: `${url}/api/dashboard`,
    timeout: 20_000,
  },
})
