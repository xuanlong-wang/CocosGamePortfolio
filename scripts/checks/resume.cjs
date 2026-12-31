// Run after building. TEST_ROOT=local exercises the double-click entry offline.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { pathToFileURL } = require('node:url')

const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = root === 'local'
const base = local ? pathToFileURL('preview').href + '/' : root
const entry = local ? 'index.html' : ''
const resume = base + 'resume/' + entry
const source = 'public/resume/wang-xuanlong.pdf'
const pdfURL = base + 'resume/wang-xuanlong.pdf'
const games = ['zombie-cleanup', 'block-skipper', 'twigspan-ants', 'block-isle', 'mobile-match3', 'starpatch-pier']
games.push(...require('./playable-list.cjs').map(([slug]) => slug))
const sizes = [[1512, 784], [390, 844], [320, 568], [844, 390], [768, 1024]]

async function check(browser, width, height) {
  const touch = width < 900
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce'
  })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const at = selector => page.locator(selector)
  const press = selector => touch ? at(selector).tap() : at(selector).click()
  const href = selector => at(selector).evaluate(a => a.href)
  async function ready(number) {
    await page.waitForFunction(n => {
      const view = document.getElementById('pdf-page')
      return view?.getAttribute('aria-busy') === 'false' &&
        view.querySelector('canvas')?.getAttribute('aria-label')?.includes(String(n))
    }, number)
    assert.equal(await at('#page-prev').isDisabled(), number === 1)
    assert.equal(await at('#page-next').isDisabled(), number === 2)
    assert.equal(await at('.resume-notice').isVisible(), false)
  }
  async function layout() {
    const state = await at('#pdf-page').evaluate(view => {
      const sheet = view.querySelector('canvas').getBoundingClientRect()
      const box = view.getBoundingClientRect()
      const css = getComputedStyle(view)
      const left = box.left + view.clientLeft, top = box.top + view.clientTop
      return {
        width: sheet.width, height: sheet.height,
        available: view.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight),
        fits: sheet.top >= top - 1 && sheet.left >= left - 1 &&
          sheet.right <= left + view.clientWidth + 1 && sheet.bottom <= top + view.clientHeight + 1,
        overflow: document.documentElement.scrollWidth - innerWidth,
        scrollable: view.scrollWidth > view.clientWidth
      }
    })
    assert(state.overflow <= 1, 'Horizontal document overflow: ' + JSON.stringify(state))
    assert(state.width > 0 && state.height > 0)
    return state
  }
  try {
    if (local) await page.context().setOffline(true)
    if (!touch) {
      await page.goto(local ? pathToFileURL('index.html').href : root)
      await require('./home.cjs').openPortfolio(page)
      await press('#resume-link')
      await page.waitForURL(resume)
    } else await page.goto(resume)
    await ready(1)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    assert.equal(await href('.resume-open'), 'https://xuanlong-wang.github.io/curriculumvitae/')
    assert.equal(await href('.resume-original'), pdfURL)
    assert.equal(await href('.resume-all'), base + entry + '#works')
    const links = await at('.resume-games a').evaluateAll(items => items.map(a => a.href))
    assert.equal(links.length, 18)
    for (const game of games) assert(links.includes(base + 'games/' + game + '/' + entry), game)
    for (const game of ['parcel-perch', 'curly-yarn']) {
      const shared = base + 'games/' + game + '/' + entry
      assert(links.includes(shared) && links.includes(shared + '#try'))
    }
    assert.equal(await at('#zoom-reset').innerText(), '100%')
    const first = await layout()
    assert(Math.abs(first.width - first.available) <= 2, 'Expected fit width: ' + JSON.stringify(first))

    await press('#page-next')
    await ready(2)
    await press('#page-prev')
    await ready(1)
    await at('#pdf-page').press('ArrowRight')
    await ready(2)
    await at('#pdf-page').press('ArrowLeft')
    await ready(1)

    await press('#zoom-in')
    await ready(1)
    const enlarged = await layout()
    assert.equal(await at('#zoom-reset').innerText(), '125%')
    assert(enlarged.scrollable && Math.abs(enlarged.width - first.width * 1.25) <= 2)
    await press('#zoom-out')
    await ready(1)
    assert.equal((await layout()).width, first.width)
    await press('#zoom-in')
    await ready(1)
    await press('#fit-page')
    await ready(1)
    const fit = await layout()
    assert(fit.fits, 'Sheet clipped by PDF viewport: ' + JSON.stringify(fit))
    // On a single-column page the reader itself may be below the fold.
    await at('#pdf-page canvas').evaluate(el => {
      const header = document.querySelector('.site-header').offsetHeight
      const rect = el.getBoundingClientRect()
      scrollBy({ top: rect.top - header - (innerHeight - header - rect.height) / 2, behavior: 'instant' })
    })
    assert(await at('#pdf-page canvas').evaluate(el => {
      const rect = el.getBoundingClientRect()
      return rect.top >= document.querySelector('.site-header').getBoundingClientRect().bottom - 1 &&
        rect.bottom <= innerHeight + 1 && rect.left >= -1 && rect.right <= innerWidth + 1
    }), 'Whole page not visible on screen')
    await press('#zoom-reset')
    await ready(1)
    assert.equal(await at('#zoom-reset').innerText(), '100%')
    assert.equal((await layout()).width, first.width)

    const event = page.waitForEvent('download')
    await press('.resume-download')
    const download = await event
    assert(readFileSync(await download.path()).equals(readFileSync(source)), 'Downloaded PDF differs from source')
    if (!local && !touch) {
      await page.route(pdfURL, route => route.fulfill({ status: 404, body: '' }), { times: 1 })
      await page.reload()
      await at('#pdf-retry').waitFor()
      assert(await at('.resume-open').isVisible())
      await press('#pdf-retry')
      await ready(1)
      assert(await at('.resume-download').isVisible())
    }
    assert.deepEqual(errors, [])
    console.log('PASS', width + '×' + height, 'resume, links, page controls, zoom, fit and download')
  } catch (error) {
    console.error('FAIL', width + '×' + height, page.url(), errors)
    throw error
  } finally {
    await page.close()
  }
}

;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome', headless: true, args: ['--disable-gpu', '--disable-background-networking']
  })
  try {
    for (const [width, height] of sizes) await check(browser, width, height)
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
