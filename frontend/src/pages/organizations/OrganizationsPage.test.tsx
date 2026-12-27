import { screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from '../../App'
import { anOrganization, serve, show } from '../../testTools'

const ORGANIZATIONS = [
  anOrganization({ id: 1, name: 'Quarry Road Garage', industry: 'Automotive', contact_count: 2, deal_count: 1 }),
  anOrganization({ id: 2, name: 'Ashby Theatre', website: 'ashbytheatre.example', open_deal_count: 3 }),
]

const cells = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .slice(0, 5)
        .map((cell) => cell.textContent),
    )

test('organizations are listed by name, with a link to each website', async () => {
  serve({ 'GET /api/organizations': ORGANIZATIONS })
  show(<App />, '/organizations')
  await screen.findByText('Ashby Theatre')
  expect(cells()).toEqual([
    ['Ashby Theatre', '', 'ashbytheatre.example', '0', '3'],
    ['Quarry Road Garage', 'Automotive', '', '2', '0'],
  ])
  expect(screen.getByRole('link', { name: 'ashbytheatre.example' })).toHaveAttribute(
    'href',
    'https://ashbytheatre.example/',
  )
})

test('an organization is added from the table', async () => {
  const sent = serve({ 'GET /api/organizations': ORGANIZATIONS })
  const user = show(<App />, '/organizations')
  await user.click(await screen.findByRole('button', { name: 'Add organization' }))
  await user.type(screen.getByLabelText('Name'), 'Northwind Foods')
  await user.click(screen.getByRole('button', { name: 'Add organization' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(sent).toMatchObject([{ method: 'POST', path: '/api/organizations', body: { name: 'Northwind Foods' } }])
})

test('Edit opens the form of the row it belongs to, and Cancel closes it', async () => {
  serve({ 'GET /api/organizations': ORGANIZATIONS })
  const user = show(<App />, '/organizations')
  await user.click(await screen.findByRole('button', { name: 'Edit Quarry Road Garage' }))
  expect(screen.getByRole('dialog', { name: 'Edit organization' })).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveValue('Quarry Road Garage')
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('an organization is deleted once the dialog has said what will happen', async () => {
  const sent = serve({
    'GET /api/organizations': ORGANIZATIONS,
    'DELETE /api/organizations/1': new Response(null, { status: 204 }),
  })
  const user = show(<App />, '/organizations')
  await user.click(await screen.findByRole('button', { name: 'Delete Quarry Road Garage' }))
  const dialog = screen.getByRole('alertdialog', { name: 'Delete Quarry Road Garage?' })
  expect(dialog).toHaveTextContent('Its 2 contacts and 1 deal will stay, with no organization set.')
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(sent).toMatchObject([{ method: 'DELETE', path: '/api/organizations/1' }])
})

test('a delete that fails says why and keeps the dialog open', async () => {
  serve({
    'GET /api/organizations': ORGANIZATIONS,
    'DELETE /api/organizations/1': Response.json({ detail: 'It is in use.' }, { status: 409 }),
  })
  const user = show(<App />, '/organizations')
  await user.click(await screen.findByRole('button', { name: 'Delete Quarry Road Garage' }))
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('It is in use.')
  expect(screen.getByRole('alertdialog')).toBeVisible()
})

test("a table that can't load says why and can be tried again", async () => {
  serve({ 'GET /api/organizations': new Response(null, { status: 500 }) })
  const user = show(<App />, '/organizations')
  const retry = await screen.findByRole('button', { name: 'Try again' }, { timeout: 3000 })
  expect(screen.getByRole('alert')).toHaveTextContent("The server isn't answering.")
  serve({ 'GET /api/organizations': ORGANIZATIONS })
  await user.click(retry)
  expect(await screen.findByText('Ashby Theatre')).toBeVisible()
})
