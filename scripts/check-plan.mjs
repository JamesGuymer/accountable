/** Fails if the branch's plan.md doesn't name a file that the branch changes in the app or its tests. */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const CODE = ['backend', 'frontend', 'e2e']
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean)

const [branch] = git('branch', '--show-current')
const planPath = `docs/changes/${branch}/plan.md`

// GitHub's main can be behind this computer's, which would make older changes look like this branch's
if (process.env.CI || !existsSync(planPath)) process.exit(0)

// A plan names a file in backticks, by its path or the end of it. A component can go without its .tsx
const names = [...readFileSync(planPath, 'utf8').matchAll(/`([^`\n]+)`/g)].map(([, name]) => name)
const isNamed = (path) => {
  const files = [`/${path}`, `/${path.replace(/\.tsx$/, '')}`]
  return names.some((name) => files.some((file) => file.endsWith(`/${name}`)))
}

const changed = [
  ...git('diff', '--name-only', '--merge-base', 'main', '--', ...CODE),
  ...git('ls-files', '--others', '--exclude-standard', '--', ...CODE),
]
const missing = changed.filter((path) => !isNamed(path))

if (missing.length > 0) {
  console.error(
    `${planPath} doesn't name these changed files in backticks. Add what changed in each:\n${missing.join('\n')}`,
  )
  process.exit(1)
}
