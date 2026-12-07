import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Tightens the Content Security Policy for production builds by removing
 * 'unsafe-inline' from script-src (needed only for Vite's dev HMR preamble).
 */
function strictProductionCspPlugin() {
  return {
    name: 'sonora-strict-prod-csp',
    apply: 'build' as const,
    transformIndexHtml(html: string) {
      return html.replace(
        "script-src 'self' 'unsafe-inline';",
        "script-src 'self';",
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), strictProductionCspPlugin()],
  server: {
    watch: {
      ignored: [
        '**/docs/**',
        '**/public/fonts/**',
        '**/public/textures/**',
        '**/playwright-report/**',
        '**/test-results/**',
      ],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          hls: ['hls.js'],
        },
      },
    },
  },
})
