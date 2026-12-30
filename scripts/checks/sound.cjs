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
  // A later DevTools evaluation may itself mark the document as activated.
  // Record actual user inputs before the first source is scheduled.
  window.inputBeforePlay = false
  for (const type of ['pointerdown','pointerup','touchend','click','keydown']) {
    addEventListener(type, event=>{
      if (event.isTrusted && !window.clips.length) window.inputBeforePlay = true
    },true)
  }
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
    if (args[0] instanceof AudioDestinationNode) {
      const analyser = this.context.createAnalyser()
      connect.call(this, analyser)
      if (!window.meter) window.meter = analyser
      else {
        analyser.fftSize = 16384
        const signal = new Float32Array(analyser.fftSize)
        const scan = setInterval(() => {
          analyser.getFloatTimeDomainData(signal)
          if (signal.some(v => Math.abs(v) > .0001)) {
            window.heardEffect = true
            clearInterval(scan)
          }
        }, 50)
      }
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
  const checkEntry = async () => {
    await checkMusic()
    await at('.aud-dock[data-state=playing]').waitFor()
    await page.waitForFunction(() => window.heardEffect)
    assert.deepEqual((await clips()).sort(), [1,'music'])
    assert.equal(await page.evaluate(()=>window.inputBeforePlay), false)
  }
  try {
    if (part.startsWith('blocked-')) {
      await visit(home)
      await wait(500)
      await at('.aud-dock[data-state=ready]').waitFor({timeout:5000})
      assert.deepEqual(await clips(), [])
      if (part === 'blocked-key') await page.keyboard.press('a')
      if (part === 'blocked-click') await page.mouse.click(3,204)
      if (part === 'blocked-touch') await page.touchscreen.tap(3,204)
      if (part === 'blocked-power') await at('.aud-power').click()
      if (part === 'blocked-link') await at('a.cta').click({delay:75})
      await checkMusic()
      await at('.aud-dock[data-state=playing]').waitFor()
      await page.waitForFunction(()=>window.heardEffect)
      assert.equal(await page.evaluate(()=>window.inputBeforePlay),true)
      const expected = [part === 'blocked-link' ? 0 : 1, 'music']
      assert.deepEqual((await clips()).sort(), expected)
      await page.mouse.click(3,204)
      await page.keyboard.press('b')
      await wait(160)
      assert.deepEqual((await clips()).sort(), expected)
      console.log('PASS',width,part,'first gesture, no duplicate loop or cue')
      return
    }
    if (part === 'muted' || part === 'music-only' || part === 'effects-only') {
      const prefs = { muted:part==='muted', music:part==='effects-only'?0:44, effects:part==='music-only'?0:70 }
      await page.addInitScript(levels=>localStorage.setItem('portfolio.sound.v1',JSON.stringify(levels)),prefs)
      await visit(home)
      if (prefs.muted) {
        await at('.aud-dock[data-state=muted]').waitFor()
        await page.mouse.click(3,204)
        await page.keyboard.press('a')
        await wait(200)
        assert.equal(await page.evaluate(()=>!!window.meter),false)
        assert.deepEqual(await clips(),[])
        await at('.aud-power').click()
      }
      if (prefs.music) await checkMusic()
      else await page.waitForFunction(()=>window.heardEffect)
      await wait(200)
      assert.deepEqual(await clips(),prefs.music?['music']:[1])
      console.log('PASS',part,'saved sound preferences')
      return
    }
    if (part === 'delayed') {
      let release
      const pending = new Promise(resolve => { release = resolve })
      const request = page.waitForRequest('**/interface-*.mp3')
      await page.route('**/interface-*.mp3', async route => {
        await pending
        await route.continue()
      }, { times: 1 })
      await visit(home)
      await request
      await checkMusic()
      await click('.aud-power')
      await page.waitForFunction(() => music.context.state === 'suspended')
      const response = page.waitForResponse('**/interface-*.mp3')
      release()
      await (await response).finished()
      await wait(200)
      assert.deepEqual(await clips(), ['music'])
      await click('.aud-power')
      await checkMusic()
      await wait(200)
      assert.deepEqual(await clips(), ['music'], 'opening cue replayed after mute')
      await expectSound(0, 'a.cta')
      console.log('PASS mute before effects download, no delayed chime')
      return
    }
    if (part === 'ads') {
      const ads = ['pin-rescue','gate-rush','zombie-survival','screw-workshop',
        'bloom-defense','parking-jam','star-blocks','island-builder']
      for (const slug of ads) {
        await visit(base + 'games/playable-' + slug + '/' + entry)
        if (slug === ads[0]) await checkEntry()
        else {
          await checkMusic()
          assert.deepEqual(await clips(), ['music'], 'repeated entry sound at ' + slug)
        }
        await expectSound(4, '[data-dialog="qr"]')
        await expectSound(5, 'dialog[open] .close')
      }
      console.log('PASS eight playable ads, entry, continuity and QR dialog cues')
      return
    }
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
        if (slug==='block-isle') await checkEntry()
        else {
          await checkMusic()
          assert.deepEqual(await clips(), ['music'], 'repeated entry sound at '+slug)
        }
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
      await checkEntry()
      const r = await hero.boundingBox()
      await page.mouse.move(r.x + r.width * .5, r.y + r.height * .5)
      await page.mouse.down()
      await page.mouse.move(r.x + r.width * .65, r.y + r.height * .55, { steps: 4 })
      await page.mouse.up()
      await wait(300)
      assert.deepEqual((await clips()).sort(), [1, 1, 'music'])
      console.log('PASS glass 3D drag')
      return
    }
    await checkEntry()
    await page.mouse.wheel(0, 70)
    await wait(300)
    await page.mouse.wheel(0, -70)
    await wait(250)
    assert.deepEqual((await clips()).sort(), [1,'music'])
    await expectSound(0, 'a.cta')
    await expectSound(2, '[data-turn="1"]')
    await expectSound(3, '[data-collection="1"]')
    await expectSound(4, '#wx-project')
    await expectSound(5, '#wx-project')
    console.log('PASS', width, 'autoplay, entry signal, navigation and gallery')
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
    args: ['--disable-background-networking', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...flags] })
  if (run('desktop') || run('mobile') || run('games') || run('ads') || run('preferences') || run('delayed')) {
    const browser = await launch('--disable-gpu')
    try {
      if (run('desktop')) await check(browser, 1440, 'desktop')
      if (run('mobile')) await check(browser, 390, 'mobile')
      if (run('games')) await check(browser, 390, 'games')
      if (run('ads')) await check(browser, 390, 'ads')
      if (run('delayed') && base.startsWith('http://127.0.0.1:')) await check(browser, 1440, 'delayed')
      if (run('preferences')) {
        for (const part of ['muted','music-only','effects-only']) await check(browser,1440,part)
      }
    } finally { await browser.close() }
  }
  if (run('hero')) {
    const browser = await launch('--enable-unsafe-swiftshader', '--use-angle=swiftshader')
    try { await check(browser, 1200, 'hero') } finally { await browser.close() }
  }
  if (run('blocked')) {
    const browser = await chromium.launch({channel:'chrome',headless:true,
      args:['--disable-background-networking','--disable-gpu','--mute-audio','--autoplay-policy=document-user-activation-required']})
    try {
      for (const part of ['click','touch','key','power','link']) {
        await check(browser,part==='touch'?390:1440,'blocked-'+part)
      }
    } finally { await browser.close() }
  }
  assert.deepEqual(errors, [])
})().catch(err => { console.error(err); process.exitCode = 1 })
