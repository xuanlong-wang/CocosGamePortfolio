const {chromium}=require('playwright')
const {openPortfolio,navigateHome}=require('./home.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
require('node:fs').mkdirSync('tmp',{recursive:true})
const {pathToFileURL}=require('node:url')
const root=process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const slugs=['block-isle','mobile-match3','block-skipper','twigspan-ants','zombie-cleanup','starpatch-pier']
const demos=['CocosBlockIsleSolitaire','MobileMatch3','BlockSkipper','twigspan-ants','ZombieCleanupPlan','starpatch-pier']
const local=root==='local'
const home=local?pathToFileURL('index.html').href:root
const base=local?pathToFileURL('preview').href+'/':root
const entry=local?'index.html':''
const errors=[]
const parts=process.argv.slice(2)
const run=part=>!parts.length||parts.includes(part)
const w=Number(process.env.W||1440)
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-gpu','--disable-background-networking']})
 const page=await browser.newPage({viewport:{width:w,height:w>500?800:844},reducedMotion:'reduce',isMobile:w<700,hasTouch:w<700})
 try {
   if(local) await page.context().setOffline(true)
   page.setDefaultTimeout(5500)
   page.on('pageerror',err=>errors.push('script '+err.message))
   page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
   page.on('requestfailed',req=>{if(!/ERR_ABORTED/.test(req.failure()?.errorText))errors.push(req.failure()?.errorText+' '+req.url())})
   const at=s=>page.locator(s).first()
   const snap=name=>page.screenshot({path:'tmp/'+name+'-'+w+'.png'})
   const click=async s=>{await at(s).evaluate(e=>e.scrollIntoView({behavior:'instant',block:'center'}));await at(s).click()}
   const selected=()=>at('[data-work][aria-pressed=true]').getAttribute('data-work')
   const checkImages=async()=>assert.deepEqual(await page.evaluate(async()=>{
     const imgs=[...document.images].filter(i=>i.src)
     return (await Promise.all(imgs.map(i=>{i.loading='eager';return i.decode().then(()=>null,()=>i.src)}))).filter(Boolean)
   }),[])
   await page.goto(home)
   await openPortfolio(page)
   await at('[data-work][aria-pressed=true]').waitFor()
   console.log('Entry',w, page.url())
   if(run('nav')){
    await checkImages()
    for(const id of ['works','series','lab','platform','ai','contact','home']) {
      await navigateHome(page,id)
      await page.waitForFunction(id=>document.querySelector('[data-page][aria-current]')?.dataset.page===id,id)
      const top=await at('#'+id).evaluate(n=>n.getBoundingClientRect().top)
      if(id!=='home') assert(top+1>=await at('.home-nav').evaluate(n=>n.offsetHeight),id+' covered by header: '+top)
    }
    await page.goto(home+'#series')
    await page.reload()
    await page.waitForFunction(()=>document.querySelector('[data-page][aria-current]')?.dataset.page==='series')
    console.log('PASS navigation, deep link, assets')
   }
   if(run('gallery')){
     await navigateHome(page,'works')
     const count=async n=>assert.equal(await page.locator('[data-work]').count(),n)
     assert.deepEqual(await page.locator('[data-collection] small').allTextContents(),['16','4','0','3','9','1'])
     assert.equal(await selected(),'zombie-cleanup')
     await click('[data-turn="1"]')
     assert.equal(await selected(),slugs[5])
     await page.keyboard.press('ArrowLeft')
     assert.equal(await selected(),slugs[4])
     await click('[data-collection="1"]')
     await count(4)
     assert.deepEqual(await page.locator('[data-work]').evaluateAll(nodes=>nodes.map(n=>n.dataset.work)),
       ['block-isle','mobile-match3','zombie-cleanup','parcel-perch'])
     await click('.wx-filter')
     await click('[data-os="1"]')
     await click('[data-store="4"]')
     await count(1)
     assert.equal(await selected(),slugs[4])
     await click('[data-store="1"]')
     await count(0)
     await click('#wx-reset')
     await count(4)
     if(await at('#wx-destinations').isHidden()) await click('.wx-filter')
     for(const i of [1,2,3]){
       await click('[data-store="'+i+'"]')
       await count(i===1 ? 0 : 4)
     }
     await click('[data-collection="3"]')
     await count(3)
     const pier=at('[data-work="starpatch-pier"]')
     assert(await pier.isVisible())
     if(await at('#wx-destinations').isHidden()) await click('.wx-filter')
     await click('[data-os="2"]')
     await click('[data-store="4"]')
     assert(await pier.isVisible())
     for(const i of [1,2,3]){
       await click('[data-store="'+i+'"]')
       await count(3)
       assert.equal(await pier.count(),1)
     }
     await click('[data-store="0"]')
     await click('[data-os="0"]')
     await click('.wx-filter')
     for(const label of ['益智消除','灯塔防守']){
       await page.getByRole('button',{name:label,exact:true}).click()
       await count(1)
       assert.equal(await selected(),'starpatch-pier')
     }
     await click('[data-genre="0"]')
     for (const [n,group,qty] of [[0,2,0],[2,4,9],[1,5,1]]){
       await click('[data-topic="'+n+'"]')
       await count(qty)
       assert.equal(await at('[data-collection][aria-pressed=true]').getAttribute('data-collection'),String(group))
       await page.waitForTimeout(100)
       await snap('group-'+group)
       if(!qty) assert(await at('.wx-shine svg').isVisible())
     }
     assert(await at('[data-turn]').isHidden())
     await click('#wx-project')
     for(const n of [1,2,3,0]) {
       await click('[data-scene="'+n+'"]')
       await page.locator('#wx-scene-picture').evaluate(e=>e.decode())
     }
     await snap('brief')
     await click('#wx-to-example')
     assert.equal(await at('[data-demo][aria-pressed=true]').getAttribute('data-demo'),'4')
     await click('#wx-to-android')
     assert.equal(await at('[data-device][aria-pressed=true]').getAttribute('data-device'),'cocos')
     await click('[data-collection="0"]')
     await count(16)
     await click('[data-genre="2"]')
     await count(2)
     await click('[data-layout="1"]')
     await click('[data-work="twigspan-ants"]')
     await click('#wx-official')
     await page.waitForURL('**/games/twigspan-ants/'+entry)
     await click('a.back')
     await at('[data-work][aria-pressed=true]').waitFor()
     await count(2)
     assert.equal(await selected(),'twigspan-ants')
     assert(await at('.wx-grid').isVisible())
     await click('[data-collection="0"]')
     await count(16)
     await click('[data-market="1"]')
     assert.match(await at('#wx-note').textContent(),/TapTap/)
     await click('[data-market="0"]')
     assert.equal(await page.locator('.wx-map tbody tr').count(),7)
     assert((await at('.wx-map').textContent()).includes('Starpatch Pier'))
     assert.equal(await page.locator('.wx-map td.wx-no').count(),4)
     await click('[data-topic="3"]')
     assert(await at('#wx-drawer').isHidden())
     await click('[data-topic="3"]')
     console.log('PASS collection, return, filters, stores, selected game, gallery')
   }
   if(run('lab')) console.log('PASS lab',await require('./lab-test.cjs')(page))
   if(run('story')) await require('./story-test.cjs')(page)
   if(run('resume')){
     await click('#resume-link')
     await at('#pdf-page canvas').waitFor({timeout:12000})
     await at('#page-next').click()
     await page.waitForFunction(()=>document.querySelector('canvas')?.getAttribute('aria-label')?.includes('2'))
     await at('#zoom-in').click()
     assert.equal(await at('#zoom-reset').innerText(),'125%')
     const download=page.waitForEvent('download')
     await at('.resume-download').click()
     assert.deepEqual(fs.readFileSync(await (await download).path()),fs.readFileSync('public/resume/wang-xuanlong.pdf'))
     console.log('PASS résumé, zoom, two pages and PDF download')
   }
   if(run('games')||run('zombie')){
    for (const [index,slug] of slugs.entries()){
      if(!run('games')&&index!==4)continue
      await page.goto(base+'games/'+slug+'/'+entry)
      await page.waitForTimeout(150)
      await checkImages()
      const links=await page.evaluate(()=>Array.from(document.links).map(a=>a.href))
      assert(links.includes(base+entry+'#works'),slug+' backlink')
      assert(links.includes('https://xuanlong-wang.github.io/'+demos[index]+'/'),slug+' demo')
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),slug+' overflow')
      if(slug==='starpatch-pier') {
        await require('./starpatch-test.cjs')(page)
        console.log('PASS Starpatch Pier, official page, trailer, gallery, posters and lab link')
      }else if(index===4) {
        await snap('zombie')
        console.log('PASS game',slug,await require('./zombie-test.cjs')(page))
        await click('.cases a[href$="#lab"]')
        await at('#lab[data-tower=true]').waitFor()
      }else{
        if(index===0){await page.getByRole('button',{name:'宣传海报'}).first().click();await at('#photos a').click()}
        if(index===1)await at('.poster-link').click()
        if(index===2)await at('.posters button').click()
        if(index===3)await at('#art').click()
        await at('dialog[open]').waitFor()
        await page.waitForFunction(()=>document.querySelector('dialog[open] img')?.naturalWidth>20)
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('dialog[open]').count(),0)
        console.log('PASS game',slug)
      }
    }
   }
   assert.deepEqual(errors,[])
   console.log('PASS all requested checks')
 } catch(e) {
    console.error(e,errors); await page.screenshot({path:'tmp/err-'+w+'.png',timeout:15000});process.exitCode=1
 }finally{await browser.close()}
})()
