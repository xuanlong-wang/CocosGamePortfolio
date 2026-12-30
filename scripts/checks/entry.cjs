// Run against Vite preview, TEST_ROOT=local or a deployed site with a trailing /.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const instrument = require('./audio-meter.cjs')
const { openPortfolio, navigateHome } = require('./home.cjs')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = root === 'local'
const home = local ? pathToFileURL('index.html').href : root
const errors = []
const settled = page => page.waitForFunction(() => !document.documentElement.hasAttribute('data-entry'))
const clips = page => page.evaluate(() => window.clips)

async function visit(browser, width, height, reduced = false, init) {
  const mobile = width < 500
  const page = await browser.newPage({
    viewport:{width,height}, isMobile:mobile, hasTouch:mobile,
    reducedMotion:reduced?'reduce':'no-preference'
  })
  page.setDefaultTimeout(12000)
  if (local) await page.context().setOffline(true)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',r=>{if (r.status() >= 400) errors.push(r.status()+' '+r.url().slice(0,125))})
  await page.addInitScript(instrument)
  if (init) await page.addInitScript(init)
  await page.goto(home,{waitUntil:'domcontentloaded'})
  await page.locator('.sculpture.active').waitFor()
  await page.getByRole('button',{name:'打开作品集'}).waitFor()
  assert.equal(await page.locator('.introduction').isVisible(),false)
  assert.equal(await page.locator('#works').evaluate(node=>node.inert),true)
  assert.deepEqual(await clips(page),[])
  return page
}

async function layout(page, selectors) {
  const issue = await page.evaluate(selectors=>{
    if (document.documentElement.scrollWidth > innerWidth+1) return 'horizontal overflow'
    const boxes = []
    for (const selector of selectors) {
      const box = document.querySelector(selector).getBoundingClientRect()
      if(!box.width || box.top < -1 || box.bottom > innerHeight+1 || box.left < -1 || box.right > innerWidth+1)
        return selector+' is clipped'
      for(const [name,r] of boxes) {
        if (box.top<r.bottom-1 && box.bottom>r.top+1 && box.left<r.right-1 && box.right>r.left+1)
          return selector+' overlaps '+name
      }
      boxes.push([selector,box])
    }
  },selectors)
  assert(!issue, issue)
}

async function sound(page, times = 1) {
  await page.waitForFunction(()=> {
    if (!window.heardEffect || window.music?.context.state!=='running') return false
    const signal = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(signal)
    return signal.some(v=>Math.abs(v)>.0001)
  })
  assert(await page.evaluate(()=>window.inputBeforePlay))
  assert.equal(await page.evaluate(()=>music.loopEnd-music.loopStart),64)
  assert.deepEqual((await clips(page)).sort(),Array(times).fill(1).concat(Array(times).fill('music')))
}

async function replay(page) {
  await page.locator('#return-entry').click()
  await page.waitForFunction(()=>document.documentElement.dataset.entry==='waiting' &&
    !document.getElementById('entrance').inert && window.music.context.state==='suspended')
  await page.keyboard.press('Enter')
  await settled(page)
  await sound(page,2)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'intro-title')
  assert.equal(await page.evaluate(()=>window.position),0)
}

async function test(browser, width, height, method) {
  const reduced = method==='quiet' || method==='key'
  const page = await visit(browser,width,height,reduced)
  try {
    const button=page.locator('#open-portfolio')
    const dock=page.locator('.aud-power')
    const menu=page.locator('.home-menu')
    const canvas=page.locator('.sculpture canvas').first()
    const original = await canvas.elementHandle()
    const {mouse,keyboard}=page
    await layout(page,['.site-mark','.aud-dock','.entry-name','.entry-gate'])
    await mouse.wheel(0,310)
    await page.waitForTimeout(160)
    assert.equal(await page.evaluate(()=>scrollY),0)
    assert.deepEqual(await clips(page),[])
    if (method==='click') {
      await mouse.move(width/2,height*.39)
      await mouse.down()
      await mouse.move(width*.58,height*.44,{steps:5})
      await mouse.up()
      assert.deepEqual(await clips(page),[])
      assert(await button.isVisible())
      await button.click()
      await keyboard.press('Enter')
      assert.equal(await page.locator('html').getAttribute('data-entry'),'opening')
    } else if (method==='touch') {
      await button.tap()
    } else if (method==='pad') {
      await mouse.click(width/2,height*.39)
    } else if (method==='key') {
      await keyboard.press('Enter')
    } else if (method==='quiet') {
      await dock.tap()
      assert.equal(await dock.getAttribute('data-label'),'已静音')
      await page.reload()
      await page.locator('.aud-dock[data-state=muted]').waitFor()
      await openPortfolio(page)
      assert.deepEqual(await clips(page),[])
      assert.equal(await page.evaluate(()=>!!window.meter),false)
      await dock.tap()
      await page.waitForFunction(()=>window.music?.context.state==='running')
      assert.deepEqual(await clips(page),['music'])
      console.log('PASS',width,'muted entry, reload and explicit unmute')
      return
    }
    await settled(page)
    assert(await original.evaluate(node=>node.isConnected),'scene was replaced')
    assert(await button.isHidden())
    assert.equal(await page.locator('#works').evaluate(node=>node.inert),false)
    await layout(page,['.site-mark','.aud-dock',width<=730?'.home-menu':'#home-links',
      '.eyebrow','#intro-title','.role','.cta','#return-entry'])
    await sound(page)
    if (method==='click') await replay(page)
    if (await menu.isVisible()) {
      await menu.click()
      await keyboard.press('Escape')
      assert.equal(await menu.getAttribute('aria-expanded'),'false')
      assert(await button.isHidden())
    }
    await navigateHome(page,'works')
    await page.waitForFunction(()=>location.hash==='#works' &&
      Math.abs(document.getElementById('works').getBoundingClientRect().top-document.querySelector('header').offsetHeight)<2)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('.home-nav').waitFor()
    assert(await button.isHidden())
    assert.equal(await page.locator('#works').evaluate(node=>node.inert),false)
    console.log('PASS',width,height,method,'single activation, navigation and deep link')
  } finally { await page.close() }
}
;(async()=>{
  for (const blocked of [true,false]) {
    const browser = await chromium.launch({headless:true,channel:'chrome',args:[
      '--mute-audio','--disable-webgl','--disable-background-networking',
      '--autoplay-policy='+(blocked?'document-user-activation-required':'no-user-gesture-required')
    ]})
    try {
      if (blocked) {
        await test(browser,1440,800,'click')
        await test(browser,390,844,'touch')
        await test(browser,320,568,'quiet')
        await test(browser,844,390,'key')
      } else {
        await test(browser,1024,600,'pad')
        const page = await visit(browser,768,1024,true,()=> {
          Object.defineProperty(window,'AudioContext',{value:undefined})
        })
        await openPortfolio(page)
        assert(await page.locator('.cta').isVisible())
        assert.equal(await page.locator('.aud-dock').count(),0)
        await page.close()
        console.log('PASS without Web Audio')
      }
    } finally { await browser.close() }
  }
  assert.deepEqual(errors,[])
})().catch(err=>{console.error(err);process.exitCode=1})
