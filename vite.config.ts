import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  base: process.env.PAGES_BASE || '/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Wortschatz C1',
        short_name: 'Wortschatz',
        lang: 'de',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#f6f7f3',
        theme_color: '#f6f7f3',
        icons: [192, 512].map((size) => ({
          src: size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
      workbox: { globPatterns: ['**/*.{html,js,css,woff,woff2,png,svg,webmanifest}'] },
    }),
  ],
})
