import type { Page } from '@playwright/test'
import type { DealRow } from '../frontend/src/api/types'
import { compactMoney, expectedRevenue, money } from '../frontend/src/lib/money'
import { isOpen, label, OPEN_STAGES } from '../frontend/src/lib/stages'
import { cards, drag, refreshAfter } from './drag'
import { expect, test } from './fixtures'
import { dayFromNow, load } from './forms'

const figure = (page: Page, name: string) => page.locator('dl div').filter({ hasText: name }).locator('dd')
const chart = (page: Page, name: string) => page.getByRole('figure', { name })
const total = (deals: DealRow[]) => deals.reduce((sum, deal) => sum + deal.value, 0)
const loadDeals = (page: Page) => load<DealRow[]>(page, 'deals')

const thisMonth = dayFromNow(0).slice(0, 7)
const wonIn = (deals: DealRow[], month: string) =>
  deals.filter((deal) => deal.stage === 'won' && deal.closed_on!.startsWith(month))

const REVENUE = 'Revenue won in each of the last 12 months'
const DEALS_WON = 'Deals won in each of the last 12 months'
const FUNNEL = 'Sales funnel'

async function openDashboard(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Sales funnel' })).toBeVisible()
}

test('the headline figures and the pipeline match the deals', async ({ page }) => {
  const deals = await loadDeals(page)
  const open = deals.filter((deal) => isOpen(deal.stage))
  await openDashboard(page)
  await expect(figure(page, 'Open pipeline')).toHaveText(money(total(open)))
  await expect(figure(page, 'Expected revenue')).toHaveText(money(expectedRevenue(open)))
  await expect(figure(page, 'Revenue won this month')).toHaveText(money(total(wonIn(deals, thisMonth))))
  await expect(figure(page, 'Deals won this month')).toHaveText(String(wonIn(deals, thisMonth).length))

  const rows = page.getByRole('region', { name: 'Open pipeline by stage' }).getByRole('listitem')
  for (const [place, stage] of OPEN_STAGES.entries()) {
    const inStage = open.filter((deal) => deal.stage === stage)
    for (const text of [label(stage), `${inStage.length} deal`, money(total(inStage)), money(expectedRevenue(inStage))]) {
      await expect(rows.nth(place)).toContainText(text)
    }
  }
  const everyDeal = chart(page, FUNNEL)
  await expect(everyDeal).toContainText(`New${compactMoney(total(deals))}`)
  await expect(everyDeal).toContainText(`Won${compactMoney(total(deals.filter(({ stage }) => stage === 'won')))}`)
})

test('every chart is drawn and has a tooltip', async ({ page }) => {
  const deals = await loadDeals(page)
  await openDashboard(page)
  const won = wonIn(deals, thisMonth)

  await expect(chart(page, REVENUE).locator('path.recharts-area-curve')).toBeVisible()
  await expect(chart(page, DEALS_WON).locator('.recharts-bar-rectangle path')).toHaveCount(12)
  for (const [name, text] of [
    [REVENUE, `${money(total(won))} won`],
    [DEALS_WON, `${won.length} deals won`],
  ]) {
    const box = (await chart(page, name).boundingBox())!
    await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2, { steps: 3 })
    await expect(chart(page, name).locator('.tip')).toContainText(text)
  }

  const bands = chart(page, FUNNEL).locator('[data-stage] path')
  await expect(bands).toHaveCount(5)
  await chart(page, FUNNEL).locator('[data-stage=won]').hover()
  await expect(chart(page, FUNNEL).locator('.tip')).toContainText(`Won: ${money(total(deals.filter(({ stage }) => stage === 'won')))}`)

  const row = page.getByRole('region', { name: 'Open pipeline by stage' }).getByRole('listitem').first()
  await row.hover()
  await expect(row.locator('.tip')).toBeVisible()
})

test("winning a deal adds exactly that deal to this month's figures", async ({ page }) => {
  const before = wonIn(await loadDeals(page), thisMonth)
  const solar = (await loadDeals(page)).find(({ name }) => name === 'Solar canopy')!
  await page.goto('/pipeline')
  const from = page.getByRole('group', { name: 'Solar canopy, Tidewater Brewing' })
  await expect(from).toBeVisible()
  await refreshAfter(page, () => drag(page, from, cards(page, 'Won').first(), { x: 0.5, y: 0.2 }))
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(figure(page, 'Revenue won this month')).toHaveText(money(total(before) + solar.value))
  await expect(figure(page, 'Deals won this month')).toHaveText(String(before.length + 1))
})

test('losing a deal keeps it in the funnel up to the stage it reached', async ({ page }) => {
  const deals = await loadDeals(page)
  const open = total(deals.filter((deal) => isOpen(deal.stage)))
  const proposal = deals.find(({ stage }) => stage === 'proposal')!
  await openDashboard(page)
  const before = await chart(page, FUNNEL).textContent()
  await page.request.post(`/api/deals/${proposal.id}/move`, { data: { stage: 'lost', before_id: null } })
  await openDashboard(page)
  await expect(figure(page, 'Open pipeline')).toHaveText(money(open - proposal.value))
  expect(await chart(page, FUNNEL).textContent()).toBe(before)
})

test('the page fits a window 1280 pixels wide', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await openDashboard(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280)
})
