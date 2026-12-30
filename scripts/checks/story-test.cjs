const assert = require('node:assert/strict')

// Takes a Playwright page already on the home page, including the file:// preview.
// Leave the controls at the approved defaults so the same page can be tested again.
module.exports = async page => {
  const at = selector => page.locator(selector)
  const click = async selector => {
    const control = at(selector)
    await control.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await control.click()
  }
  const choose = async (group, value) => {
    const selector = `[${group}="${value}"]`
    await click(selector)
    assert.equal(await at(selector).getAttribute('aria-pressed'), 'true', selector)
    assert.equal(await at(`[${group}][aria-pressed=true]`).count(), 1, group)
  }
  const imageSizes = async selector => {
    const images = at(selector)
    await images.first().scrollIntoViewIfNeeded()
    await page.waitForFunction(s => [...document.querySelectorAll(s)]
      .every(img => img.complete && img.naturalWidth > 0), selector)
    return images.evaluateAll(list => list.map(img => [img.naturalWidth, img.naturalHeight]))
  }
  const stored = async key => page.evaluate(key => {
    try { return sessionStorage.getItem('portfolio.story.v1.' + key) }
    catch { return null }
  }, key)
  const storageAvailable = await page.evaluate(() => {
    try { return !!sessionStorage.length } catch { return false }
  })
  await at('#platform [data-device="cocos"]').waitFor()
  assert.deepEqual(await at('#platform [data-device]').allTextContents(), ['Cocos', 'iOS · Xcode', 'Web'])
  const savedPlatform = await stored('platform')
  assert.equal(await at('#platform [data-device][aria-pressed=true]').getAttribute('data-device'),
    ['ios', 'web'].includes(savedPlatform) ? savedPlatform : 'cocos')

  for (const [id, title, count] of [
    ['ios', 'iOS 原生开发', 2],
    ['web', '浏览器内直接试玩', 2],
    ['cocos', '僵尸清除计划', 2],
  ]) {
    await choose('data-device', id)
    assert.equal(await at('#wx-platform-title').textContent(), title)
    assert.equal(await at('#platform [data-screens]:visible').getAttribute('data-screens'), id)
    assert.equal(await at('#platform .wx-facts dt').count(), 3)
    assert.equal(await at('#wx-android-game').isVisible(), id === 'cocos')
    assert.equal((await imageSizes(`#platform [data-screens="${id}"] img`)).length, count)
    if (storageAvailable) assert.equal(await stored('platform'), id)
    if (id === 'ios') {
      const links = await at('#platform .wx-facts a').evaluateAll(list => list.map(a => a.href))
      assert.equal(links.length, 3)
      assert.match(links[2], /\/games\/starpatch-pier\/(index\.html)?$/)
      assert.match(links[0], /\/games\/block-skipper\/(index\.html)?$/)
      assert.match(links[1], /\/games\/twigspan-ants\/(index\.html)?$/)
    }
    if (id === 'web') assert.match(await at('#wx-platform-copy').textContent(), /MobileMatch3/)
  }
  assert.match(await at('#wx-platform-copy').textContent(), /Android.*签名.*部署/)
  const color = await at('#platform [data-device="cocos"]').evaluate(async node => {
    // Even a reduced-motion CSS transition can run until the next paint.
    await Promise.all(node.getAnimations().map(animation => animation.finished))
    return getComputedStyle(node).backgroundColor
  })
  assert.equal(color, 'rgb(255, 202, 139)')
  assert.equal(await at('#wx-android-game').getAttribute('href'), '#ai')
  await click('#wx-android-game')
  await page.waitForFunction(() => location.hash === '#ai' && document.querySelector('#ai').getBoundingClientRect().top < innerHeight / 2)
  assert.equal((await imageSizes('#ai .vc-cover')).length, 1)

  await choose('data-step-choice', 0)
  assert.equal((await imageSizes('#ai .vc-stack img')).length, 3)
  await click('#vc-next')
  assert.equal(await at('[data-vc-pane="1"]').isVisible(), true)
  for (const [version, expected] of [[0, [8, 8, 8]], [1, [12, 14, 16, 18, 20]]]) {
    await choose('data-vc-balance', version)
    assert.deepEqual((await at('#vc-counts b').allTextContents()).map(Number), expected)
    assert.match(await at('#vc-total').textContent(), version ? /80 只/ : /24 只/)
  }
  await click('#vc-next')
  assert.equal(await at('[data-vc-pane="2"]').isVisible(), true)
  assert.match(await at('#ai .vc-tasks').textContent(), /2\.6 秒[\s\S]*42 点/)
  await click('#vc-next')
  assert.equal(await at('[data-vc-pane="3"]').isVisible(), true)
  for (const strategy of [0, 1]) {
    await choose('data-vc-support', strategy)
    const cells = (await at('#ai .vc-matrix span').allTextContents()).map(Number)
    assert.equal(cells.length, 32)
    assert.equal(cells.filter(x => x === 5).length, strategy ? 32 : 0)
    if (!strategy) {
      assert.equal(cells.filter(x => x === 2).length, 27)
      assert.equal(cells.filter(x => x === 3).length, 5)
    }
  }
  await click('#vc-next')
  assert.equal(await at('[data-vc-pane="1"]').isVisible(), true)
  await choose('data-step-choice', 0)
  for (const [index, size] of [[390, 844], [720, 1280], [720, 1600], [1018, 614]].entries()) {
    await choose('data-vc-screen', index)
    assert.deepEqual(await imageSizes('#vc-screen-img'), [size])
    assert.ok((await at('#vc-screen-caption').textContent()).includes(size.join(' × ')))
    if (storageAvailable) assert.equal(await stored('data-vc-screen'), String(index))
  }
  console.log('PASS: 04 platforms, 05 workflow, 32 simulations and four screen layouts')
}
