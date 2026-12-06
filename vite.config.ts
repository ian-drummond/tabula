import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { APP_NAME, TAGLINE } from './src/brand.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// The web app manifest is built from src/brand.ts so the installed app's name has one source.
function brandManifest(): Plugin {
  const body = () =>
    JSON.stringify(
      {
        name: APP_NAME,
        short_name: APP_NAME,
        description: TAGLINE,
        start_url: '/',
        display: 'standalone',
        background_color: '#f5f5f7',
        theme_color: '#ffffff',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
        // Long-press (Mac Dock, Android, Chrome) and the share sheet open a capture through /?capture (src/inbound.ts).
        // iPhone ignores both for home-screen web apps; there an iPhone Shortcut does it (docs/product/guide-iphone-shortcut.md).
        shortcuts: [{ name: 'Quick Capture', short_name: 'Capture', url: '/?capture', icons: [{ src: '/icon-192.png', sizes: '192x192' }] }],
        share_target: { action: '/', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
      },
      null,
      2,
    )
  return {
    name: 'brand-manifest',
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json')
        res.end(body())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: body() })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), brandManifest()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __BUILD_ID__: JSON.stringify(Date.now().toString(36)) },
  // only public values: the integration's secret keys have no NEXT_PUBLIC_ prefix
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
})
