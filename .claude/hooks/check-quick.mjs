/** Stop hook: runs the quick checks when a turn ends, and sends any failure back to be fixed, once. */
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const { stop_hook_active: alreadyBlocked } = JSON.parse(readFileSync(0, 'utf8'))
if (alreadyBlocked) process.exit(0)

const { status, stdout, stderr } = spawnSync('npm run check:quick', {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  encoding: 'utf8',
  shell: true,
})

if (status !== 0) {
  const failed = [...stdout.matchAll(/^\[(.+?)\] .* exited with code (?!0$)/gm)].map(([, name]) => `[${name}]`)
  const failures = stdout.split('\n').filter((line) => failed.some((name) => line.startsWith(name)))
  const reason = `npm run check:quick failed. Fix the cause of each failure:\n\n${failures.join('\n') || stdout + stderr}`
  // Not exit code 2, which Claude Code ignores if the message contains "No such file"
  console.log(JSON.stringify({ decision: 'block', reason }))
}
