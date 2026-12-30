import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { signIn, teammates } from '../../api/session'
import { show } from '../../testTools'
import { SignInPage } from './SignInPage'

async function send(user: UserEvent, email: string, password: string) {
  await user.type(screen.getByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('it asks for an email and a password, and offers no other way in', async () => {
  const user = show(<SignInPage ended={false} />)
  expect(screen.getByRole('heading', { name: 'Accountable' })).toBeVisible()
  expect(screen.getByText('Customers, deals and follow-ups in one place.')).toBeVisible()
  expect(screen.queryByText(/sign up|create an account|forgot|reset|magic|google/i)).toBeNull()
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
  await send(user, 'alex@accountable.example', 'accountable')
  expect(signIn).toHaveBeenCalledExactlyOnceWith('alex@accountable.example', 'accountable')
})

test('a wrong email or password says so without saying which, and keeps the email', async () => {
  vi.mocked(signIn).mockResolvedValue('wrong')
  const user = show(<SignInPage ended={false} />)
  await send(user, 'alex@accountable.example', 'a guess')
  expect(await screen.findByRole('alert')).toHaveTextContent("That email and password don't match")
  expect(screen.getByLabelText('Email')).toHaveValue('alex@accountable.example')
})

test("a sign-in service that can't be reached says so, and the form can be sent again", async () => {
  vi.mocked(signIn).mockResolvedValueOnce('unreachable')
  const user = show(<SignInPage ended={false} />)
  await send(user, 'alex@accountable.example', 'accountable')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    "The sign-in service isn't answering. Check your connection, then try again.",
  )
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(signIn).toHaveBeenCalledTimes(2)
  expect(screen.queryByRole('alert')).toBeNull()
})

test('after a session ended, the screen says so', () => {
  show(<SignInPage ended />)
  expect(screen.getByText("You've been signed out. Sign in again to carry on.")).toBeVisible()
})

test('a screen opened by someone signed out says nothing about a session', () => {
  show(<SignInPage ended={false} />)
  expect(screen.queryByText(/signed out/)).toBeNull()
})

test('the local copy lists the made-up teammates, and choosing one signs in as them', async () => {
  const user = show(<SignInPage ended={false} />)
  expect(await screen.findByRole('button', { name: 'Alex Rivera' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'casey@accountable.example' })).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Morgan Ellis' }))
  expect(signIn).toHaveBeenCalledExactlyOnceWith('morgan@accountable.example', 'accountable')
})

test('the shared app lists nobody', async () => {
  window.accountable = { supabaseUrl: 'https://project.supabase.example', supabasePublishableKey: 'publishable' }
  show(<SignInPage ended={false} />)
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
  expect(teammates).not.toHaveBeenCalled()
  expect(screen.getAllByRole('button')).toHaveLength(1)
})
