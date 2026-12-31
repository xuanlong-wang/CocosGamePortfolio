// Run against the built site, TEST_ROOT=local, or a deployed Pages URL.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const url = root === 'local' ? pathToFileURL('index.html').href : root

async function check(browser, width, height) {
  const mobile = width < 700
  const page = await browser.newPage({ viewport:{width,height}, isMobile:mobile, hasTouch:mobile })
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  const at = selector=>page.locator(selector)
  const click = selector=>mobile ? at(selector).tap() : at(selector).click()
  const stage = at('#wx-gallery')
  const selected = at('[data-work][aria-pressed=true]')
  const position = ()=>stage.evaluate(node=>[...node.querySelectorAll('[data-work]')].map(b=>b.style.transform))
  async function motion(moving) {
    await page.waitForTimeout(150)
    const before = await position()
    await page.waitForTimeout(330)
    if (moving) assert.notDeepEqual(await position(),before,'ring stopped')
    else assert.deepEqual(await position(),before,'unexpected motion')
  }
  // Measure the centre of each transformed button, not its perspective bounds.
  async function arc() {
    const samples = await stage.evaluate(node=>{
      const track = node.getBoundingClientRect()
      const css = getComputedStyle(node)
      const prop = key=>parseFloat(css.getPropertyValue('--orbit-'+key))/100
      return [...node.querySelectorAll('[data-work]:not([hidden])')].map(b=>{
        const style = getComputedStyle(b)
        const matrix = new DOMMatrix(b.style.transform)
        const x = (matrix.m41+parseFloat(style.width)/2)/track.width
        const y = (matrix.m42+parseFloat(style.height)/2)/track.height
        const radial = ((x-.5)/prop('rx'))**2+((y-prop('cy'))/prop('ry'))**2
        return { radial, alpha:Number(b.style.opacity), blur:b.style.filter.includes('blur') }
      })
    })
    assert(samples.length >= 5 && samples.length <= (mobile ? 6 : 7))
    assert(samples.every(({radial})=>Math.abs(radial-1)<.003),'a card missed the ellipse')
    assert(samples.some(p=>p.blur && p.alpha<.95),'no feathered edge')
    assert(samples.some(p=>!p.blur && p.alpha>.97),'no clear foreground')
  }
  try {
    if (root==='local') await page.context().setOffline(true)
    await page.goto(url+'#works')
    await selected.waitFor()
    await motion(true)
    await arc()
    await click('#wx-playback')
    await motion(false)
    await arc()
    await click('[data-collection="4"]')
    assert.equal(await at('[data-work]').count(),10)
    await click('[data-turn="-1"]')
    await page.waitForFunction(()=>document.querySelector('[data-work][aria-pressed=true]')?.dataset.work==='playable-curly-yarn')
    await page.waitForTimeout(600)
    await motion(false)
    await click('#wx-playback')
    await page.waitForFunction(()=>document.querySelector('[data-work][aria-pressed=true]')?.dataset.work==='playable-pin-rescue')
    assert.equal(await at('.wx-switchtitle strong').textContent(),'熔洞救援')
    assert.equal(await at('.wx-preview').getAttribute('href'),'https://xuanlong-wang.github.io/playable-pin-rescue/')
    assert.equal(await at('.wx-index span').first().textContent(),'01')
    await click('#wx-project')
    await at('#wx-work-brief').waitFor()
    await page.waitForTimeout(700)
    await stage.scrollIntoViewIfNeeded()
    await motion(false)
    assert.equal(await at('#wx-work-title').textContent(),'熔洞救援')
    await click('#wx-project')
    await stage.scrollIntoViewIfNeeded()
    await page.waitForTimeout(550)
    await motion(true)
    await click('.wx-filter')
    await motion(false)
    await click('.wx-filter')
    await click('[data-layout="1"]')
    assert(await at('#wx-playback').isHidden())
    assert.equal(await at('[data-work]:visible').count(),10)
    await motion(false)
    await click('[data-layout="0"]')
    await stage.scrollIntoViewIfNeeded()
    await motion(true)
    await page.evaluate(()=>document.querySelector('#contact').scrollIntoView({behavior:'instant'}))
    await motion(false)
    await page.evaluate(()=>document.querySelector('#works').scrollIntoView({behavior:'instant'}))
    await motion(true)
    await page.emulateMedia({reducedMotion:'reduce'})
    await motion(false)
    assert.equal(await at('#wx-playback').getAttribute('aria-label'),'继续作品轮播')
    await click('[data-collection="1"]')
    assert.deepEqual(await at('[data-work]').evaluateAll(a=>a.map(el=>el.dataset.work)),
      ['block-isle','mobile-match3','zombie-cleanup','parcel-perch','curly-yarn'])
    await click('[data-collection="5"]')
    assert(await at('#wx-playback').isHidden())
    await click('[data-collection="2"]')
    assert(await at('#wx-playback').isHidden())
    assert.deepEqual(errors,[])
    console.log('PASS',width,'ellipse, blur, loop, paused details, filters, grid, motion preferences and groups',root)
  } finally { await page.close() }
}

;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,
    args:['--disable-background-networking','--disable-gpu','--mute-audio']})
  try {
    await check(browser,1440,800)
    await check(browser,390,844)
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
