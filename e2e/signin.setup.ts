import { signedInStorage } from './app'
import { expect, test as setup } from './fixtures'
import { signIn } from './forms'

setup('Alex Rivera signs in through the form', async ({ page }) => {
  await page.goto('/')
  await signIn(page)
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10)
  await page.context().storageState({ path: signedInStorage })
})
