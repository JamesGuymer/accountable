import { type ChildProcess, execSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import kill from 'tree-kill'

export const root = join(import.meta.dirname, '..')

/** Runs of different tests can go side by side when each has its own E2E_COPY, such as 1 and 2. */
export const copy = Number(process.env.E2E_COPY ?? 0)

/**
 * The copy of the app under test runs beside the real one, on its own ports and database. The shared database's
 * address is emptied, in case the shell has it set: with it, `npm run seed` would work on Supabase.
 */
export const testEnv = {
  ACCOUNTABLE_DB: join(root, `backend/data/e2e-${copy}.db`),
  UVICORN_PORT: String(8100 + copy),
  ACCOUNTABLE_WEB_PORT: String(5273 + copy),
  DATABASE_URL: '',
}

/**
 * Where the browser's storage is kept once Alex Rivera has signed in, for the other tests to start from. It's outside
 * the repo, because it holds the stand-in's token, which gitleaks takes for a secret in the repo's files.
 */
export const signedInStorage = join(tmpdir(), `accountable-signed-in-${copy}.json`)

const options = (env: typeof testEnv) => ({ cwd: root, env: { ...process.env, ...env }, stdio: 'ignore' }) as const

/**
 * Puts the sample data back, and shows what the command printed if it fails. Like `startApp`, it goes through a shell,
 * as Windows can't start npm without one.
 */
export const resetData = (env = testEnv) => execSync('npm run seed', { ...options(env), stdio: 'pipe' })

/**
 * Tries both of this computer's own addresses, because Node can look for localhost on one and Vite use the other. The
 * app has started when its API refuses a request that has no token.
 */
const answers = (port: string) =>
  Promise.any(['127.0.0.1', '[::1]'].map((host) => fetch(`http://${host}:${port}/api/dashboard`))).then(
    (response) => response.status === 401,
    () => false,
  )

/** Starts another copy of the app, as `npm run dev` does, and waits until it answers. */
export async function startApp(env: typeof testEnv) {
  const app = spawn('npm run dev', { ...options(env), shell: true })
  while (app.exitCode === null && !(await answers(env.ACCOUNTABLE_WEB_PORT))) await wait(200)
  if (app.exitCode !== null) throw new Error(`The app stopped with code ${app.exitCode}`)
  return app
}

/**
 * Stops every process of a copy at once. A gentler signal reaches uvicorn's reloader several times, from uv and
 * concurrently as well, and can leave it stuck.
 */
export async function stopApp(app: ChildProcess) {
  if (app.exitCode !== null || app.signalCode !== null) return
  const stopped = once(app, 'exit')
  kill(app.pid!, 'SIGKILL')
  await stopped
}
