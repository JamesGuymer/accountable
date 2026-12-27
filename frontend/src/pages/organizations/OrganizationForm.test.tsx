import { screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { anOrganization, serve, show } from '../../testTools'
import { OrganizationForm } from './OrganizationForm'

test('only the name is required', async () => {
  const sent = serve({})
  const user = show(<OrganizationForm onClose={() => {}} />)
  expect(screen.getByLabelText('Name')).toBeRequired()
  for (const field of ['Website', 'Industry', 'Notes']) expect(screen.getByLabelText(field)).not.toBeRequired()
  await user.click(screen.getByRole('button', { name: 'Add organization' }))
  expect(sent).toEqual([])
})

test('what was typed is sent, with blanks as null', async () => {
  const sent = serve({})
  const onClose = vi.fn()
  const user = show(<OrganizationForm onClose={onClose} />)
  await user.type(screen.getByLabelText('Name'), 'Northwind Foods')
  await user.type(screen.getByLabelText('Industry'), 'Retail')
  await user.click(screen.getByRole('button', { name: 'Add organization' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(sent).toEqual([
    {
      method: 'POST',
      path: '/api/organizations',
      body: { name: 'Northwind Foods', website: null, industry: 'Retail', notes: null },
    },
  ])
})

test('an edit starts with what is saved, and sends only what was changed', async () => {
  const sent = serve({})
  const user = show(<OrganizationForm organization={anOrganization({ id: 7, notes: 'Big' })} onClose={() => {}} />)
  expect(screen.getByLabelText('Name')).toHaveValue('Northwind Foods')
  expect(screen.getByLabelText('Notes')).toHaveValue('Big')
  await user.clear(screen.getByLabelText('Notes'))
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toEqual({ method: 'PATCH', path: '/api/organizations/7', body: { notes: null } })
})
