import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        // Supabase is always loaded with the entry, so keep it in its own
        // chunk: under the 500 kB warning limit and cacheable across
        // deploys. Clerk, PostHog, and Recharts need no group: they are
        // lazy-loaded (cloud runtime / analytics / results chart), and
        // grouping them would pull them back into the initial preload.
        codeSplitting: {
          groups: [
            { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    exclude: [...configDefaults.exclude, 'src/lib/*-integration.test.ts'],
  },
})
