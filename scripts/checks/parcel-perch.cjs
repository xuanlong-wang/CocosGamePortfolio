// Run after npm run build. TEST_ROOT=local checks the double-click version offline.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = root === 'local'
const base = local ? pathToFileURL('preview').href + '/' : root
const entry = local ? 'index.html' : ''
const home = base + entry
const site = base + 'games/parcel-perch/' + entry
const game = 'https://xuanlong-wang.github.io/parcel-perch/'

async function check(browser, width, height) {
  const touch = width < 950
  const page = await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  if (local) await page.context().setOffline(true)
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
  page.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED')) errors.push(r.failure().errorText+' '+r.url())})
  const at = selector => page.locator(selector)
  const href = selector => at(selector).evaluate(el=>el.href)
  const click = async selector => {
    const el=at(selector)
    await el.evaluate(node=>node.scrollIntoView({behavior:'instant',block:'center'}))
    if(touch) await el.tap()
    else await el.click()
  }
  const image = async (selector, suffix) => {
    const src = await at(selector).evaluate(async img=>{img.loading='eager'; await img.decode(); return img.src})
    assert(src.endsWith(suffix), src+' should end with '+suffix)
  }
  const fits = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url())
  const selected = () => at('[data-work][aria-pressed=true]').getAttribute('data-work')
  try {
    for (const ad of [false,true]) {
      const id = ad ? 'playable-parcel-perch' : 'parcel-perch'
      const target = site + (ad ? '#try' : '')
      await page.goto(home+'?work='+id+'#works')
      assert.equal(await selected(),id)
      assert.equal(await at('[data-work]').count(),ad ? 10 : 18)
      await image('[data-work="'+id+'"] img',id+(ad ? '/icon.svg' : '/icon.webp'))
      assert.equal(await href('.wx-preview'),game+(ad ? 'try/' : ''))
      if(!ad) {
        await click('[data-collection="1"]')
        assert.equal(await selected(),id)
        assert.equal(await at('[data-work]').count(),5)
        assert.equal(await at('[data-work="playable-parcel-perch"]').count(),0)
      }
      await click('#wx-project')
      assert(await at('#wx-to-example').isHidden())
      assert.equal(await href('#wx-official'),target)
      const files=ad ? ['start','gameplay','finish','poster'] : ['x-pack3','x-sort6','x-arrival1','poster-5-small']
      for (const [n,file] of files.entries()) {
        await click('[data-scene="'+n+'"]')
        await image('#wx-scene-picture','/'+id+'/'+file+'.webp')
        assert((await at('#wx-scene-desc').innerText()).length>10)
      }
      await fits()
      await click('#wx-official')
      await page.waitForURL(target)
      await at('.bar .aud-dock').waitFor()
      await page.evaluate(async()=>{
        await document.fonts.ready
        await Promise.all([...document.querySelectorAll('img[src]')].map(i=>{i.loading='eager';return i.decode()}))
      })
      if(ad) await page.waitForFunction(()=>Math.abs(document.getElementById('try').getBoundingClientRect().top-
        document.querySelector('header').getBoundingClientRect().bottom)<4)
      else assert(await page.evaluate(()=>scrollY<2))
      await fits()
      for (const selector of ['.mini','.showcase .play','.trial .text-link','.action .play','.trial .play']) {
        assert.equal(await href(selector),game+(selector==='.trial .play'?'try/':''))
        assert.equal(await at(selector).getAttribute('target'),'_blank')
        assert((await at(selector).getAttribute('rel')).includes('noopener'))
      }
      if(ad) {
        await click('.ad-preview .next')
        await image('#ad-shot','/gameplay.webp')
        await click('.ad-preview .next')
        await image('#ad-shot','/finish.webp')
        await at('.ad-preview .next').press('ArrowRight')
        await image('#ad-shot','/start.webp')
      } else {
        if (width<=720) {
          await at('#menuKey').tap()
          await page.keyboard.press('Escape')
          assert(await at('#primary').isHidden())
          await at('#menuKey').tap()
        }
        await at('#primary a[href="#posters"]').click()
        await page.waitForURL(site+'#posters')
        if(width<=720) assert(await at('#primary').isHidden())
        assert.equal(await at('.print').count(),5)
        await at('.print').first().click()
        await image('#poster-image','/poster-1.webp')
        await page.keyboard.press('ArrowLeft')
        await image('#poster-image','/poster-5.webp')
        for (let n=1;n<=5;n++) {
          await at('.pages [data-step="1"]').click()
          await image('#poster-image','/poster-'+n+'.webp')
        }
        await page.keyboard.press('Escape')
        await at('.bar .aud-dock').waitFor()
        assert(await at('dialog').isHidden())
      }
      assert.equal(await href('.back'),home+'?work='+id+'#works')
      await at('.back').click()
      await page.waitForURL(home+'?work='+id+'#works')
      assert.equal(await selected(),id)
      await at('#wx-work-brief').waitFor()
      assert.equal(await at('[data-scene][aria-pressed=true]').getAttribute('data-scene'),'3')
      console.log('PASS',width,id,'icon, four scenes, links, site controls, return')
    }
    assert.deepEqual(errors,[])
  } finally {await page.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu','--disable-background-networking']})
  try{
    for(const [w,h] of [[1440,800],[390,844],[320,568],[844,390]]) await check(browser,w,h)
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
