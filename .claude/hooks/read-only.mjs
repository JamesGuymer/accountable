/** PreToolUse hook for the reviewer subagent: allows only shell commands that read. */
import { readFileSync } from 'node:fs'

const READS = ['cat', 'cd', 'cut', 'diff', 'echo', 'grep', 'head', 'ls', 'pwd', 'tail', 'wc']
const GIT_READS = ['blame', 'diff', 'log', 'ls-files', 'merge-base', 'rev-parse', 'show', 'status']
// Options that make git or grep write a file or start another program
const WRITING_OPTION = /^--(output|save-config|pager|filter|view)(=|$)/
const HIDDEN_ERRORS = /(?<=\s)2>(&1|\/dev\/null)(?=[\s|&;]|$)/g
// A plain or quoted word, a separator or a space. Redirects, substitutions, subshells and comments match none of them
const TOKEN = /(?:'[^']*'|"(?:[^"\\$`]|\\[^\n]|\$(?="))*"|[^\s'"\\$`<>(){}#|&;])+|[|&;\n]+|[^\S\n]+/g

function onlyReads(line) {
  const tokens = line.match(TOKEN) ?? []
  if (tokens.join('') !== line) return false

  const commands = [[]]
  for (const token of tokens) {
    if (/^[|&;\n]/.test(token)) commands.push([])
    else if (token.trim()) commands.at(-1).push(token.replace(/['"]/g, ''))
  }
  return commands.filter((words) => words.length).every(isRead)
}

function isRead([program, ...args]) {
  const known = program === 'git' ? GIT_READS.includes(args[0]) : READS.includes(program)
  return known && !args.some((arg) => WRITING_OPTION.test(arg))
}

const { command } = JSON.parse(readFileSync(0, 'utf8')).tool_input

if (!onlyReads(command.replace(HIDDEN_ERRORS, ''))) {
  console.error(
    `Blocked: the reviewer only reads. Use ${READS.join(', ')}, or git followed by ${GIT_READS.join(', ')}. ` +
      'Leave out redirects, substitutions and comments, and put special characters in single quotes.',
  )
  process.exit(2)
}
