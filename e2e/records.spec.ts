import type { Page } from '@playwright/test'
import type { ContactDetail, ContactRow, DealRow, OrganizationDetail } from '../frontend/src/api/types'
import { expect, test } from './fixtures'
import { choose, comeBack, confirmDelete, load, submit } from './forms'

const headings = (page: Page) => page.getByRole('columnheader').allInnerTexts()
const search = (page: Page, text: string) => page.getByRole('searchbox').fill(text)
const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })
const add = (page: Page, noun: string) => page.getByRole('button', { name: `Add ${noun}` }).click()
/** The text of a column, from top to bottom. */
const column = (page: Page, place: number) => page.locator(`tbody td:nth-child(${place})`).allInnerTexts()

test('organizations have the columns and first order of the spec', async ({ page }) => {
  await page.goto('/organizations')
  await expect(page.getByRole('table')).toBeVisible()
  expect(await headings(page)).toEqual(['Name', 'Industry', 'Website', 'Contacts', 'Open deals', 'Actions'])
  const names = await column(page, 1)
  expect(names).toHaveLength(25)
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
})

test('contacts have the columns and first order of the spec', async ({ page }) => {
  await page.goto('/contacts')
  await expect(page.getByRole('table')).toBeVisible()
  expect(await headings(page)).toEqual(['Name', 'Organization', 'Job title', 'Email', 'Phone', 'Status', 'Actions'])
  const names = await column(page, 1)
  expect(names).toHaveLength(50)
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
})

test('deals have the columns of the spec, with the latest close date first', async ({ page }) => {
  await page.goto('/deals')
  await expect(page.getByRole('table')).toBeVisible()
  expect(await headings(page)).toEqual([
    'Name',
    'Organization',
    'Main contact',
    'Stage',
    'Value',
    'Probability',
    'Close date',
    'Actions',
  ])
  const dates = (await column(page, 7)).map((text) => Date.parse(text.replace('Late', '')))
  expect(dates).toHaveLength(70)
  expect(dates).toEqual([...dates].sort((a, b) => b - a))
})

