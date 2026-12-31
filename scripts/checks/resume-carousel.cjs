// Run after building. TEST_ROOT=local reads the offline double-click version.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = root === 'local'
const base = local ? pathToFileURL('preview').href + '/' : root
const entry = local ? 'index.html' : ''
const resume = base + 'resume/' + entry
const games = ['zombie-cleanup', 'block-skipper', 'twigspan-ants', 'block-isle', 'mobile-match3', 'starpatch-pier']
games.push(...require('./playable-list.cjs').map(([slug]) => slug))
const urls = games.map(game => base + 'games/' + game + '/' + entry)
for (const game of ['parcel-perch', 'curly-yarn']) {
  const shared = base + 'games/' + game + '/' + entry
  urls.push(shared, shared + '#try')
}

// A moving viewport can contain fragments of two additional cards. Hit-test
// the exposed art, including partial cards, rather than counting inert links.
async function snapshot(page) {
  return page.locator('.resume-games').evaluate(async track => {
    await Promise.all([...track.querySelectorAll('img[src]')].map(img => img.decode()))
    const bounds = track.getBoundingClientRect()
    const cards = [...track.querySelectorAll('a')].map(a => {
      const art = a.querySelector('.game-art').getBoundingClientRect()
      const left = Math.max(art.left, bounds.left), right = Math.min(art.right, bounds.right)
      const x = (left + right) / 2, y = art.top + art.height / 2
      if (right - left > 0 && !a.querySelector('img').naturalWidth) throw Error('Broken visible artwork: ' + a.href)
      if (right - left > 4 && !a.contains(document.elementFromPoint(x, y)))
        throw Error('Visible artwork is not clickable: ' + a.href)
      return { href:a.href, left:art.left - bounds.left, width:art.width, exposed:right - left, x, y }
    }).sort((a,b) => a.left - b.left)
    const step = (cards.at(-1).left - cards[0].left) / (cards.length - 1)
    const center = (bounds.left + bounds.right) / 2
    const target = cards.filter(c => c.exposed > c.width * .8)
      .sort((a,b) => Math.abs(a.x - center) - Math.abs(b.x - center))[0]
    if (!target || document.documentElement.scrollWidth > innerWidth + 1) throw Error('Invalid carousel layout')
    return { cards, step, target }
  })
}

async function held(page, before) {
  await page.waitForTimeout(550)
  const after = await snapshot(page)
  for (const card of before.cards) {
    const now = after.cards.find(a => a.href === card.href)
    assert(Math.abs(card.left - now.left) < .6, 'Unexpected movement while paused: ' + card.href)
  }
}

// Track one actual link across a seam, using browser frame time rather than
// host-side screenshot or IPC timing. Bucket short frames to tolerate jank.
async function checkMotion(page, step) {
  const result = await page.locator('.resume-games').evaluate(async (track, stride) => {
    const frame = () => new Promise(requestAnimationFrame)
    const first = track.querySelector('a')
    const loop = stride * track.querySelectorAll('a').length
    const start = await frame()
    let bucket = 0, last = start, x = first.getBoundingClientRect().left
    let total = 0, distance = 0, elapsed = 0, seam = false
    const speeds = []
    while (last - start < 14000 && total < stride + 30) {
      const now = await frame()
      const next = first.getBoundingClientRect().left
      // Long scheduling gaps are capped by the animation to avoid catch-up jumps.
      const dt = Math.min(100, now - last)
      let dx = x - next
      if (dx < -loop / 2) { dx += loop; seam = true }
      if (dx < -.5 || dx > dt * .07 + 2) throw Error('Track jumped by ' + dx + 'px in ' + dt + 'ms')
      total += dx
      distance += dx
      elapsed += dt
      bucket += dt
      if (bucket >= 350) {
        speeds.push(distance * 1000 / bucket)
        bucket = 0
        distance = 0
      }
      last = now
      x = next
      if (now - start > 1100 && total < 1) break
    }
    return { seam, speeds, average:total * 1000 / elapsed }
  }, step)
  assert(result.seam && result.average > 29 && result.average < 43 &&
    result.speeds.every(speed => speed > 22 && speed < 49), 'Expected continuous leftward motion: ' + JSON.stringify(result))
}

