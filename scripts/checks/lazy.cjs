// Test the real build, GitHub Pages (TEST_ROOT=https://…/) or TEST_ROOT=local.
// Observe requests as well as image elements. A hidden image with a src can
// consume bandwidth even though a screenshot of the first screen looks fine.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const {openPortfolio, navigateHome} = require('./home.cjs')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const file = root === 'local'
const base = file ? pathToFileURL('preview').href+'/' : root
const entry = file ? 'index.html' : ''

async function check(browser,width) {
  const mobile = width < 600
  const p = await browser.newPage({
    viewport:{width,height:mobile?844:860}, isMobile:mobile,hasTouch:mobile, reducedMotion:'reduce'
  })
  if (file) await p.context().setOffline(true)
  p.setDefaultTimeout(root.startsWith('https') ? 45000 : 12000)
  const at = s=>p.locator(s)
  const images = new Set(), errors = [], films = []
  p.on('request', r => {
    const url = r.url()
    if (url.includes('/images/') && r.resourceType()==='image') images.add(url)
    if (url.endsWith('.mp4')) films.push(url)
  })
  p.on('pageerror', e=>errors.push(e.message))
  p.on('response', r=>{ if (r.status()>=400) errors.push([r.status(),r.url()]) })
  await p.addInitScript(()=>{
    const fetcher=window.fetch.bind(window)
    window.audioStarts=[]
    window.fetch=(url,params)=>{
      if (typeof url==='string' && url.endsWith('.mp3')) {
        window.audioStarts.push({priority:params?.priority,ready:document.readyState,
          scene:!!document.querySelector('.sculpture.active'),pdf:!!document.querySelector('#pdf-page canvas')})
      }
      return fetcher(url,params)
    }
  })
  const decoded = async selector => {
    await p.waitForFunction(selector=>{
      const list = [...document.querySelectorAll(selector)]
      return !!list.length && list.every(img=>img.complete && img.naturalWidth>0)
    },selector)
    await at(selector).evaluateAll(items=>Promise.all(items.map(img=>img.decode())))
  }
  try {
    await p.goto(base+entry)
    await at('.sculpture.active').waitFor()
    if (!file) {
      await p.waitForFunction(()=>window.audioStarts.length>=2)
      const starts = await p.evaluate(()=>window.audioStarts)
      assert.equal(starts.length,2)
      assert(starts.every(s=>s.priority==='low' && s.ready==='complete' && s.scene),JSON.stringify(starts))
    }
    assert.deepEqual([...images],[],'No game art behind the entrance')
    await openPortfolio(p)
    await navigateHome(p,'works')
    const cards = at('[data-work]')
    const n = await cards.count()
    assert(n>9)
    const front = '[data-work]:not([hidden]) img'
    await decoded(front)
    assert.equal(await at('[data-work] img[src]').count(),9,'Only the visible arc plus two neighbors')
    assert.equal(await at('#wx-scene-picture[src]').count(),0)
    const seen=new Set()
    for (let i=0;i<n;i++) {
      await decoded(front)
      seen.add(await at('[data-work][aria-pressed=true]').getAttribute('data-work'))
      await at('[data-turn="1"]').click()
    }
    assert.equal(seen.size,n)
    await at('#wx-project').click()
    await decoded('#wx-scene-picture')
    // A restored open panel must not download a screenshot behind the gate.
    images.clear()
    await p.goto(base+entry+'?return=gallery')
    await at('.sculpture.active').waitFor()
    await p.waitForFunction(()=>document.querySelector('#wx-work-brief')?.hidden===false)
    assert.deepEqual([...images],[])
    await openPortfolio(p)
    await navigateHome(p,'works')
    await decoded('#wx-scene-picture')

    // Use a cold navigation, without a previous page's audio handoff.
    await p.addInitScript(()=>sessionStorage.removeItem('portfolio.afterglow'))
    await p.goto(base+'resume/'+entry)
    await at('#pdf-page canvas').waitFor()
    if (!file) {
      await p.waitForFunction(()=>window.audioStarts.length>=2)
      assert(await p.evaluate(()=>window.audioStarts.every(s=>s.pdf)),'Read the résumé before background audio')
    }
    await at('.resume-games').scrollIntoViewIfNeeded()
    await decoded('.resume-games a:first-child img')
    const count=await at('.resume-games').evaluate(el=>Number(getComputedStyle(el).getPropertyValue('--cards')))
    assert.equal(await at('.resume-games img[src]').count(),count+3)

    images.clear()
    await p.goto(base+'games/curly-yarn/'+entry)
    await decoded('.valley')
    assert.equal(await at('#posters img[src*="poster-"]').count(),0)
    assert(![...images].some(url=>url.includes('poster-')||url.includes('/playable-curly-yarn/')))
    const prints=at('.print img')
    for (let i=0;i<await prints.count();i++) {
      const picture=prints.nth(i)
      await picture.scrollIntoViewIfNeeded()
      await p.waitForFunction(img=>img.complete&&img.naturalWidth>0,await picture.elementHandle())
    }
    assert(![...images].some(url=>/poster-\d\.webp$/.test(url)))
    await at('.print').last().click()
    await decoded('#poster-image')
    assert.equal(films.length,0,'No background video downloads')
    await p.keyboard.press('Escape')
    await at('#watch').click()
    await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.05)
    assert(films.some(url=>url.endsWith('lily-pad.mp4')))
    await p.keyboard.press('Escape')
    await p.waitForFunction(()=>!document.querySelector('video').hasAttribute('src'))
    assert.deepEqual(errors,[])
    console.log('PASS',width,root,'cold entry, audio priority, orbit, restoration, PDF, thumbnails and on-demand video')
  } finally {await p.close()}
}

;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--disable-gpu','--mute-audio','--disable-background-networking']})
 try{
   for (const width of [1440,390]) await check(b,width)
 } finally{ await b.close() }
})().catch(e=>{ console.error(e); process.exitCode=1 })
