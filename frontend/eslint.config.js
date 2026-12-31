import { resolve } from 'node:path'
import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y-x'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, includeIgnoreFile } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  // Whatever git ignores is made by a tool, and may come and go while this runs.
  includeIgnoreFile(resolve(import.meta.dirname, '../.gitignore'), { gitignoreResolution: true }),
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  jsxA11y.configs.recommended,
  { rules: { complexity: ['error', 15] } },
)
