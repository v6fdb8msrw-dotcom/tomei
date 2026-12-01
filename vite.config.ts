import react from '@vitejs/plugin-react'
import { createServer, defineConfig } from 'vite'
import { BRAND } from './src/config/brand.ts'

// Webseite: echte Adressen unter /tomei/ (GitHub Pages). Claude-App: relative Pfade und #-Adressen.
// Titel und Beschreibung der index.html kommen aus der zentralen Branding-Datei.
export default defineConfig({
  base: process.env.ARTIFACT ? './' : '/tomei/',
  define: { __HASH_ROUTER__: JSON.stringify(!!process.env.ARTIFACT) },
  plugins: [
    react(),
    {
      name: 'brand-html',
      transformIndexHtml: (html) =>
        html.replaceAll('%BRAND_NAME%', BRAND.name).replaceAll('%BRAND_CLAIM%', BRAND.claim).replaceAll('%BRAND_DESC%', BRAND.description.de),
    },
    {
      // eigene Seite je Modell, Straße und Bereich (nur Webseite, nicht Claude-App)
      name: 'seo-pages',
      apply: 'build',
      async closeBundle() {
        if (process.env.ARTIFACT) return
        // Daten (TS, JSON) über Vites eigenen Lader, damit sie genau wie in der App gelesen werden
        const vs = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', define: { __HASH_ROUTER__: 'false' } })
        try {
          const m = (await vs.ssrLoadModule('/tools/seo-pages.ts')) as { writeSeoPages: (out: string, base: string) => number }
          console.log(`Seiten für Suchmaschinen: ${m.writeSeoPages('dist', '/tomei/')}`)
        } finally {
          await vs.close()
        }
      },
    },
  ],
  server: { port: 5193 },
  // Fassung für das Claude-Artifact: eine JS-Datei mit festen Namen (siehe tools/build-artifact.mjs)
  ...(process.env.ARTIFACT
    ? { build: { outDir: 'artifact-build', copyPublicDir: false, rolldownOptions: { output: { codeSplitting: false, entryFileNames: 'assets/app.js', assetFileNames: 'assets/[name][extname]' } } } }
    : {}),
})
