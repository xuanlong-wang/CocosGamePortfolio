// Chrome does not load ES modules or fetch() a PDF from file://. Build all
// HTML entries as classic scripts, with no dependency on a server.
import { build } from 'vite'
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pages = ['index.html', 'resume/index.html', ...readdirSync('games')
  .map(slug => 'games/' + slug + '/index.html').filter(path => existsSync(path))]
const dataUrl = (file, type) => 'data:' + type + ';base64,' + readFileSync(file).toString('base64')

for (const page of pages) {
  const first = page === 'index.html'
  await build({
    mode: 'portable',
    define: page === 'resume/index.html' ? {
      'import.meta.env.PORTABLE_RESUME': JSON.stringify(dataUrl('public/resume/wang-xuanlong.pdf', 'application/pdf')),
    } : {},
    logLevel: 'error',
    base: './',
    build: {
      target: 'es2022',
      // The Web Audio decoder can't fetch neighbouring file:// resources.
      assetsInlineLimit: path => path.endsWith('.mp3') ? true : undefined,
      outDir: 'preview',
      emptyOutDir: first,
      copyPublicDir: first,
      modulePreload: false,
      rollupOptions: {
        input: resolve(page),
        output: { format: 'iife', inlineDynamicImports: true },
      },
    },
    plugins: [{
      name: 'local-files',
      enforce: 'pre',
      transformIndexHtml(html) {
        return html.replace(/<script type="module" crossorigin /g, '<script defer ')
          .replace(/<link rel="stylesheet" crossorigin /g, '<link rel="stylesheet" ')
          .replaceAll('href="../../#works"', 'href="../../index.html#works"')
      },
      transform(source, id) {
        // Local file origins cannot request web fonts or fetch adjacent PDFs.
        if (id.endsWith('.css')) {
          return source.replace(/url\((['"]?)\/(images\/[^'")]+\.woff2)\1\)/g,
            (_, quote, path) => 'url("' + dataUrl('public/' + path, 'font/woff2') + '")')
        }
      },
    }],
  })
}
console.log('双击预览版已生成，共 ' + pages.length + ' 页。')

// File origins cannot use download on sibling URLs in Chrome. Keep the PNGs
// out of the page payload and load their bytes only when a poster is selected.
const posterDir = 'preview/images/zombie-cleanup/posters'
for (const name of readdirSync(posterDir).filter(file => file.endsWith('.png'))) {
  const path = resolve(posterDir, name)
  const src = dataUrl(path, 'image/png')
  writeFileSync(path + '.js', `{
    const a = document.createElement('a')
    a.href = '${src}'
    a.download = document.currentScript.dataset.filename
    a.click()
  }`)
}
