import { screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from '../../App'
import { aContact, aDeal, anActivity, anOrganization, serve, show } from '../../testTools'

const CONTACT = {
  ...aContact({
    id: 8,
    name: 'Imogen Vance',
    email: 'imogen@ashbytheatre.example',
    phone: '(503) 555-0108',
    organization_id: 4,
    organization_name: 'Ashby Theatre',
    activity_count: 1,
  }),
  deals: [aDeal({ id: 3, name: 'Stage lighting' })],
}
const ANSWERS = {
  'GET /api/contacts/8': CONTACT,
  'GET /api/contacts': [CONTACT],
  'GET /api/organizations': [anOrganization({ id: 4, name: 'Ashby Theatre' })],
}

const detail = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling

test('the page shows their details, organization, deals and timeline', async () => {
  serve({ ...ANSWERS, 'GET /api/contacts/8/timeline': [anActivity()] })
  show(<App />, '/contacts/8')
  expect(await screen.findByRole('heading', { name: 'Imogen Vance' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Ashby Theatre' })).toHaveAttribute('href', '/organizations/4')
  expect(screen.getByRole('link', { name: 'imogen@ashbytheatre.example' })).toHaveAttribute(
    'href',
    'mailto:imogen@ashbytheatre.example',
  )
  expect(detail('Phone')).toHaveTextContent('(503) 555-0108')
  expect(detail('Job title')).toHaveTextContent('Not set')
  expect(screen.getByRole('link', { name: 'Stage lighting' })).toHaveAttribute('href', '/deals/3')
  expect(await screen.findByText('Talked through the quote')).toBeVisible()
})

test('Add deal opens the form with this contact and their organization already chosen', async () => {
  serve(ANSWERS)
  const user = show(<App />, '/contacts/8')
  await user.click(await screen.findByRole('button', { name: 'Add deal' }))
  const chosen = (name: string) => screen.getByRole('combobox', { name })
  await waitFor(() => expect(chosen('Main contact')).toHaveTextContent('Imogen Vance, Ashby Theatre'))
  await waitFor(() => expect(chosen('Organization')).toHaveTextContent('Ashby Theatre'))
})

test('Edit opens the form', async () => {
  serve(ANSWERS)
  const user = show(<App />, '/contacts/8')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(within(screen.getByRole('dialog')).getByLabelText('Phone')).toHaveValue('(503) 555-0108')
})

test('deleting the contact says what goes with them and leads back to the table', async () => {
  serve({ ...ANSWERS, 'DELETE /api/contacts/8': new Response(null, { status: 204 }) })
  const user = show(<App />, '/contacts/8')
  await user.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('alertdialog', { name: 'Delete Imogen Vance?' })
  expect(dialog).toHaveTextContent('The 1 activity logged on them will be deleted too.')
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { name: 'Contacts' })).toBeVisible()
})
