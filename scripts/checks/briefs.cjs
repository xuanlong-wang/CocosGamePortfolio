// Run after building. TEST_ROOT=local checks the offline double-click entry.
const { chromium } = require('playwright')
const { navigateHome } = require('./home.cjs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const games = [
  ['block-isle', 'CocosBlockIsleSolitaire'],
  ['mobile-match3', 'MobileMatch3'],
  ['block-skipper', 'BlockSkipper'],
  ['twigspan-ants', 'twigspan-ants'],
  ['zombie-cleanup', 'ZombieCleanupPlan'],
  ['starpatch-pier', 'starpatch-pier'],
  ...require('./playable-list.cjs').map(([slug]) => [slug,slug]),
]

async function check(browser, width, height) {
  const mobile = width < 700
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(9500)
  const at = selector => page.locator(selector)
  async function click(selector) {
    const item = at(selector)
    await item.evaluate(el => el.scrollIntoView({ behavior:'instant', block:'center' }))
    await item.click()
  }
  try {
    if (root === 'local') await page.context().setOffline(true)
    await page.goto((root === 'local' ? pathToFileURL('index.html').href : root) + '#works')
    await at('[data-work][aria-pressed=true]').waitFor()
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const tabs = at('#wx-work-brief [data-scene]')
    const image = at('#wx-scene-picture')
    const description = at('#wx-scene-desc')
    for (const [index, [slug, demo]] of games.entries()) {
      const layout = (index + Number(mobile)) % 2
      const tile = '[data-work="' + slug + '"]'
      const title = await at(tile).getAttribute('aria-label')
      await click('[data-layout="' + layout + '"]')
      // Distant icons are intentionally hidden until they reach the front arc.
      if (!layout) {
        for (let n=0; n<games.length && !(await at(tile).isVisible() && await at(tile).isEnabled()); n++)
          await click('[data-turn="-1"]')
      }
      await click(tile)
      assert.equal(await at(tile).getAttribute('aria-pressed'), 'true', slug)
      // Grid selection can open the panel before the image has an intrinsic width.
      const toggle = at('#wx-project')
      if (await toggle.getAttribute('aria-expanded') === 'true') await click('#wx-project')
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false', slug)
      await click('#wx-project')
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true', slug)
      await image.waitFor()
      assert.equal(await tabs.count(), 4, slug)
      assert.match(await tabs.last().innerText(), /海报/)
      assert.equal(await at('.wx-preview').getAttribute('href'), 'https://xuanlong-wang.github.io/' + demo + '/')
      const paths = new Set(), captions = new Set()
      for (let i = 0; i < 4; i++) {
        await tabs.nth(i).click()
        assert.deepEqual(await tabs.evaluateAll(items => items.map(el => el.getAttribute('aria-pressed'))),
          [0,1,2,3].map(n => String(i === n)), slug + ' tab ' + i)
        const path = await image.evaluate(async el => {
          await el.decode()
          return new URL(el.currentSrc).pathname
        })
        assert(path.includes('/images/' + slug + '/'), path)
        paths.add(path)
        const caption = (await description.innerText()).trim()
        assert(caption, slug + ' missing caption')
        captions.add(caption)
        assert(await page.evaluate(mobile => {
          if (document.documentElement.scrollWidth > innerWidth + 1) return false
          const top = document.querySelector('.home-nav').getBoundingClientRect().bottom
          return [...document.querySelectorAll('#wx-scene-picture,#wx-work-brief [data-scene]')].every(el => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= innerWidth + 1 &&
              (!mobile || (r.top >= top - 1 && r.bottom <= innerHeight + 1))
          })
        }, mobile), slug + ' image or tabs clipped at ' + width + ', tab ' + i)
      }
      assert.equal(paths.size, 4, slug + ' duplicate image')
      assert.equal(captions.size, 4, slug + ' duplicate caption')
      const poster = await image.getAttribute('src')
      await click('#wx-official')
      await page.waitForURL(url => url.pathname.includes('/games/' + slug + '/'))
      await page.goBack({ waitUntil:'load' })
      await image.waitFor()
      assert.equal(await at(tile).getAttribute('aria-pressed'), 'true')
      assert.equal(await tabs.last().getAttribute('aria-pressed'), 'true')
      assert.equal(await image.getAttribute('src'), poster)
      await click('#wx-to-example')
      await page.waitForFunction(name => location.hash === '#lab' &&
        document.querySelector('#wx-game-name').textContent.startsWith(name), title)
      await navigateHome(page, 'works')
      await click('#wx-project')
      console.log('PASS', width, slug, layout ? 'grid' : 'ring', 'scenes, links, back, lab')
    }
    assert.deepEqual(errors, [])
  } finally { await page.close() }
}

;(async () => {
  const browser = await chromium.launch({ channel:'chrome', headless:true,
    args:['--disable-gpu','--disable-background-networking'] })
  try {
    await check(browser, 1440, 800)
    await check(browser, 390, 844)
  } finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 })
