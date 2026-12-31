// Validate the shared Curly Yarn site, its two catalog cards and the offline preview.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const target = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const local = target === 'local'
const base = local ? pathToFileURL('preview').href + '/' : target
const entry = local ? 'index.html' : ''
const home = base + entry
const site = base + 'games/curly-yarn/' + entry
const game = 'https://xuanlong-wang.github.io/curly-yarn/'
const demo = 'https://xuanlong-wang.github.io/curly-yarn-ad/'

async function check(browser,width,height) {
  const touch = width <= 844
  const p = await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  if (local) await p.context().setOffline(true)
  p.setDefaultTimeout(target.startsWith('https:') ? 32000 : 10000)
  const errors = [], large = []
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{ if (r.status()>=400) errors.push(r.status()+' '+r.url()) })
  p.on('request',r=>{ if (/lily-pad\.mp4|poster-\d\.webp/.test(r.url())) large.push(r.url()) })
  const at = s=>p.locator(s)
  const href = s=>at(s).evaluate(e=>e.href)
  const click = async s=>{
    const item = typeof s==='string' ? at(s) : s
    await item.evaluate(n=>n.scrollIntoView({behavior:'instant',block:'center',inline:'center'}))
    if(touch) await item.tap()
    else await item.click()
  }
  const picture = async (s,suffix)=>{
    const src=await at(s).evaluate(async el=>{el.loading='eager';await el.decode();return el.src})
    assert(src.endsWith(suffix),src+' should end with '+suffix)
  }
  const ids = ()=>at('[data-work]').evaluateAll(cards=>cards.map(c=>c.dataset.work))
  const fits = async ()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url())
  const snap = async name=>{
    if(process.env.YARN_SHOTS) await p.screenshot({path:'tmp/curly/'+process.env.YARN_SHOTS+'-'+width+'-'+name+'.png'})
  }
  try {
    for (const ad of [false,true]) {
      const id = ad ? 'playable-curly-yarn' : 'curly-yarn'
      const url = site+(ad?'#try':'')
      await p.goto(home+'?work='+id+'#works')
      await at('[data-work="'+id+'"][aria-pressed=true]').waitFor()
      assert.equal((await ids()).length,ad?10:18)
      await picture('[data-work="'+id+'"] img','/'+id+'/icon.webp')
      assert.equal(await href('.wx-preview'),ad?demo:game)
      if (!ad) {
        await click('.wx-filter')
        await click(p.getByRole('button',{name:'拆线解谜',exact:true}))
        assert.deepEqual(await ids(),['curly-yarn','playable-curly-yarn'])
        await click('[data-engine="1"]')
        assert.deepEqual(await ids(),['curly-yarn'])
        await click(p.getByRole('button',{name:'模拟经营',exact:true}))
        assert.deepEqual(await ids(),['curly-yarn'])
      }
      await click('#wx-project')
      assert.equal(await href('#wx-official'),url)
      const stack=await at('#wx-stack').innerText()
      assert.match(stack,ad?/HTML5 · TypeScript · Canvas 2D/:/Cocos Creator 2\.4\.15 · TypeScript/)
      if(ad) assert(await at('#wx-released').isHidden())
      else assert.equal(await at('#wx-released span').innerText(),'Google Play · TikTok')
      const shots=ad?['order','wind','serve','complete']:['play-red','play-lily','play-hook','poster-5-small']
      for(const [i,name] of shots.entries()){
        await click('[data-scene="'+i+'"]')
        await picture('#wx-scene-picture','/'+id+'/'+name+'.webp')
        assert((await at('#wx-scene-desc').innerText()).length>16)
      }
      await fits()
      await snap(id+'-brief')
      await click('#wx-official')
      await p.waitForURL(url)
      await at('.steps button').first().waitFor()
      await fits()
      assert.equal(await href('header .back'),home+'?work='+id+'#works')
      assert.equal(await href('footer .back'),home+'?work='+id+'#works')
      assert.deepEqual(await at('a[target=_blank]').evaluateAll(as=>as.map(a=>a.href)),[game,game,demo,game])
      if (ad) {
        await p.waitForFunction(()=>Math.abs(document.querySelector('#try').getBoundingClientRect().top-
          document.querySelector('header').getBoundingClientRect().bottom)<3)
        await snap('ad-entry')
        for(const [i,name] of shots.entries()){
          await click(at('.steps button').nth(i))
          await picture('#ad-shot','/'+id+'/'+name+'.webp')
          assert.equal(await at('.steps button[aria-pressed=true]').count(),1)
          assert(await at('#ad-desc').innerText())
        }
        await at('.steps button').last().press('ArrowRight')
        await picture('#ad-shot','/order.webp')
      } else {
        assert.equal(large.length,0,'Full posters and film should load only on demand')
        await snap('home')
        if (await at('#menuKey').isVisible()) {
          await click('#menuKey')
          assert(await at('#menu').isVisible())
          await p.keyboard.press('Escape')
          assert(await at('#menu').isHidden())
          await click('#menuKey')
        }
        await click('#menu a[href="#pictures"]')
        await p.waitForURL(site+'#pictures')
        assert.equal(await at('#menuKey').getAttribute('aria-expanded'),'false')
        for (const [i,name] of ['red','lily','cake','whale','hook','sky'].entries()) {
          await click(at('.pick').nth(i))
          await picture('#sample','/play-'+name+'.webp')
          assert.equal(await at('.pick[aria-pressed=true]').count(),1)
        }
        await click('.next')
        await picture('#sample','/play-red.webp')
        await at('.prev').press('ArrowLeft')
        await picture('#sample','/play-sky.webp')
        assert.equal(await at('.print').count(),5)
        await click(at('.print').first())
        for (let n=1; n<=5; n++) {
          await picture('#poster-image','/poster-'+n+'.webp')
          assert.equal(await at('#poster-count').innerText(),n+' / 5')
          await click('[data-step="1"]')
        }
        await picture('#poster-image','/poster-1.webp')
        await p.keyboard.press('ArrowLeft')
        await picture('#poster-image','/poster-5.webp')
        await p.keyboard.press('Escape')
        await at('#viewer').waitFor({state:'hidden'})
        assert(!large.some(url=>url.includes('lily-pad.mp4')))
        await click('#watch')
        await p.waitForFunction(()=>document.querySelector('video').currentTime>.15)
        await p.waitForFunction(()=>document.querySelector('video').textTracks[0].cues?.length===12)
        assert(await at('video').evaluate(v=>v.muted && v.duration>40 && v.duration<41))
        await at('video').evaluate(v=>{ v.muted=false; v.currentTime=12 })
        await click('dialog .close')
        await p.waitForFunction(()=>!document.querySelector('video').hasAttribute('src'))
        assert(await at('video').evaluate(v=>v.paused))
        await at('header .aud-dock').waitFor()
      }
      await click('header .back')
      await at('[data-work="'+id+'"][aria-pressed=true]').waitFor()
      assert.equal(await at('[data-collection][aria-pressed=true]').getAttribute('data-collection'),ad?'4':'1')
      assert.equal(await href('.wx-preview'),ad?demo:game)
      assert.equal(await at('[data-scene][aria-pressed=true]').getAttribute('data-scene'),'3')
      await fits()
    }
    await p.goto(base+'resume/'+entry)
    assert.equal(await at('[data-game]').count(),18)
    assert.equal(await href('[data-game="curly-yarn"]'),site)
    assert.equal(await href('[data-game="playable-curly-yarn"]'),site+'#try')
    await at('.resume-games').scrollIntoViewIfNeeded()
    for (const id of ['curly-yarn', 'playable-curly-yarn']) {
      const img = '[data-game="'+id+'"] img'
      for (let step=0; step<18 && !await at(img).getAttribute('src'); step++) await click('#games-next')
      await picture(img,'/'+id+'/card.webp')
    }
    assert.deepEqual(errors,[])
    console.log('PASS',width,target,'Curly Yarn: both cards, filters, listings, 8 scenes, 6 levels, 5 posters, film, captions, ad, return and résumé')
  } finally {
    await p.close()
  }
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-networking','--disable-gpu']})
  try {
    for (const [w,h] of [[1440,860],[390,844],[320,568],[844,390]]) {
      if(!process.env.W || w===Number(process.env.W)) await check(browser,w,h)
    }
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