// Buttons advance a single card without snapping away the fractional offset.
async function advance(page, before, direction, action) {
  await action()
  await page.waitForFunction(({cards, step, direction}) => {
    const track = document.querySelector('.resume-games')
    const links = [...track.querySelectorAll('a')]
    const origin = track.getBoundingClientRect().left
    const cycle = step * cards.length
    return cards.every(card => {
      const a = links.find(a => a.href === card.href)
      const delta = card.left - (a.getBoundingClientRect().left - origin) - direction * step
      return Math.abs(delta - Math.round(delta / cycle) * cycle) < .6
    })
  }, { ...before, direction })
  await page.waitForFunction(async () => {
    const fixed = document.querySelector('.game-track a')
    const left = fixed.getBoundingClientRect().left
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    return left === fixed.getBoundingClientRect().left
  })
  return snapshot(page)
}

async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width:390, height:844 } : { width:1512, height:784 },
    isMobile:mobile, hasTouch:mobile, reducedMotion:mobile ? 'reduce' : 'no-preference'
  })
  const at = selector => page.locator(selector)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(18000)
  try {
    if (local) await page.context().setOffline(true)
    await page.goto(resume)
    await at('#pdf-page canvas').waitFor()
    await at('.resume-games').scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('.resume-games a:first-child img')?.naturalWidth)
    const first = await at('.resume-games img[src]').count()
    assert(first >= 3 && first < urls.length, 'Load only visible cards and neighbors on entry')
    const start = await snapshot(page)
    assert.deepEqual(start.cards.map(c => c.href).sort(), [...urls].sort())
    if (mobile) {
      await held(page, start)
      const bounds = await at('.resume-games').boundingBox()
      const cdp = await page.context().newCDPSession(page)
      const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', {
        type, touchPoints: x === undefined ? [] : [{ x, y: bounds.y + bounds.height * .35 }]
      })
      const x = bounds.x + bounds.width * .76
      const after = await advance(page, start, 1, async () => {
        await touch('touchStart', x)
        for (let i = 1; i <= 8; i++) {
          await touch('touchMove', x - 15 * i)
          await page.waitForTimeout(20)
        }
        await touch('touchEnd')
      })
      assert.equal(page.url(), resume, 'Swiping followed a link')
      await advance(page, after, -1, () => at('#games-prev').tap())
    } else {
      await at('.resume-games').hover()
      await checkMotion(page, start.step)
      await at('#games-toggle').click()
      const paused = await snapshot(page)
      await at('#page-next').click()
      await at('#zoom-in').click()
      await held(page, paused)
      const seen = new Set()
      let row = paused
      for (let i = 0; i < urls.length; i++) {
        seen.add(row.cards[1].href)
        row = await advance(page, row, 1, () => at('#games-next').click())
      }
      assert.deepEqual([...seen].sort(), [...urls].sort())
      await held(page, paused)
      row = await advance(page, row, -1, () => at('#games-prev').click())
      await at('#games-toggle').click()
      await page.waitForFunction(card => {
        const track = document.querySelector('.resume-games')
        const link = [...track.querySelectorAll('a')].find(a => a.href === card.href)
        return link.getBoundingClientRect().left - track.getBoundingClientRect().left < card.left - 12
      }, row.target)
      await at('.resume-all').press('Tab')
      await page.waitForFunction(() => document.activeElement.matches('.resume-games a:focus-visible'))
      const focused = await snapshot(page)
      await held(page, focused)
      const back = await advance(page, focused, -1, () => page.keyboard.press('ArrowLeft'))
      await advance(page, back, 1, () => page.keyboard.press('ArrowRight'))
      assert.match(await at('#pdf-page canvas').getAttribute('aria-label'), /第 2 页/)
      assert.equal(await at('#zoom-reset').innerText(), '125%')
      await page.mouse.click(2, 2)
    }
    const { target } = await snapshot(page)
    if (mobile) await page.touchscreen.tap(target.x, target.y)
    else await page.mouse.click(target.x, target.y)
    await page.waitForURL(target.href)
    assert.deepEqual(errors, [])
    console.log('PASS', mobile ? 'touch, reduced motion' : 'continuous motion, hover, pause, resume, loop, keyboard, PDF state', 'and game links', root)
  } finally { await page.close() }
}

;(async () => {
  const browser = await chromium.launch({
    channel:'chrome', headless:true, args:['--disable-gpu','--disable-background-networking']
  })
  try {
    await check(browser, false)
    await check(browser, true)
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
