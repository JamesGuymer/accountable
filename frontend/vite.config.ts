import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The unit tests run in New York time, where reading a plain date as UTC would show the day before.
if (process.env.VITEST) process.env.TZ = 'America/New_York'

const apiPort = process.env.UVICORN_PORT ?? '8000'
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5200)

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Vite allows one server for each cache, and the tests' copy of the app runs beside the real one.
  cacheDir: `node_modules/.vite/${webPort}`,
  server: {
    port: webPort,
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}`, '/auth': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: 'jsdom',
    setupFiles: 'src/setupTests.ts',
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/setupTests.ts', 'src/testTools.tsx', 'src/main.tsx'],
      reporter: ['text'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
        // The total can hide a file that no unit test runs, such as one that every test replaces with a stand-in.
        perFile: { lines: 30 },
      },
    },
  },
})