for (const [kind, name] of [
  ['organizations', 'Ashby Theatre'],
  ['contacts', 'Imogen Vance'],
  ['deals', 'Solar canopy'],
]) {
  test(`clicking a name in ${kind} opens its page`, async ({ page }) => {
    await page.goto(`/${kind}`)
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/${kind}/\\d+$`))
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
  })
}

test('an organization can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/organizations')
  await add(page, 'organization')
  await page.getByLabel('Name').fill('Aardvark Foods')
  await page.getByLabel('Industry').fill('Food and drink')
  await submit(page, 'Add organization')
  await search(page, 'aardvark')
  await expect(row(page, 'Aardvark Foods')).toContainText('Food and drink')
  expect(await column(page, 1)).toEqual(['Aardvark Foods'])

  await search(page, '')
  expect((await column(page, 1))[0]).toBe('Aardvark Foods')
  await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click()
  expect((await column(page, 1)).at(-1)).toBe('Aardvark Foods')

  await page.getByRole('button', { name: 'Edit Aardvark Foods' }).click()
  await page.getByLabel('Website').fill('aardvark.example')
  await submit(page, 'Save')
  await page.reload()
  await expect(row(page, 'Aardvark Foods').getByRole('link', { name: 'aardvark.example' })).toHaveAttribute(
    'href',
    'https://aardvark.example/',
  )

  await page.getByRole('button', { name: 'Delete Aardvark Foods' }).click()
  expect(await confirmDelete(page)).toContain('Delete Aardvark Foods? It has no contacts or deals.')
  await page.reload()
  await expect(row(page, 'Ashby Theatre')).toBeVisible()
  await expect(row(page, 'Aardvark Foods')).toHaveCount(0)
})

test('deleting an organization keeps its contacts and deals, with no organization', async ({ page }) => {
  const contacts = await load<ContactRow[]>(page, 'contacts')
  const id = contacts.find((contact) => contact.organization_name === 'Calloway Logistics')!.organization_id!
  const before = await load<OrganizationDetail>(page, `organizations/${id}`)
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Calloway Logistics' }).click()
  expect(await confirmDelete(page)).toContain(
    `Its ${before.contact_count} contacts and ${before.deal_count} deals will stay, with no organization set.`,
  )
  await expect(row(page, 'Calloway Logistics')).toHaveCount(0)
  const kept = (await load<ContactRow[]>(page, 'contacts')).filter((one) => before.contacts.some(({ id }) => id === one.id))
  const deals = (await load<DealRow[]>(page, 'deals')).filter((one) => before.deals.some(({ id }) => id === one.id))
  expect([kept.length, deals.length]).toEqual([before.contact_count, before.deal_count])
  expect(new Set([...kept, ...deals].map((one) => one.organization_name))).toEqual(new Set([null]))
})

test('a contact can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/contacts')
  await add(page, 'contact')
  await page.getByLabel('Name').fill('Zelda Quist')
  await page.getByLabel('Email').fill('zelda@ashbytheatre.example')
  await choose(page, 'Organization', 'Ashby Theatre')
  await submit(page, 'Add contact')
  await search(page, 'ZELDA@ashby')
  await expect(row(page, 'Zelda Quist')).toContainText('Lead')
  await expect(row(page, 'Zelda Quist')).toContainText('Ashby Theatre')
  await search(page, '')
  await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click()
  expect((await column(page, 1))[0]).toBe('Zelda Quist')

  await page.getByRole('button', { name: 'Edit Zelda Quist' }).click()
  await choose(page, 'Status', 'Qualified')
  await submit(page, 'Save')
  await page.reload()
  await expect(row(page, 'Zelda Quist')).toContainText('Qualified')

  await page.getByRole('button', { name: 'Delete Zelda Quist' }).click()
  expect(await confirmDelete(page)).toContain('Delete Zelda Quist? They have no deals or activities.')
  await page.reload()
  await expect(row(page, 'Dale Okafor')).toBeVisible()
  await expect(row(page, 'Zelda Quist')).toHaveCount(0)
})

test('deleting a contact keeps their deals and deletes what was logged on them', async ({ page }) => {
  const contact = (await load<ContactRow[]>(page, 'contacts')).find(({ name }) => name === 'Dale Okafor')!
  const before = await load<ContactDetail>(page, `contacts/${contact.id}`)
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Delete Dale Okafor' }).click()
  const text = await confirmDelete(page)
  expect(text).toContain(`Their ${before.deal_count} deals will stay, with no main contact set.`)
  expect(text).toContain(`The ${before.activity_count} activities logged on them will be deleted too.`)
  await expect(row(page, 'Dale Okafor')).toHaveCount(0)
  for (const { id, activity_count } of before.deals) {
    expect(await load<DealRow>(page, `deals/${id}`)).toMatchObject({ contact_id: null, activity_count })
  }
})

test('a deal can be added, found, sorted, edited and deleted', async ({ page }) => {
  await page.goto('/deals')
  await add(page, 'deal')
  await page.getByLabel('Name').fill('Wind turbine')
  await page.getByLabel('Value (US dollars)').fill('123456')
  await choose(page, 'Main contact', 'Imogen Vance')
  await submit(page, 'Add deal')
  await search(page, '$123,456')
  await expect(row(page, 'Wind turbine')).toContainText('New')
  await expect(row(page, 'Wind turbine')).toContainText('Ashby Theatre')
  await search(page, '')
  const value = page.getByRole('columnheader', { name: 'Value' }).getByRole('button')
  await value.click()
  await value.click()
  expect((await column(page, 1))[0]).toBe('Wind turbine')

  await page.getByRole('button', { name: 'Edit Wind turbine' }).click()
  await choose(page, 'Stage', 'Negotiation')
  await page.getByLabel('Probability of close (%)').fill('80')
  await submit(page, 'Save')
  await page.reload()
  await expect(row(page, 'Wind turbine')).toContainText('Negotiation')
  await expect(row(page, 'Wind turbine')).toContainText('80%')

  await page.getByRole('button', { name: 'Delete Wind turbine' }).click()
  expect(await confirmDelete(page)).toContain(
    'Delete Wind turbine? Its 1 stage change will be deleted too. Its organization and main contact will stay.',
  )
  await page.reload()
  await expect(row(page, 'Solar canopy')).toBeVisible()
  await expect(row(page, 'Wind turbine')).toHaveCount(0)
  await page.goto('/contacts')
  await expect(row(page, 'Imogen Vance')).toBeVisible()
})

test('contacts can be filtered by status, along with the search', async ({ page }) => {
  const contacts = await load<ContactRow[]>(page, 'contacts')
  await page.goto('/contacts')
  for (const status of ['Lead', 'Qualified', 'Customer']) {
    await page.getByText(status, { exact: true }).first().click()
    expect(await column(page, 1)).toHaveLength(contacts.filter((one) => one.status === status.toLowerCase()).length)
    expect(new Set(await column(page, 6))).toEqual(new Set([status]))
  }
  await search(page, 'dale')
  expect(await column(page, 1)).toEqual(['Dale Okafor'])
  await page.getByText('Lead', { exact: true }).first().click()
  await expect(page.getByText('No matching contacts')).toBeVisible()
})

test('an address with no page leads back to the dashboard', async ({ page }) => {
  await page.goto('/nowhere')
  await page.getByRole('link', { name: 'Go to the dashboard' }).click()
  await expect(page).toHaveURL('/')
})

test('a double-click on a dialog button counts once', async ({ page }) => {
  await page.goto('/organizations')
  await add(page, 'organization')
  await page.getByLabel('Name').fill('Aardvark Foods')
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).dblclick()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(row(page, 'Aardvark Foods')).toHaveCount(1)
  expect(await load<object[]>(page, 'organizations')).toHaveLength(26)

  await page.getByRole('button', { name: 'Delete Aardvark Foods' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).dblclick()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(row(page, 'Aardvark Foods')).toHaveCount(0)
})

test('a change is saved while the browser says it is offline', async ({ page }) => {
  await page.goto('/organizations')
  await expect(page.getByRole('table')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await page.getByRole('button', { name: 'Edit Ashby Theatre' }).click()
  await page.getByLabel('Industry').fill('Performing arts')
  await submit(page, 'Save')
  await expect(row(page, 'Ashby Theatre')).toContainText('Performing arts')
})

test('an organization page shows its details, contacts and deals, and each opens', async ({ page }) => {
  const { organization_id: id } = (await load<DealRow[]>(page, 'deals')).find(({ name }) => name === 'Solar canopy')!
  const saved = await load<OrganizationDetail>(page, `organizations/${id}`)
  await page.goto(`/organizations/${id}`)
  await expect(page.getByRole('heading', { name: 'Tidewater Brewing', level: 1 })).toBeVisible()
  await expect(page.getByText(saved.industry!)).toBeVisible()
  await expect(page.getByRole('link', { name: saved.website! })).toBeVisible()
  for (const [kind, records] of [
    ['contacts', saved.contacts],
    ['deals', saved.deals],
  ] as const) {
    expect(records.length).toBeGreaterThan(0)
    for (const { id: linked, name } of records) {
      await page.locator(`main a[href="/${kind}/${linked}"]`).click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      await page.goBack()
    }
  }
})

test('a contact page shows their details, organization, deals and timeline, and each opens', async ({ page }) => {
  const { id } = (await load<ContactRow[]>(page, 'contacts')).find(({ name }) => name === 'Dale Okafor')!
  const saved = await load<ContactDetail>(page, `contacts/${id}`)
  await page.goto(`/contacts/${id}`)
  await expect(page.getByText(saved.email!)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Log activity' })).toBeVisible()
  await page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: saved.deals[0].name }).first().click()
  await expect(page.getByRole('heading', { name: saved.deals[0].name, level: 1 })).toBeVisible()
  await page.goBack()
  await page.getByRole('link', { name: saved.organization_name! }).click()
  await expect(page.getByRole('heading', { name: saved.organization_name!, level: 1 })).toBeVisible()
})

test('a deal page shows its details, organization, main contact and timeline, and each opens', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('link', { name: 'Solar canopy' }).click()
  for (const text of ['$74,000', '75%', 'Late', 'Negotiation']) {
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Log activity' })).toBeVisible()
  for (const name of ['Tidewater Brewing', 'Mack Sullivan']) {
    await page.getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
    await page.goBack()
  }
})

for (const [kind, name] of [
  ['organizations', 'Ashby Theatre'],
  ['contacts', 'Imogen Vance'],
  ['deals', 'Solar canopy'],
]) {
  test(`a record in ${kind} can be edited and deleted from its page`, async ({ page }) => {
    await page.goto(`/${kind}`)
    await page.getByRole('link', { name, exact: true }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
    await page.getByLabel('Name').fill('Renamed')
    await submit(page, 'Save')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Renamed', level: 1 })).toBeVisible()

    await page.getByRole('button', { name: 'Delete', exact: true }).first().click()
    expect(await confirmDelete(page)).toContain('Delete Renamed?')
    await expect(page).toHaveURL(`/${kind}`)
    await expect(page.getByRole('table')).toBeVisible()
    await expect(row(page, 'Renamed')).toHaveCount(0)
  })
}

test("an open form doesn't follow a jump back to another record of the same kind", async ({ page }) => {
  const [organization] = await load<{ id: number }[]>(page, 'organizations')
  const { name, contacts } = await load<OrganizationDetail>(page, `organizations/${organization.id}`)
  const [first, second] = contacts
  await page.goto(`/contacts/${first.id}`)
  await page.getByRole('link', { name }).click()
  await page.getByRole('link', { name: second.name }).click()
  await expect(page.getByRole('heading', { name: second.name, level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()

  await page.evaluate(() => history.go(-2))
  await expect(page).toHaveURL(`/contacts/${first.id}`)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: first.name, level: 1 })).toBeVisible()
})

test('renaming a deal in a form opened before it was won leaves it won', async ({ page }) => {
  const deal = (await load<DealRow[]>(page, 'deals')).find(({ stage }) => stage === 'proposal')!
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.request.post(`/api/deals/${deal.id}/move`, { data: { stage: 'won', before_id: null } })
  const won = await load<DealRow>(page, `deals/${deal.id}`)

  // The deal is loaded again behind the form.
  await comeBack(page, `deals/${deal.id}`)
  await page.getByLabel('Name').fill('Renamed')
  await submit(page, 'Save')
  expect(await load<DealRow>(page, `deals/${deal.id}`)).toEqual({ ...won, name: 'Renamed' })
})

test('a contact and a deal added from an organization belong to it', async ({ page }) => {
  await page.goto('/organizations')
  await add(page, 'organization')
  await page.getByLabel('Name').fill('Aardvark Foods')
  await submit(page, 'Add organization')
  await page.getByRole('link', { name: 'Aardvark Foods' }).click()
  await expect(page.getByText('No contacts yet')).toBeVisible()
  await expect(page.getByText('No deals yet')).toBeVisible()
  await add(page, 'contact')
  await page.getByLabel('Name').fill('Zelda Quist')
  await submit(page, 'Add contact')
  await add(page, 'deal')
  await page.getByLabel('Name').fill('Wind turbine')
  await page.getByLabel('Value (US dollars)').fill('5000')
  await submit(page, 'Add deal')
  await expect(page.getByRole('region', { name: 'Contacts' }).getByRole('link', { name: 'Zelda Quist' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: 'Wind turbine' })).toBeVisible()

  await page.getByRole('link', { name: 'Zelda Quist' }).click()
  await expect(page.getByText('No deals yet')).toBeVisible()
  await add(page, 'deal')
  await expect(page.getByRole('combobox', { name: 'Main contact' })).toContainText('Zelda Quist')
  await expect(page.getByRole('combobox', { name: 'Organization' })).toContainText('Aardvark Foods')
})

test.describe('a record that is gone', () => {
  test.use({ failsOnPurpose: true })
  for (const id of ['999999', 'abc', '99999999999999999999'])
    test(`its page, /deals/${id}, says so and leads back to the table`, async ({ page }) => {
      await page.goto(`/deals/${id}`)
      await expect(page.getByRole('alert')).toContainText('This deal no longer exists.')
      await page.getByRole('link', { name: 'Back to deals' }).click()
      await expect(page.getByRole('table')).toBeVisible()
    })
})
