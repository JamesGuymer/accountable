import { expect, test, vi } from 'vitest'
import { request } from './client'

const answer = (response: Response) => vi.stubGlobal('fetch', async () => response)

test('an answer comes back as data, and an empty one as nothing', async () => {
  answer(Response.json({ id: 1 }))
  expect(await request('/deals/1')).toEqual({ id: 1 })
  answer(new Response(null, { status: 204 }))
  expect(await request('/deals/1', 'DELETE')).toBeUndefined()
})

test('a refusal gives the reason, and joins the reasons when there are several', async () => {
  answer(Response.json({ detail: 'This deal no longer exists.' }, { status: 404 }))
  await expect(request('/deals/1')).rejects.toMatchObject({ message: 'This deal no longer exists.', status: 404 })
  answer(Response.json({ detail: [{ msg: 'Name is missing' }, { msg: 'Value is too large' }] }, { status: 422 }))
  await expect(request('/deals', 'POST', {})).rejects.toMatchObject({
    message: 'Name is missing. Value is too large',
    status: 422,
  })
})

test("a server that fails or can't be reached is reported as not answering", async () => {
  answer(new Response('Internal Server Error', { status: 500 }))
  await expect(request('/deals')).rejects.toMatchObject({
    message: expect.stringContaining("The server isn't answering."),
    status: 500,
  })
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch')
  })
  await expect(request('/deals')).rejects.toMatchObject({
    message: expect.stringContaining("The server isn't answering."),
    status: 0,
  })
})
