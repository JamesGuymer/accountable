import { test as base, expect } from '@playwright/test'
import { resetData } from './app'

type Fixtures = { failsOnPurpose: boolean; freshData: void }

/** Every test starts from the sample data, and fails if the browser logs an error it didn't cause on purpose. */
export const test = base.extend<Fixtures>({
  failsOnPurpose: [false, { option: true }],
  freshData: [
    async ({ page, failsOnPurpose }, use) => {
      resetData()
      const errors: string[] = []
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      page.on('pageerror', (error) => errors.push(error.message))
      await use()
      if (!failsOnPurpose) expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
