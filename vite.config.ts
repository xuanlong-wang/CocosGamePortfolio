import { defineConfig } from 'vite'
import { readdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const gamePages = existsSync('games')
  ? readdirSync('games').map(slug => 'games/' + slug + '/index.html').filter(path => existsSync(path))
  : []

export default defineConfig(({ mode }) => ({
  base: process.env.SITE_BASE || '/',
  plugins: [{
    name: 'local-preview-entry',
    // Only the dev server and the builds should load the TypeScript entry.
    // A double-clicked source page must never request modules from file:///.
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes('data-vite-src')) return html
        const page = html.replace('data-vite-src=', 'src=').replaceAll('./public/', '/')
        return mode === 'portable'
          ? page.replace(/<script data-local>[\s\S]*?<\/script>/, '')
          : page.replace("'./preview/index.html'", "'../preview/index.html'")
      },
    },
  }],
  build: mode === 'portable' ? {} : {
    target: 'es2022',
    rollupOptions: {
      input: ['index.html', 'resume/index.html', ...gamePages].map(file => resolve(file)),
    },
  },
}))
