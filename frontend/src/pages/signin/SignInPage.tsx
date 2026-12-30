import { type FormEvent, useEffect, useState } from 'react'
import { isLocalCopy, signIn, type SignInFailure, type Teammates, teammates } from '../../api/session'
import { Field } from '../../components/Field'

const FAILURES: Record<SignInFailure, string> = {
  wrong: "That email and password don't match",
  unreachable: "The sign-in service isn't answering. Check your connection, then try again.",
}

/** The local copy's made-up teammates. The shared app has none, and doesn't ask. */
function useTeammates() {
  const [made, setMade] = useState<Teammates | null>(null)
  useEffect(() => {
    if (isLocalCopy) void teammates().then(setMade)
  }, [])
  return made
}

/** The only screen there is until someone signs in. `ended` says that the session they had was refused. */
export function SignInPage({ ended }: { ended: boolean }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [failure, setFailure] = useState<SignInFailure | null>(null)
  const [isBusy, setBusy] = useState(false)
  const madeUp = useTeammates()

  async function send(email: string, password: string) {
    setBusy(true)
    setFailure(null)
    setFailure(await signIn(email, password))
    setBusy(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void send(email, password)
  }

  return (
    <main className="grid min-h-screen place-items-center py-10">
      <div className="panel w-[400px] px-8 py-9">
        <h1 className="text-[28px] font-bold tracking-[-0.03em]">Accountable</h1>
        <p className="mt-1 font-serif text-[21px] leading-[1.2]">Customers, deals and follow-ups in one place.</p>
        {ended && (
          <p role="status" className="mt-6 font-medium">
            You've been signed out. Sign in again to carry on.
          </p>
        )}
        <form onSubmit={submit} className="mt-6 grid gap-4">
          <Field label="Email" type="email" autoComplete="username" required value={email} onChange={setEmail} />
          <Field
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={setPassword}
          />
          {failure && (
            <p role="alert" className="rounded-lg bg-ink px-3 py-2 font-medium text-on-ink">
              {FAILURES[failure]}
            </p>
          )}
          <button type="submit" disabled={isBusy} className="btn-main mt-2 w-full">
            Sign in
          </button>
        </form>
        {madeUp && (
          <section aria-labelledby="made-up" className="mt-7 grid gap-2">
            <h2 id="made-up" className="text-[13px] font-medium text-muted">
              Or sign in as a made-up teammate
            </h2>
            {madeUp.teammates.map(({ name, email }) => (
              <button
                key={email}
                type="button"
                disabled={isBusy}
                onClick={() => void send(email, madeUp.password)}
                className="btn-quiet w-full"
              >
                {name ?? email}
              </button>
            ))}
          </section>
        )}
      </div>
    </main>
  )
}
