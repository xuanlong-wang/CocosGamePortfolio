// Test the published catalog. TEST_ROOT=local also works without a network.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const root = process.env.TEST_ROOT || 'http://127.0.0.1:4188/CocosGamePortfolio/'
const home = root === 'local' ? pathToFileURL('preview/index.html').href : root
const ios = ['Block Skipper','Twigspan Ants','Starpatch Pier']
const cocos = ['Block Isle Solitaire','MobileMatch3','僵尸清除计划','Parcel Perch']
const titles = [...ios,...cocos].sort()

async function catalog(page) {
  const at=s=>page.locator(s)
  await page.goto(home+'#works')
  await at('[data-layout="1"]').click()
  await at('.wx-filter').click()
  for(const [n,names] of [[1,ios],[2,titles],[3,titles]]) {
    await at('[data-store="'+n+'"]').click()
    const games=await at('[data-work]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))
    assert.deepEqual(games.sort(),[...names].sort())
  }
  await at('[data-store="0"]').click()
  await at('.wx-filter').click()
  const cards=at('[data-work]')
  assert.equal(await cards.count(),16)
  for(const card of await cards.all()) {
    const name=await card.getAttribute('aria-label')
    await card.click()
    await at('#wx-work-brief').waitFor()
    const release=at('#wx-released')
    if(titles.includes(name)) {
      assert(await release.isVisible())
      const platforms=(ios.includes(name)?'App Store · ':'')+'Google Play · TikTok'
      assert.equal(await at('#wx-released span').innerText(),platforms,name)
      if(name==='Block Isle Solitaire')assert.match(await at('#wx-stack').innerText(),/iOS · Cocos Creator/)
    }else assert(await release.isHidden(),name)
  }
}

// Follow the same DOM row through its first wrap, allowing slow browser frames.
async function loop(table) {
  const result = await table.evaluate(async t => {
    const frame = () => new Promise(requestAnimationFrame)
    const body = t.tBodies[0]
    const first = body.rows[0]
    const height = body.getBoundingClientRect().height
    const headerTop = t.tHead.getBoundingClientRect().top
    let last = await frame(), y = first.getBoundingClientRect().top
    let elapsed = 0, distance = 0, wrapped = false
    while (elapsed<5500 && (!wrapped || distance<60)) {
      const now = await frame()
      const dt = Math.min(now-last,100)
      const next = first.getBoundingClientRect().top
      let dy = y-next
      if (dy < -height/2) {dy+=height; wrapped=true}
      if (dy<-.1 || dy>dt*.03+1) throw Error('Non-continuous movement '+dy)
      if (Math.abs(headerTop-t.tHead.getBoundingClientRect().top)>1) throw Error('Header moved')
      if (body.getBoundingClientRect().bottom+1<t.parentElement.getBoundingClientRect().bottom) throw Error('Gap at bottom')
      elapsed+=dt
      distance+=dy
      last=now
      y=next
    }
    return {wrapped, speed:distance*1000/elapsed}
  })
  assert(result.wrapped && result.speed>14 && result.speed<20,JSON.stringify(result))
}

async function check(browser,width,height) {
  const touch=width<700
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
  p.setDefaultTimeout(16000)
  if(root==='local')await p.context().setOffline(true)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  const at=s=>p.locator(s)
  const viewport=at('#wx-release-scroll'), table=at('.wx-map'), toggle=at('#wx-release-toggle')
  const center=()=>at('#wx-drawer').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const running=()=>at('#wx-release-scroll[data-running]').waitFor()
  const position=()=>table.evaluate(t=>[t.tBodies[0].rows[0].textContent,t.tBodies[0].getBoundingClientRect().top-t.tHead.getBoundingClientRect().bottom])
  const held=async()=>{
    const before=await position()
    await p.waitForTimeout(380)
    assert.deepEqual(await position(),before)
  }
  const verifyRows=async()=>{
    const rows=await at('.wx-map tbody tr').evaluateAll(rs=>rs.map(r=>[r.cells[0].textContent,...[...r.cells].slice(1).map(c=>c.textContent)]))
    assert.deepEqual(rows.map(r=>r[0]).sort(),titles)
    for(const [name,...marks] of rows) assert.deepEqual(marks,[ios.includes(name)?'✓':'—','✓','✓'],name)
    assert.equal(await at('.wx-map td[aria-label="已发行"]').count(),17)
    assert.deepEqual((await at('.wx-map thead th').allTextContents()).slice(1),['App Store','Google Play','TikTok'])
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  }
  try{
    await p.goto(home+'#series')
    await toggle.waitFor()
    await center()
    await running()
    await p.waitForTimeout(900)
    await verifyRows()
    await loop(table)
    await verifyRows()
    const pageY=await p.evaluate(()=>scrollY)
    if(touch){
      const bounds=await viewport.boundingBox()
      const cdp=await p.context().newCDPSession(p)
      const event=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dy===undefined?[]:
        [{x:bounds.x+bounds.width/2,y:bounds.y+bounds.height*.73-dy}]})
      await event('touchStart',0)
      await held()
      const y=await viewport.evaluate(el=>el.scrollTop)
      for(const dy of [5,12,19,26,33,40]){
        await event('touchMove',dy)
        await p.waitForTimeout(68)
      }
      await p.waitForTimeout(140)
      await event('touchEnd')
      await p.waitForFunction(top=>document.getElementById('wx-release-scroll').scrollTop>top+3,y)
      await held()
    }else{
      await viewport.hover()
      await held()
      const y=await viewport.evaluate(el=>el.scrollTop)
      await p.mouse.wheel(0,32)
      await p.waitForFunction(top=>document.getElementById('wx-release-scroll').scrollTop>top+3,y)
      await p.mouse.move(1,1)
    }
    assert.equal(await p.evaluate(()=>scrollY),pageY,'inner scroll moved document')
    await running()
    await toggle.click()
    assert.equal(await toggle.innerText(),'继续滚动')
    await held()
    const saved=await position()
    await at('[data-market="1"]').click()
    assert(await at('#wx-note').isVisible())
    assert(await table.isHidden())
    assert(await toggle.isHidden())
    await at('[data-market="0"]').click()
    await center()
    assert.deepEqual(await position(),saved)
    await verifyRows()
    await toggle.click()
    await running()
    await p.emulateMedia({reducedMotion:'reduce'})
    await at('#wx-release-toggle[data-playing=false]').waitFor()
    await held()
    await catalog(p)
    assert.deepEqual(errors,[])
    console.log('PASS',width,'7 releases, 17 checks, 16 details, filters, seamless wrap, native input, tabs and pause')
  }finally{await p.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-gpu','--disable-background-networking']})
  try{
    await check(browser,1440,800)
    await check(browser,390,844)
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
