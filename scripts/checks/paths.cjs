const {chromium}=require('playwright')
const assert=require('node:assert/strict')
require('node:fs').mkdirSync('tmp',{recursive:true})
const {pathToFileURL}=require('node:url')
const demos=['CocosBlockIsleSolitaire','MobileMatch3','BlockSkipper','twigspan-ants','ZombieCleanupPlan','starpatch-pier']
const ids=['block-isle','mobile-match3','block-skipper','twigspan-ants','zombie-cleanup','starpatch-pier']
const root='http://127.0.0.1:4188/CocosGamePortfolio/'
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-background-networking','--disable-gpu']})
 try{
 for (const url of [root,pathToFileURL('index.html').href]){
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
 const at=s=>page.locator(s).first()
 const errors=[]
 page.setDefaultTimeout(9500)
 page.on('pageerror',err=>errors.push(err.message))
 await page.goto(url+'#works')
 await at('[data-layout="1"]').click()
 for (const [index,slug] of ids.entries()) {
   const tile=at('[data-work="'+slug+'"]')
   await tile.click()
   if(await at('#wx-official').isHidden()) await at('#wx-project').click()
   const want='https://xuanlong-wang.github.io/'+demos[index]+'/'
   assert.equal(await at('.wx-preview').getAttribute('href'),want)
   assert.equal(await at('.wx-preview').getAttribute('target'),'_blank')
   await at('#wx-official').click()
   await page.waitForURL(u=>u.pathname.includes('/games/'+slug+'/'))
   await page.waitForFunction(h=>[...document.links].some(a=>a.href===h),want)
   await page.goBack({waitUntil:'load'})
   await at('#wx-official').waitFor()
   assert.equal(await at('[data-work][aria-pressed=true]').getAttribute('data-work'),slug)
   assert(await at('.wx-grid').isVisible())
   await at('#wx-to-example').click()
   await page.waitForFunction(name=>document.querySelector('#wx-game-name')?.textContent.startsWith(name),await tile.getAttribute('aria-label'))
   await at('[data-page=works]').click()
   await at('#wx-project').click()
 }
 console.log('PASS all six game links, tech demos, browser back',url)
 assert.deepEqual(errors,[])
 await page.close()
 }
 const restricted=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'})
 await restricted.addInitScript(()=>{Object.defineProperty(window,'sessionStorage',{get(){throw new Error('unavailable')}})})
 await restricted.goto(root)
 await require('./home.cjs').openPortfolio(restricted)
 await restricted.screenshot({path:'tmp/check320.png'})
 await restricted.locator('.cta').click()
 await restricted.locator('[data-collection="1"]').click()
 assert.equal(await restricted.locator('[data-work]').count(),3)
 await restricted.locator('[data-collection="5"]').click()
 await restricted.locator('#wx-project').click()
 await restricted.locator('#wx-official').click()
 await restricted.locator('.back').click()
 await restricted.locator('[data-work][aria-pressed=true]').waitFor()
 assert(restricted.url().endsWith('#works'))
 console.log('PASS no storage')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
