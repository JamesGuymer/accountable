import { screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { aContact, anOrganization, choose, serve, show } from '../../testTools'
import { ContactForm } from './ContactForm'

const ORGANIZATIONS = { 'GET /api/organizations': [anOrganization({ id: 4, name: 'Ashby Theatre' })] }

test('a new contact starts as a lead, with no organization', async () => {
  const sent = serve(ORGANIZATIONS)
  const user = show(<ContactForm onClose={() => {}} />)
  expect(screen.getByRole('combobox', { name: 'Status' })).toHaveTextContent('Lead')
  await user.type(screen.getByLabelText('Name'), 'Dale Okafor')
  await user.click(screen.getByRole('button', { name: 'Add contact' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body).toEqual({
    name: 'Dale Okafor',
    status: 'lead',
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
  })
})

test('an organization can be chosen, and taken away again', async () => {
  const sent = serve(ORGANIZATIONS)
  const user = show(<ContactForm contact={aContact({ id: 9, organization_id: 4 })} onClose={() => {}} />)
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveTextContent('Ashby Theatre'))
  await choose(user, 'Organization', 'No organization')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toMatchObject({ method: 'PATCH', path: '/api/contacts/9', body: { organization_id: null } })
})

test('an edit sends only what was changed', async () => {
  const sent = serve(ORGANIZATIONS)
  const contact = aContact({ id: 9, email: 'dale@kestrelcold.example', organization_id: 4 })
  const user = show(<ContactForm contact={contact} onClose={() => {}} />)
  await user.type(screen.getByLabelText('Phone'), '(503) 555-0113')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toEqual({ method: 'PATCH', path: '/api/contacts/9', body: { phone: '(503) 555-0113' } })
})
