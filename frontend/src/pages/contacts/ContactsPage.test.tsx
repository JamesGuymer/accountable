import { screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { aContact, serve, show } from '../../testTools'
import { ContactsPage } from './ContactsPage'

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

test('contacts are filtered by status, alone and with the search', async () => {
  serve({
    'GET /api/contacts': [
      aContact({ id: 1, name: 'Dale Okafor', status: 'lead' }),
      aContact({ id: 2, name: 'Mina Sorensen', status: 'customer' }),
      aContact({ id: 3, name: 'Imogen Vance', status: 'customer' }),
    ],
  })
  const user = show(<ContactsPage />)
  await screen.findByText('Dale Okafor')

  await user.click(screen.getByRole('radio', { name: 'Customer' }))
  expect(names()).toEqual(['Imogen Vance', 'Mina Sorensen'])
  await user.type(screen.getByRole('searchbox'), 'mina')
  expect(names()).toEqual(['Mina Sorensen'])

  await user.click(screen.getByRole('radio', { name: 'Lead' }))
  expect(screen.getByText('No matching contacts')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(names()).toEqual(['Dale Okafor', 'Imogen Vance', 'Mina Sorensen'])
})
