import type { Page } from '@playwright/test'
import type { ContactRow, DealRow } from '../frontend/src/api/types'
import { expect, test } from './fixtures'
import { choose, confirmDelete, dayFromNow, load, submit } from './forms'

const entry = (page: Page, text: string) => page.getByRole('listitem').filter({ hasText: text })

async function openRecord(page: Page, kind: string, name: string) {
  await page.goto(`/${kind}`)
  await page.getByRole('link', { name, exact: true }).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
}

async function log(page: Page, type: string, description: string, followUp?: string) {
  await page.getByRole('button', { name: 'Log activity' }).click()
  await choose(page, 'Type', type)
  await page.getByLabel('Description').fill(description)
  if (followUp) await page.getByLabel('Follow-up date').fill(followUp)
  await submit(page, 'Log activity')
}

for (const [kind, name] of [
  ['contacts', 'Dale Okafor'],
  ['deals', 'Solar canopy'],
]) {
  test(`a note, a call and an email can be logged in ${kind}, newest first`, async ({ page }) => {
    await openRecord(page, kind, name)
    for (const type of ['Note', 'Call', 'Email']) await log(page, type, `${type} about the site visit`)
    await page.reload()
    const entries = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')
    for (const [place, type] of ['Email', 'Call', 'Note'].entries()) {
      await expect(entries.nth(place)).toContainText(`${type} about the site visit`)
    }
  })
}

test('an activity can be edited, marked done and not done again, and deleted', async ({ page }) => {
  await openRecord(page, 'deals', 'Solar canopy')
  await log(page, 'Call', 'Rang about the roof', dayFromNow(-1))
  await expect(entry(page, 'Rang about the roof')).toContainText('1 day overdue')

  await entry(page, 'Rang about the roof').getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Description').fill('Rang about the canopy')
  await submit(page, 'Save')
  await expect(entry(page, 'Rang about the roof')).toHaveCount(0)

  const changed = entry(page, 'Rang about the canopy')
  await changed.getByRole('button', { name: 'Mark done' }).click()
  await expect(changed.getByRole('button', { name: 'Mark not done' })).toBeVisible()
  await expect(changed).not.toContainText('overdue')
  await page.reload()
  await changed.getByRole('button', { name: 'Mark not done' }).click()
  await expect(changed).toContainText('1 day overdue')

  await changed.getByRole('button', { name: 'Delete' }).click()
  expect(await confirmDelete(page)).toContain('Solar canopy will stay.')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Solar canopy', level: 1 })).toBeVisible()
  await expect(changed).toHaveCount(0)
})

test("a stage change shows in the timelines of the deal and its contact, labelled with the deal", async ({ page }) => {
  const deal = (await load<DealRow[]>(page, 'deals')).find((one) => one.stage === 'proposal' && one.contact_name)!
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await choose(page, 'Stage', 'Negotiation')
  await submit(page, 'Save')
  const moved = entry(page, 'Moved from Proposal to Negotiation').first()
  await expect(moved).toBeVisible()
  await expect(moved.getByRole('button')).toHaveCount(0)

  await page.getByRole('link', { name: deal.contact_name! }).click()
  await expect(moved.getByRole('link', { name: deal.name })).toHaveAttribute('href', `/deals/${deal.id}`)
})

test('an activity logged on a contact stays off their deals', async ({ page }) => {
  await openRecord(page, 'contacts', 'Dale Okafor')
  await log(page, 'Note', 'Prefers mornings')
  await expect(entry(page, 'Prefers mornings')).toBeVisible()
  const { id } = (await load<ContactRow[]>(page, 'contacts')).find(({ name }) => name === 'Dale Okafor')!
  const deal = (await load<DealRow[]>(page, 'deals')).find((one) => one.contact_id === id)!
  await page.goto(`/deals/${deal.id}`)
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible()
  await expect(entry(page, 'Prefers mornings')).toHaveCount(0)
})

test('a stage change shows in the recent activity on the dashboard, and opens its deal', async ({ page }) => {
  const deal = (await load<DealRow[]>(page, 'deals')).find((one) => one.stage === 'proposal')!
  await page.request.patch(`/api/deals/${deal.id}`, { data: { stage: 'negotiation' } })
  await page.goto('/')
  const latest = page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem').first()
  await expect(latest).toContainText('Moved from Proposal to Negotiation')
  await latest.getByRole('link', { name: deal.name }).click()
  await expect(page).toHaveURL(`/deals/${deal.id}`)
})

test('follow-ups show on the dashboard until they are marked done there', async ({ page }) => {
  await openRecord(page, 'contacts', 'Dale Okafor')
  await log(page, 'Call', 'Chase the signed form', dayFromNow(-1))
  await log(page, 'Email', 'Send the brochure', dayFromNow(1))
  await page.goto('/')
  const followUps = page.getByRole('region', { name: 'Follow-ups' })
  const yesterday = followUps.getByRole('listitem').filter({ hasText: 'Chase the signed form' })
  const tomorrow = followUps.getByRole('listitem').filter({ hasText: 'Send the brochure' })
  await expect(yesterday).toContainText('1 day overdue')
  await expect(yesterday).toContainText('Kestrel Cold Storage')
  await expect(tomorrow).toBeVisible()

  await yesterday.getByRole('button', { name: 'Mark done' }).click()
  await expect(yesterday).toHaveCount(0)
  await page.reload()
  await expect(tomorrow).toBeVisible()
  await expect(yesterday).toHaveCount(0)
  await tomorrow.getByRole('link', { name: 'Dale Okafor' }).click()
  await expect(page.getByRole('heading', { name: 'Dale Okafor', level: 1 })).toBeVisible()
  await expect(entry(page, 'Chase the signed form').getByRole('button', { name: 'Mark not done' })).toBeVisible()
})
