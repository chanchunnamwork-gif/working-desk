import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { SITE } from './src/config/site.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string
}

// 由 src/config/site.ts 產生網頁標題和「加入主畫面」設定（manifest）
function siteMeta(): Plugin {
  return {
    name: 'site-meta',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replaceAll('%SITE_NAME%', SITE.name).replaceAll('%THEME_COLOR%', SITE.themeColor),
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: JSON.stringify(
          {
            name: SITE.name,
            short_name: SITE.name,
            lang: 'zh-Hant-HK',
            start_url: './',
            scope: './',
            display: 'standalone',
            background_color: SITE.backgroundColor,
            theme_color: SITE.themeColor,
            icons: [
              { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
          null,
          2,
        ),
      })
    },
  }
}

// 網站放在 GitHub Pages：https://chanchunnamwork-gif.github.io/working-desk/
export default defineConfig({
  base: '/working-desk/',
  plugins: [react(), siteMeta()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
})
