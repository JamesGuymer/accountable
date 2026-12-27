import { expect, test } from 'vitest'
import { webAddress } from './WebsiteLink'

test.each([
  ['northwind.example', 'https://northwind.example/'],
  ['http://northwind.example/about', 'http://northwind.example/about'],
  ['northwind.example:8080', 'https://northwind.example:8080/'],
  ['javascript:alert(1)', null],
  ['javascript://northwind.example/%0Aalert(1)', null],
  ['ask Dale', null],
])('%s opens %s', (website, address) => {
  expect(webAddress(website)).toBe(address)
})
