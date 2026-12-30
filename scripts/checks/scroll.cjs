// Run after building. TEST_ROOT=local tests the offline double-click entry.
const { chromium } = require('playwright')
const { openPortfolio, navigateHome } = require('./home.cjs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'

async function check(browser, width, height) {
  const mobile = width < 700
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference'
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(6000)
  try {
    await page.addInitScript(() => {
      window.entrances = []
      document.addEventListener('animationstart', e => {
        if (e.animationName !== 'portfolio-enter') return
        const effect = e.target.getAnimations().find(a => a.animationName === e.animationName)?.effect
        const frames = effect?.getKeyframes()
        window.entrances.push({
          node:e.target,
          delay:effect?.getTiming().delay,
          fades:frames?.[0].opacity === '0' && frames.at(-1).opacity === '1',
          lifts:frames?.[0].translate !== frames?.at(-1).translate
        })
      })
    })
    if (root === 'local') await page.context().setOffline(true)
    await page.goto(root === 'local' ? pathToFileURL('index.html').href : root)
    await openPortfolio(page)
    await page.locator('#works [data-work][aria-pressed=true]').waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      for (const type of ['wheel', 'touchmove', 'keydown']) {
        window.addEventListener(type, e => {
          if (e.defaultPrevented) throw Error('Intercepted ' + type)
        }, { passive: true })
      }
    })
    const y = () => page.evaluate(() => scrollY)
    async function wheel(dy) {
      const expected = await y() + dy
      await page.mouse.move(width / 4, height / 2)
      await page.mouse.wheel(0, dy)
      await page.waitForTimeout(650) // Allow any rebound or page turn to finish.
      assert(Math.abs(await y() - expected) < 2, 'Wheel did not stop at ' + expected)
    }
    await wheel(32)
    await wheel(120)
    await wheel(-90)
    const before = await y()
    if (mobile) {
      const cdp = await page.context().newCDPSession(page)
      const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', {
        type, touchPoints: y ? [{ x: 40, y }] : []
      })
      await touch('touchStart', 540)
      for (let y = 525; y >= 420; y -= 15) await touch('touchMove', y)
      await page.waitForTimeout(180) // Release at rest to avoid a fling.
      await touch('touchEnd')
    } else {
      await page.keyboard.press('ArrowDown')
    }
    await page.waitForTimeout(650)
    const moved = await y() - before
    assert(moved > 0 && moved < 180, 'Expected a short native scroll, got ' + moved)

    // Check the live animations, including their order and final layout, without
    // prescribing a specific scroll speed or requiring a particular frame rate.
    await page.mouse.move(0, 0)
    await page.evaluate(async () => {
      const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
      const frame = () => new Promise(requestAnimationFrame)
      const nth = s => document.querySelector(s)
      const inspect = selector => {
        const node = nth(selector)
        const events = window.entrances.filter(e => e.node === node)
        if (events.length !== 1 || !events[0].fades || !events[0].lifts)
          throw Error('Expected one fade and lift on ' + selector + ', found ' + JSON.stringify(events))
        if (getComputedStyle(node).opacity !== '1' || getComputedStyle(node).translate !== 'none')
          throw Error('Did not settle on ' + selector)
        return events[0].delay
      }
      if (nth('.page-edges, .flight-passage')) throw Error('Scroll overlay present')
      const nameDelay = inspect('#intro-title')
      if (nameDelay >= inspect('.introduction .role')) throw Error('Name must precede role')
      if (!nth('.wx-topic').classList.contains('reveal-wait')) throw Error('Revealed before viewport')
      const targets = ['.wx-orbit', '#series .wx-heading', '#lab .wx-sample',
        '#platform .wx-devices:not([hidden])', '.vc-lead h2', '#vc-case .vc-example',
        '.vc-monitor', '#contact .wx-title']
      for (const selector of targets) {
        const node = nth(selector)
        const before = node.getBoundingClientRect().top + scrollY
        node.scrollIntoView({ behavior: 'instant', block: 'center' })
        await frame()
        await frame()
        // Wait for the observed entrance, including its stagger. Keep a
        // deadline so a missing or stuck animation still fails the check.
        const deadline = performance.now() + 2400
        const group = selector === '#series .wx-heading'
          ? [node,nth('[data-topic="0"]'),nth('[data-topic="1"]')] : [node]
        while (group.some(el => el.matches('.reveal-wait, .reveal-in')) && performance.now() < deadline) await frame()
        inspect(selector)
        if (Math.abs(node.getBoundingClientRect().top + scrollY - before) > 2)
          throw Error('Layout moved after entrance on ' + selector)
        if (selector === '#series .wx-heading' && inspect('[data-topic="0"]') >= inspect('[data-topic="1"]'))
          throw Error('Cards not staggered')
      }
      if (window.entrances.some(e => e.node.closest('.home-nav, .sculpture'))) throw Error('Navigation or model animated')
      for (const selector of [...targets].reverse().concat(['#intro-title', '.introduction .role'])) {
        nth(selector).scrollIntoView({ behavior:'instant', block:'center' })
        await frame()
        await frame()
        inspect(selector)
      }
      await delay(520)
      for (const selector of targets) inspect(selector)
    })

    async function navigate(id) {
      await navigateHome(page, id)
      await page.waitForFunction(id => {
        const header = document.querySelector('.home-nav')
        const top = document.getElementById(id).getBoundingClientRect().top
        const remaining = document.scrollingElement.scrollHeight - innerHeight - scrollY
        return location.hash === '#' + id && header.querySelector('[aria-current]').dataset.page === id &&
          Math.min(Math.abs(top - header.offsetHeight), Math.abs(remaining)) < 2
      }, id)
    }
    await navigate('lab')
    const explain = page.locator('#wx-explain')
    const labHeight = () => page.locator('#lab').evaluate(el => el.offsetHeight)
    const closed = await labHeight()
    await explain.click()
    assert.equal(await explain.getAttribute('aria-expanded'), 'true')
    assert(await labHeight() > closed)
    await navigate('platform')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => !document.querySelector('.reveal-wait, .reveal-in'))
    await navigate('lab')
    await explain.click()
    assert.equal(await labHeight(), closed)
    await navigate('works')
    await wheel(32)
    await navigate('contact')
    assert(await page.locator('#resume-link').isVisible())
    await page.reload()
    await page.locator('#works [data-work][aria-pressed=true]').waitFor()
    assert(await page.evaluate(() => window.entrances.length === 0 &&
      !document.querySelector('.reveal-wait') && getComputedStyle(document.querySelector('#intro-title')).opacity === '1'))
    assert.deepEqual(errors, [])
    console.log('PASS', width + '×' + height, 'native scroll, one-shot staggered entrances, navigation, panel, reduced motion')
  } finally {
    await page.close()
  }
}

;(async () => {
  const browser = await chromium.launch({
    headless: true, channel: 'chrome', args: ['--disable-background-networking', '--disable-webgl']
  })
  try {
    await check(browser, 1440, 800)
    await check(browser, 390, 844)
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exitCode = 1 })
