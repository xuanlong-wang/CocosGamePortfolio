const assert = require('node:assert/strict')

module.exports = async page => {
  const at = selector => page.locator(selector)
  const click = async selector => {
    const el = at(selector)
    await el.evaluate(e => e.scrollIntoView({block:'center',behavior:'instant'}))
    await el.click()
  }
  assert.equal(await at('.play-now').getAttribute('href'), 'https://xuanlong-wang.github.io/starpatch-pier/')
  assert.equal(await at('.play-now').getAttribute('target'), '_blank')
  if (await at('#menuKey').isVisible()) {
    await at('#menuKey').click()
    await at('#navlinks a[href="#gallery"]').click()
    assert.equal(await at('#menuKey').getAttribute('aria-expanded'), 'false')
  }
  await click('#watch')
  await page.waitForFunction(() => {
    const movie = document.querySelector('#viewer[open] video')
    return movie && movie.videoWidth > 0 && !movie.paused && movie.currentTime > 0
  }, null, { timeout: 20000 })
  await at('#viewer [data-close]').click()
  await page.waitForFunction(() => !document.querySelector('video').hasAttribute('src'))
  const seen = new Set()
  for (const id of ['screens','posters']) {
    await click('.albums [aria-controls="' + id + '"]')
    const shots = at('#' + id + ' a')
    assert.equal(await shots.count(),5)
    await shots.first().click()
    await at('#viewer[open]').waitFor()
    for (let i = 0; i < 5; i++) {
      const img = at('#viewer .full')
      const [src, width, height] = await img.evaluate(async el => {
        await el.decode()
        return [el.src, el.naturalWidth, el.naturalHeight]
      })
      assert.deepEqual([width, height], id === 'screens' ? [824, 1791] : [1206, 2622])
      assert.equal(src,await shots.nth(i).evaluate(a => a.href))
      assert((await at('#caption').textContent()).includes((i+1) + ' / 5'))
      seen.add(src)
      await page.keyboard.press('ArrowRight')
    }
    assert.equal(await at('#viewer .full').evaluate(img => img.src), await shots.first().evaluate(a => a.href))
    await at('#viewer [data-prev]').click()
    assert((await at('#caption').textContent()).endsWith('5 / 5'))
    await page.keyboard.press('Escape')
  }
  assert.equal(seen.size,10)
  await click('[data-dialog="privacy"]')
  await at('#privacy[open] .aud-power').waitFor()
  await at('#privacy .close').click()
  await at('header .aud-power').waitFor()
  await click('.tech-link')
  await at('#lab[data-pier=true]').waitFor()
  assert.equal(await at('#wx-game-name').textContent(),'Starpatch Pier · Swift · SwiftUI')
}
