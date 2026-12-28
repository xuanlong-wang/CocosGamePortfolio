const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { join } = require('node:path')

// The caller owns the browser, viewport, and navigation to the standalone game page.
module.exports = async page => {
  const at = selector => page.locator(selector)
  const click = async selector => {
    const element = at(selector)
    await element.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }))
    await element.click()
  }
  const closed = () => at('dialog[open]').waitFor({ state: 'detached' })
  const checkImage = async selector => {
    const width = await at(selector).evaluate(async image => {
      await image.decode()
      return image.naturalWidth
    })
    assert(width > 20, 'Undecodable image ' + selector)
  }
  const url = new URL(page.url())
  const local = url.protocol === 'file:'
  const href = selector => at(selector).evaluate(el => el.href)
  await at('#rail .frame').first().waitFor()
  assert.equal(await href('a.primary'), 'https://xuanlong-wang.github.io/ZombieCleanupPlan/')
  assert.equal(await at('a.primary').getAttribute('target'), '_blank')
  assert.equal(await href('a.back'), new URL(local ? '../../index.html#works' : '../../#works', url).href)
  assert.equal(await href('.cases a[href$="#lab"]'), new URL('../../index.html?case=zombie-cleanup#lab', url).href)
  assert.equal(await href('.cases a[href$="#ai"]'), new URL('../../index.html#ai', url).href)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Horizontal overflow')
  await checkImage('.sky img')
  await checkImage('h1 img')

  const compact = await at('#menuKey').isVisible()
  if (compact) {
    await at('#menuKey').click()
    assert.equal(await at('#menuKey').getAttribute('aria-expanded'), 'true')
  }
  assert.equal(await at('#links a:visible').count(), 5)
  if (compact) {
    await page.keyboard.press('Escape')
    assert.equal(await at('#menuKey').getAttribute('aria-expanded'), 'false')
    assert.equal(await at('#links').isVisible(), false)
  }

  // Require actual playback, not just a valid poster or video metadata.
  assert.equal(await at('#replay video').getAttribute('preload'), 'none')
  await click('[data-dialog="replay"]')
  await at('#replay[open]').waitFor()
  await page.waitForFunction(() => {
    const v = document.querySelector('#replay video')
    if (v.error) throw new Error(v.error.message + ' ' + v.currentSrc)
    return v.videoWidth > 0 && v.currentTime > 0 && !v.paused
  }, null, { timeout: 12000 })
  const seconds = await at('#replay video').evaluate(v => v.duration)
  assert(seconds > 18 && seconds < 20, 'Unexpected video length ' + seconds)
  await at('#replay .close').click()
  await closed()
  await page.waitForFunction(() => {
    const v = document.querySelector('#replay video')
    return v.paused && v.currentTime < .05
  })

  await at('[data-dialog="posters"]').click()
  await at('#posters[open]').waitFor()
  assert.equal(await at('.prints a[download]').count(), 3)
  for (const name of ['placement', 'squad', 'duo']) {
    const selector = '.prints a[href$="/' + name + '.png"]'
    await at(selector).scrollIntoViewIfNeeded()
    await checkImage(selector + ' img')
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 10000 }),
      at(selector).click(),
    ])
    assert.equal(await download.failure(), null)
    const original = await readFile(join(__dirname, '../../public/images/zombie-cleanup/posters/', name + '.png'))
    const actual = await readFile(await download.path())
    assert(actual.equals(original), name + '.png differs from original')
  }
  await page.keyboard.press('Escape')
  await closed()

  const ids = ['fire', 'siege', 'camp', 'squads', 'snow', 'bridge', 'blast', 'map', 'blood', 'base']
  assert.equal(await at('#rail button').count(), ids.length)
  const verifySlide = async index => {
    await at('#photo[open]').waitFor()
    await checkImage('#detail')
    assert.equal(await at('#photo small').innerText(), (index + 1) + ' / 10')
    assert((await at('#detail').getAttribute('src')).endsWith('/shots/' + ids[index] + '.webp'))
    assert.equal(await at('#photo b').innerText(), await at('#rail .frame span').nth(index).innerText())
  }
  await click('.feature[data-shot="camp"]')
  await verifySlide(2)
  await at('#photo .next').click()
  await verifySlide(3)
  await at('#photo .prev').click()
  await verifySlide(2)
  await at('#photo .close').click()
  await closed()

  // Check the horizontal strip in both directions, with and without reduced motion.
  await click('#screens .next')
  await page.waitForFunction(() => {
    const rail = document.querySelector('#rail')
    const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft
    return rail.scrollLeft >= Math.min(rail.scrollWidth - rail.clientWidth, 2 * step) - 2
  })
  await click('#screens .prev')
  await page.waitForFunction(() => document.querySelector('#rail').scrollLeft < 3)
  await click('#rail [data-shot="fire"]')
  await verifySlide(0)
  await page.keyboard.press('ArrowLeft')
  await verifySlide(9)
  for (let i = 0; i < ids.length; i++) {
    await page.keyboard.press('ArrowRight')
    await verifySlide(i)
  }
  await page.mouse.click(1, 1)
  await closed()
  await click('.steps details:nth-child(2) summary')
  assert.equal(await at('.steps details[open]').count(), 1)
  assert.match(await at('.steps details[open] p').innerText(), /工业园.*雪镇/)
  await click('.steps details:first-child summary')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  return { compact, local, seconds, downloads: 3, shots: ids.length }
}
