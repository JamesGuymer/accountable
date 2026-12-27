import { expect, test } from 'vitest'
import { aContact, aDeal, anActivity, anOrganization } from '../testTools'
import { activityConsequences, contactConsequences, dealConsequences, organizationConsequences } from './DeleteDialog'

test.each([
  [0, 0, 'It has no contacts or deals.'],
  [1, 0, 'Its 1 contact will stay, with no organization set.'],
  [0, 1, 'Its 1 deal will stay, with no organization set.'],
  [2, 1, 'Its 2 contacts and 1 deal will stay, with no organization set.'],
  [1, 2, 'Its 1 contact and 2 deals will stay, with no organization set.'],
])('an organization with %i contacts and %i deals', (contact_count, deal_count, text) => {
  expect(organizationConsequences(anOrganization({ contact_count, deal_count }))).toBe(text)
})

test.each([
  [0, 0, 'They have no deals or activities.'],
  [1, 0, 'Their 1 deal will stay, with no main contact set.'],
  [0, 1, 'The 1 activity logged on them will be deleted too.'],
  [2, 2, 'Their 2 deals will stay, with no main contact set. The 2 activities logged on them will be deleted too.'],
])('a contact with %i deals and %i activities', (deal_count, activity_count, text) => {
  expect(contactConsequences(aContact({ deal_count, activity_count }))).toBe(text)
})

test.each([
  [0, 'Its stage changes will be deleted too.'],
  [1, 'The 1 activity logged on it and its stage changes will be deleted too.'],
  [2, 'The 2 activities logged on it and its stage changes will be deleted too.'],
])('a deal with %i activities', (activity_count, text) => {
  expect(dealConsequences(aDeal({ activity_count }))).toBe(text)
})

test.each([
  ['Calloway', 'Renee', 'Its organization and main contact will stay.'],
  ['Calloway', null, 'Its organization will stay.'],
  [null, 'Renee', 'Its main contact will stay.'],
])('a deal with %s and %s', (organization_name, contact_name, text) => {
  expect(dealConsequences(aDeal({ organization_name, contact_name }))).toBe(
    'Its stage changes will be deleted too. ' + text,
  )
})

test('an activity', () => {
  expect(activityConsequences(anActivity())).toBe('"Talked through the quote" will be deleted. Rooftop solar will stay.')
})
