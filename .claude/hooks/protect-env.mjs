/** PreToolUse hook: blocks edits to .env, by the file tools or by a shell command that names it. */
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'

const WRITES_ENV =
  /(>|\b(tee|sed|perl|cp|mv|rm|ln|touch|truncate|install|dd)\b)[^|;&\n]*(?<![\w.-])\.env(?![\w.-])/i

const { file_path: path = '', command = '' } = JSON.parse(readFileSync(0, 'utf8')).tool_input

if (basename(path).toLowerCase() === '.env' || WRITES_ENV.test(command)) {
  console.error('Blocked: only the user edits .env. Tell them what to change instead.')
  process.exit(2)
}
