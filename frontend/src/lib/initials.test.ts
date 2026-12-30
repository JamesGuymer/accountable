import { expect, test } from 'vitest'
import { initials } from './initials'

test.each([
  ['Alex Rivera', 'AR'],
  ['Priya', 'P'],
  ['Mary Jane Watson', 'MW'],
  ['morgan ellis', 'ME'],
  ['  Dale   Okafor  ', 'DO'],
  ['Élodie de la Tour', 'ÉT'],
])('the initials of %s are %s', (name, expected) => {
  expect(initials(name, 'someone@accountable.example')).toBe(expected)
})

test('without a display name, it is the first letter of the email', () => {
  expect(initials(null, 'casey@accountable.example')).toBe('C')
})
