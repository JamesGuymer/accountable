import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from '../../App'
import { aContact, aDeal, anOrganization, serve, show } from '../../testTools'

const ORGANIZATION = {
  ...anOrganization({ id: 4, name: 'Ashby Theatre', website: 'ashbytheatre.example' }),
  contacts: [aContact({ id: 8, name: 'Imogen Vance', job_title: 'Technical Director', status: 'customer' })],
  deals: [aDeal({ id: 3, name: 'Stage lighting', value: 48_000, expected_close_on: '2026-12-20' })],
}
const ANSWERS = { 'GET /api/organizations/4': ORGANIZATION, 'GET /api/organizations': [ORGANIZATION] }

const detail = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling
const section = (name: string) => within(screen.getByRole('region', { name }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

test('the page shows the details, contacts and deals, and links to each record', async () => {
  serve(ANSWERS)
  show(<App />, '/organizations/4')
  expect(await screen.findByRole('heading', { name: 'Ashby Theatre' })).toBeVisible()
  expect(detail('Website')).toHaveTextContent('ashbytheatre.example')
  expect(detail('Industry')).toHaveTextContent('Not set')

  const contacts = section('Contacts')
  expect(contacts.getByRole('link', { name: 'Imogen Vance' })).toHaveAttribute('href', '/contacts/8')
  expect(contacts.getByRole('listitem')).toHaveTextContent('Technical DirectorCustomer')

  const deals = section('Deals')
  expect(deals.getByRole('link', { name: 'Stage lighting' })).toHaveAttribute('href', '/deals/3')
  expect(deals.getByRole('listitem')).toHaveTextContent('$48,000Dec 20, 2026LateNew')
})

test('empty lists say so and still offer to add', async () => {
  serve({ 'GET /api/organizations/4': { ...ORGANIZATION, contacts: [], deals: [] } })
  show(<App />, '/organizations/4')
  expect(await screen.findByText('No contacts yet')).toBeVisible()
  expect(screen.getByText('No deals yet')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Add contact' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Add deal' })).toBeVisible()
})

test.each(['Add contact', 'Add deal'])('%s opens the form with this organization already chosen', async (name) => {
  serve(ANSWERS)
  const user = show(<App />, '/organizations/4')
  await user.click(await screen.findByRole('button', { name }))
  const chosen = within(screen.getByRole('dialog', { name })).getByRole('combobox', { name: 'Organization' })
  await waitFor(() => expect(chosen).toHaveTextContent('Ashby Theatre'))
})

test('Edit opens the form', async () => {
  serve(ANSWERS)
  const user = show(<App />, '/organizations/4')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(within(screen.getByRole('dialog')).getByLabelText('Name')).toHaveValue('Ashby Theatre')
})

test('deleting the organization goes back to the table', async () => {
  serve({ ...ANSWERS, 'DELETE /api/organizations/4': new Response(null, { status: 204 }) })
  const user = show(<App />, '/organizations/4')
  await user.click(await screen.findByRole('button', { name: 'Delete' }))
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { name: 'Organizations' })).toBeVisible()
})

test('an organization that is gone says so and leads back to the table', async () => {
  serve({
    'GET /api/organizations/4': Response.json({ detail: 'This organization no longer exists.' }, { status: 404 }),
  })
  show(<App />, '/organizations/4')
  expect(await screen.findByText('This organization no longer exists.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Back to organizations' })).toHaveAttribute('href', '/organizations')
})

const lastTwoTerms = () =>
  screen
    .getAllByRole('term')
    .slice(-2)
    .map((term) => term.textContent)

test('the details end with who added the record and who last changed it', async () => {
  serve({
    'GET /api/organizations/4': {
      ...ORGANIZATION,
      added_by_name: 'Alex Rivera',
      changed_by_name: 'casey@accountable.example',
    },
  })
  show(<App />, '/organizations/4')
  expect(await screen.findByRole('heading', { name: 'Ashby Theatre' })).toBeVisible()
  expect(lastTwoTerms()).toEqual(['Added by', 'Last changed by'])
  expect(detail('Added by')).toHaveTextContent('Alex Rivera')
  expect(detail('Last changed by')).toHaveTextContent('casey@accountable.example')
})

test('a record that came with the sample reads "Sample data" until someone changes it', async () => {
  serve({ 'GET /api/organizations/4': { ...ORGANIZATION, added_by_name: null, changed_by_name: 'Morgan Ellis' } })
  show(<App />, '/organizations/4')
  expect(await screen.findByRole('heading', { name: 'Ashby Theatre' })).toBeVisible()
  expect(detail('Added by')).toHaveTextContent('Sample data')
  expect(detail('Last changed by')).toHaveTextContent('Morgan Ellis')
})
