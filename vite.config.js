import fs from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import prerender from '@prerenderer/rollup-plugin'

export default defineConfig(async () => {
  // Hosted build images (Vercel, Netlify, etc.) often lack the system shared
  // libraries (libnspr4.so, etc.) that Puppeteer's bundled Chrome needs. Use
  // @sparticuz/chromium, a self-contained Chromium for serverless, and point
  // Puppeteer at it. Locally we fall back to Puppeteer's own Chrome.
  const isHostedBuild = Boolean(process.env.VERCEL || process.env.NETLIFY)
  let launchOptions = {
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
    ],
  }
  if (isHostedBuild) {
    const { default: chromium } = await import('@sparticuz/chromium')
    launchOptions = {
      args: [...chromium.args, '--disable-dev-shm-usage'],
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    }
  }

  return {
    // The editor is a separate page, so its code is not loaded by site visitors.
    build: { rollupOptions: { input: { main: 'index.html', admin: 'admin-biorost/index.html' } } },
    plugins: [
      {
        // index.html preloads the main photo, which the editor can replace.
        name: 'hero-preload',
        // 'pre': the placeholder must be gone before Vite reads the URL.
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => {
            const json = (file) => JSON.parse(fs.readFileSync(`src/content/${file}.json`, 'utf8'))
            const { hero } = json('images')
            const link = (href, media) =>
              `<link rel="preload" as="image" href="${href}" media="${media}" fetchpriority="high" />`
            return html.replace(
              '<!--HERO_PRELOAD-->',
              link(json('small')[hero] || hero, '(max-width: 700px)') + link(hero, '(min-width: 701px)'),
            )
          },
        },
      },
      {
        // The editor reads this to tell whether a published change is online.
        name: 'site-version',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'version.json',
            source: JSON.stringify({ commit: process.env.COMMIT_REF || null }),
          })
        },
      },
      vue(),
      vuetify({ autoImport: true }),
      // Prerender the SPA to static HTML at build time so crawlers and AI
      // engines (which often don't execute JS) get fully-rendered content.
      // Runs only on `vite build`; dev/preview are unaffected.
      // Skip in CI if SKIP_PRERENDER=1 (e.g. fast preview builds).
      ...(process.env.SKIP_PRERENDER !== '1'
        ? [
            prerender({
              routes: ['/', '/products', '/maps', '/about', '/news', '/contacts'],
              renderer: '@prerenderer/renderer-puppeteer',
              rendererOptions: {
                // Lazy route chunks load after mount; give them time.
                // renderAfterTime is more reliable than element-exists on slow CI.
                renderAfterTime: 5000,
                timeout: 30000,
                headless: true,
                launchOptions,
              },
            }),
          ]
        : []),
    ],
  }
})
