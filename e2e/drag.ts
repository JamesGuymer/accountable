import { expect, type Locator, type Page } from '@playwright/test'

export const column = (page: Page, stage: string) => page.getByRole('region', { name: stage, exact: true })
export const cards = (page: Page, stage: string) => column(page, stage).getByRole('group')
export const card = (page: Page, name: string) => page.getByRole('group', { name, exact: true })

/** Each card's label, from top to bottom. It is the deal's name and organization, which together are unique. */
export const cardNames = (page: Page, stage: string) =>
  cards(page, stage).evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')!))

/** Drags the middle of one card to a place on another, given as shares of its width and height, and lets go. */
export async function drag(page: Page, from: Locator, to: Locator, at = { x: 0.5, y: 0.5 }) {
  await from.scrollIntoViewIfNeeded()
  const start = (await from.boundingBox())!
  const end = (await to.boundingBox())!
  const [x, y] = [start.x + start.width / 2, start.y + start.height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 6, y + 6)
  await page.mouse.move(end.x + end.width * at.x, end.y + end.height * at.y, { steps: 12 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await settled(page)
}

/** Waits for the card to finish dropping into place. */
export const settled = (page: Page) => expect(page.locator('[data-dnd-dragging], [data-dnd-dropping]')).toHaveCount(0)

/** Waits for a move to be saved, then loads the page again. */
export async function refreshAfter(page: Page, move: () => Promise<void>) {
  const saved = page.waitForResponse((response) => response.url().endsWith('/move') && response.ok())
  await move()
  await saved
  await page.reload()
  await expect(page.getByRole('group').first()).toBeVisible()
}
