// After a Pages-path build, use TEST_ROOT=local for the double-click version.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const ads = require('./playable-list.cjs')
const catalog = [
  ...ads,
  ['playable-parcel-perch','Parcel Perch 试玩版','2D','parcel-perch/try'],
  ['playable-curly-yarn','Curly Yarn 试玩版','2D','curly-yarn-ad'],
]
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = root === 'local'
const base = local ? pathToFileURL('preview').href + '/' : root
const entry = local ? 'index.html' : ''
const home = base + entry
const detail = slug => base + 'games/' + slug + '/' + entry
const expected = ['冷却完成','15 人','命中 3 只','暂存 0 / 3','中间升到 2 级','可以出港','收集 2 颗星','桥已连通']

async function check(browser, width, height) {
  const mobile = width < 700
  const page = await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  page.setDefaultTimeout(14000)
  const errors = []
  const recordings = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',res=>{ if (res.status()>=400) errors.push([res.status(),res.url()]) })
  page.on('request',req=>{ if (req.url().endsWith('recording.mp4')) recordings.push(req.url()) })
  const at = selector => page.locator(selector)
  const click = async s => {
    await at(s).evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
    if (mobile) await at(s).tap()
    else await at(s).click()
  }
  const href = selector => at(selector).evaluate(el=>el.href)
  const ids = () => at('[data-work]').evaluateAll(elements => elements.map(el=>el.dataset.work))
  const fit = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url())
  const ready = () => at('[data-work][aria-pressed=true]').waitFor()
  const video = at('dialog video')
  try {
    if (local) await page.context().setOffline(true)
    await page.goto(home+'?collection=playable#works')
    await ready()
    assert.deepEqual(await ids(),catalog.map(([slug])=>slug))
    assert.equal(await at('[data-topic="2"] .wx-status').innerText(),'10 款')
    assert.equal(await at('.wx-map tbody tr').count(),8)
    await fit()
    assert(await at('.home-nav').evaluate(bar=>{
      const bounds = bar.getBoundingClientRect()
      const boxes = [...bar.querySelectorAll('a,.aud-dock')].map(a=>a.getBoundingClientRect())
      return boxes.every((a,i)=>a.bottom<=bounds.bottom+1 && a.left>=0 && a.right<=innerWidth+1 &&
        boxes.slice(i+1).every(b=>a.right<=b.left+1||a.left>=b.right-1||a.bottom<=b.top+1||a.top>=b.bottom-1))
    }),'header overlap at '+width)
    for (const [index,[slug,title,dim,demo=slug]] of catalog.entries()) {
      assert.equal(await at('.wx-switchtitle strong').innerText(),title)
      assert((await at('.wx-highlight').innerText()).includes(dim))
      assert.equal(await href('.wx-preview'),'https://xuanlong-wang.github.io/'+demo+'/')
      await click('[data-turn="1"]')
      assert.equal(await at('[data-work][aria-pressed=true]').getAttribute('data-work'),catalog[(index+1)%catalog.length][0])
    }
    await click('.wx-filter')
    assert(await at('.wx-engines').isHidden())
    for(const [n,v] of [[1,'2D'],[2,'3D']]) {
      await click('[data-dimension="'+n+'"]')
      assert.deepEqual(await ids(),catalog.filter(a=>a[2]===v).map(a=>a[0]))
    }
    await click('[data-dimension="0"]')
    await click('.wx-filter')
    assert.equal(recordings.length,0)
    // A single ad must select its own demo even when entering via a shared URL.
    for (const [index,[id,title]] of ads.entries()) {
      const url = 'https://xuanlong-wang.github.io/'+id+'/'
      const count = recordings.length
      await page.goto(detail(id))
      await at('#watch').waitFor()
      assert.equal(await at('h1').innerText(),title)
      assert.equal(await href('.ad-launch'),url)
      assert.equal(await href('.ad-level a'),url+'?v=B')
      assert.equal(await href('header nav a:last-child'),detail(ads[(index+1)%ads.length][0]))
      assert.equal(await href('header nav a:first-child'),detail(ads[(index+ads.length-1)%ads.length][0]))
      assert.equal(await href('.ad-case'),home+'?case='+id+'#lab')
      assert.equal(await at('.shot').count(),4)
      await at('img[src]').evaluateAll(list=>Promise.all(list.map(img=>{img.loading='eager';return img.decode()})))
      await fit()
      await click('[data-dialog=qr]')
      await at('dialog[open] #ad-still').evaluate(pic=>pic.decode())
      assert.equal(await at('#ad-still').getAttribute('src').then(s=>s.endsWith('/'+id+'/qr.png')),true)
      await click('dialog .close')
      await click('.shot >> nth=0')
      await click('[data-step="-1"]')
      assert((await at('#ad-still').getAttribute('src')).endsWith('/'+id+'/poster.webp'))
      await page.keyboard.press('ArrowRight')
      assert((await at('#ad-still').getAttribute('src')).endsWith('/'+id+'/start.webp'))
      await page.keyboard.press('Escape')
      assert.equal(recordings.length,count,'unrequested video on '+id)
      await click('#watch')
      await page.waitForFunction(()=>{const v=document.querySelector('dialog[open] video');return v && !v.paused && v.videoWidth && v.currentTime>0},{},{timeout:35000})
      assert((await video.evaluate(v=>v.currentSrc)).endsWith('/'+id+'/recording.mp4'))
      await click('dialog .close')
      await page.waitForFunction(()=>!document.querySelector('video').hasAttribute('src'))
      await click('.ad-case')
      await at('#lab[data-playable=true]').waitFor()
      assert((await at('#wx-game-name').innerText()).startsWith(title))
      assert.equal(await at('[data-demo]:visible').count(),8)
      const status=at('#wx-status')
      const before=await status.innerText()
      const initial=await at('#wx-demo').innerHTML()
      await click('#wx-action')
      assert((await status.innerText()).includes(expected[index]),title+' '+await status.innerText())
      assert.notEqual(await at('#wx-demo').innerHTML(),initial)
      await click('#wx-explain')
      assert(await at('#wx-how').isVisible())
      await click('#wx-action')
      assert.equal(await status.innerText(),before)
      await fit()
      if(index===0) {
        await click('[data-format="完整游戏"]')
        assert.equal(await at('[data-demo]:visible').count(),6)
        await click('[data-format="试玩广告"]')
        assert.equal(await at('[data-demo]:visible').count(),8)
      }
      console.log('PASS',width,title,'art, QR, video, both launch links, demo, reset')
    }
    await page.goto(detail(ads[7][0]))
    await click('footer a:first-child')
    await ready()
    assert.equal(await at('[data-work][aria-pressed=true]').getAttribute('data-work'),ads[7][0])
    await click('[data-collection="1"]')
    assert.deepEqual(await ids(),['block-isle','mobile-match3','zombie-cleanup','parcel-perch','curly-yarn'])
    await click('[data-collection="0"]')
    assert.equal((await ids()).length,18)
    for (const [slug] of catalog) assert((await ids()).includes(slug))
    assert.deepEqual(errors,[])
    console.log('PASS',width,'collection, filters, wraparound, navigation, layout',root)
  } finally {await page.close()}
}
;(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-gpu','--disable-background-networking','--mute-audio']})
  try {
    if(!process.env.W||Number(process.env.W)>=700) await check(browser,1440,800)
    if(!process.env.W||Number(process.env.W)<700) await check(browser,390,844)
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
