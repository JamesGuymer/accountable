import { expect, test, vi } from 'vitest'
import { request } from './client'
import { accessToken, endSession } from './session'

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

test('every request carries the token of the session', async () => {
  const sent = vi.fn<typeof fetch>(async () => Response.json([]))
  vi.stubGlobal('fetch', sent)
  await request('/deals')
  await request('/deals', 'POST', { name: 'Audit' })
  expect(sent.mock.calls.map(([, options]) => new Headers(options?.headers).get('Authorization'))).toEqual([
    'Bearer a-token',
    'Bearer a-token',
  ])
})

test('without a session, a request carries no token', async () => {
  vi.mocked(accessToken).mockResolvedValue(null)
  const sent = vi.fn<typeof fetch>(async () => Response.json([]))
  vi.stubGlobal('fetch', sent)
  await request('/deals')
  expect(new Headers(sent.mock.calls[0][1]?.headers).has('Authorization')).toBe(false)
})

test('a token that the API refuses ends the session', async () => {
  answer(Response.json({ detail: 'Sign in to carry on.' }, { status: 401 }))
  await expect(request('/deals')).rejects.toMatchObject({ message: 'Sign in to carry on.', status: 401 })
  expect(endSession).toHaveBeenCalledOnce()
})

test('any other refusal leaves the session alone', async () => {
  answer(Response.json({ detail: 'This deal no longer exists.' }, { status: 404 }))
  await expect(request('/deals/1')).rejects.toMatchObject({ status: 404 })
  expect(endSession).not.toHaveBeenCalled()
})

test("while the token can't be renewed, a request fails as unreachable and the session stays", async () => {
  vi.mocked(accessToken).mockRejectedValue(new Error('Failed to fetch'))
  answer(Response.json({ detail: 'Sign in to carry on.' }, { status: 401 }))
  await expect(request('/deals')).rejects.toMatchObject({
    message: expect.stringContaining("The server isn't answering."),
    status: 0,
  })
  expect(endSession).not.toHaveBeenCalled()
})
