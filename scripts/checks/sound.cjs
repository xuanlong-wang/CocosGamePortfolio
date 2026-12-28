// Use TEST_ROOT=local for the offline build. Browser output is muted, but
// decoding, scheduling and graph levels are measured on real Web Audio nodes.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = root === 'local'
const base = local ? pathToFileURL('preview').href + '/' : root
const entry = local ? 'index.html' : ''
const home = local ? pathToFileURL('index.html').href : base
const parts = process.argv.slice(2)
const run = part => !parts.length || parts.includes(part)
const errors = []

function instrument() {
  window.clips = []
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    start.apply(this, args)
    window.clips.push(this.loop ? 'music' : Math.round(args[1]))
    if (this.loop) {
      window.music = this
      window.position = args[1] - this.loopStart
    }
  }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (...args) {
    if (args[0] instanceof AudioDestinationNode && !window.meter) {
      window.meter = this.context.createAnalyser()
      connect.call(this, window.meter)
    }
    return connect.apply(this, args)
  }
}

async function check(browser, width, part) {
  const mobile = width < 600
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 800 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: part === 'hero' ? 'no-preference' : 'reduce',
  })
  if (local) await page.context().setOffline(true)
  page.setDefaultTimeout(45000)
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0,150)) })
  await page.addInitScript(instrument)
  const at = selector => page.locator(selector).first()
  const wait = ms => page.waitForTimeout(ms)
  const clips = () => page.evaluate(() => window.clips)
  const visit = async url => {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await at('.aud-power').waitFor()
  }
  const click = async selector => {
    const el = at(selector)
    await el.evaluate(e => e.scrollIntoView({ behavior: 'instant', block: 'center' }))
    if (mobile) await el.tap()
    else await el.click()
  }
  const expectSound = async (slot, selector, key) => {
    await wait(90)
    const n = (await clips()).length
    if (key) await at(selector).press(key)
    else await click(selector)
    await wait(100)
    assert.deepEqual((await clips()).slice(n), slot === null ? [] : [slot], selector)
  }
  const checkMusic = async () => {
    await page.waitForFunction(() => window.music?.context.state === 'running')
    assert.equal(await page.evaluate(() => music.loopEnd - music.loopStart), 64)
    assert.equal((await clips()).filter(v => v === 'music').length, 1)
    await page.waitForFunction(() => {
      const signal = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(signal)
      return signal.some(v => Math.abs(v) > .0001)
    })
  }
  const start = async () => {
    assert.deepEqual(await clips(), [])
    if (mobile) await page.touchscreen.tap(3, 204)
    else await page.mouse.click(3, 204)
    await checkMusic()
    await at('.aud-dock[data-state=playing]').waitFor()
  }
  try {
    if (part === 'games') {
      for (const [slug, slot, selector] of [
        ['block-isle', 6, '#gallery .toggles button:last-child'],
        ['mobile-match3', 7, '#arrows [role=button]'],
        ['block-skipper', 8, '#place'],
        ['twigspan-ants', 9, '.browse button:last-child'],
        ['starpatch-pier', 3, '[aria-controls="posters"]'],
        ['zombie-cleanup', 10, '#rail [data-shot]'],
      ]) {
        await visit(base + 'games/' + slug + '/' + entry)
        if (!await page.evaluate(() => !!window.meter)) await start()
        else { await page.mouse.click(3, 204); await checkMusic() }
        assert(await at('header .back svg').evaluate(el => el.getBoundingClientRect().width >= 12), slug)
        await expectSound(slot, selector, slot === 7 ? 'Enter' : undefined)
        console.log('PASS', slug, slot)
      }
      await click('dialog[open] .aud-more')
      await at('#aud-mixer').waitFor()
      await page.keyboard.press('Escape')
      assert(await at('dialog[open]').isVisible())
      await click('dialog[open] .aud-power')
      await page.keyboard.press('Escape')
      await at('header .aud-dock[data-state=muted]').waitFor()
      return
    }
    await visit(home)
    if (part === 'hero') {
      const hero = at('.sculpture.active')
      await hero.waitFor()
      await start()
      const r = await hero.boundingBox()
      await page.mouse.move(r.x + r.width * .5, r.y + r.height * .5)
      await page.mouse.down()
      await page.mouse.move(r.x + r.width * .65, r.y + r.height * .55, { steps: 4 })
      await page.mouse.up()
      await wait(300)
      assert.deepEqual(await clips(), ['music', 1])
      console.log('PASS glass 3D drag')
      return
    }
    await page.mouse.wheel(0, 70)
    await wait(300)
    assert.equal(await page.evaluate(() => !!window.meter), false)
    await start()
    await page.mouse.wheel(0, -70)
    await wait(250)
    assert.deepEqual(await clips(), ['music'])
    await expectSound(0, 'a.cta')
    await expectSound(2, '[data-turn="1"]')
    await expectSound(3, '[data-collection="1"]')
    await expectSound(4, '#wx-project')
    await expectSound(5, '#wx-project')
    console.log('PASS', width, 'first click, music signal, navigation and gallery')
    for (const [i, slot] of [8, 7, 9, 6, 10].entries()) {
      await click('[data-demo="' + i + '"]')
      await expectSound(slot, '#wx-action')
    }
    await click('[data-demo="5"]')
    await expectSound(1, '#wx-star-group')
    await expectSound(10, '#wx-star-group')
    await expectSound(1, '[data-upgrade="freeze"]')
    console.log('PASS', width, 'six game demos')
    await click('.aud-more')
    assert(await at('#aud-mixer').evaluate(el => {
      const r = el.getBoundingClientRect()
      return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    }))
    await at('#aud-music').press('ArrowRight')
    assert.equal(await at('#aud-music').inputValue(), '45')
    await click('[aria-label="静音交互音效"]')
    await expectSound(null, '[data-page=works]')
    await click('.aud-more')
    await expectSound(3, '[aria-label="恢复交互音效"]')
    await click('.aud-power')
    await page.waitForFunction(() => music.context.state === 'suspended')
    await expectSound(null, '[data-page=home]')
    // Hold the header image so that resume controls can be used before the
    // first pageshow event. Finishing a slow image must never restart music.
    let release
    if (base.startsWith('http://127.0.0.1:')) {
      const pending = new Promise(resolve => { release = resolve })
      await page.route('**/mark.svg', async route => {
        await pending
        await route.continue()
      }, { times: 1 })
    }
    await visit(base + 'resume/' + entry)
    await at('.aud-dock[data-state=muted]').waitFor()
    assert.equal(await at('#aud-music').inputValue(), '45')
    await expectSound(null, '#games-next')
    await click('.aud-power')
    await checkMusic()
    if (release) {
      const loading = await page.evaluate(() => document.readyState)
      release()
      assert.equal(loading, 'interactive')
    }
    await page.waitForLoadState('load')
    await wait(160)
    assert.deepEqual(await clips(), ['music'], 'music restarted when images loaded')
    await expectSound(2, '#games-prev')
    await expectSound(null, '#page-next')
    await expectSound(null, '#zoom-in')
    await click('[data-page=home]')
    await at('.home-nav').waitFor()
    await checkMusic()
    assert(await page.evaluate(() => window.position > 0))
    console.log('PASS', width, 'mixer, mute, PDF and continuity')
  } catch (e) {
    console.error('Failure at', page.url(), await clips().catch(() => []), errors)
    throw e
  } finally { await page.close() }
}

;(async () => {
  const launch = (...flags) => chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disable-background-networking', '--mute-audio', ...flags] })
  if (run('desktop') || run('mobile') || run('games')) {
    const browser = await launch('--disable-gpu')
    try {
      if (run('desktop')) await check(browser, 1440, 'desktop')
      if (run('mobile')) await check(browser, 390, 'mobile')
      if (run('games')) await check(browser, 390, 'games')
    } finally { await browser.close() }
  }
  if (run('hero')) {
    const browser = await launch('--enable-unsafe-swiftshader', '--use-angle=swiftshader')
    try { await check(browser, 1200, 'hero') } finally { await browser.close() }
  }
  assert.deepEqual(errors, [])
})().catch(err => { console.error(err); process.exitCode = 1 })
