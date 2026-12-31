const assert = require('node:assert/strict')

const cases = [
  ['Block Skipper', '横竖两线各缺一格', '10 + 10 − 1 = 19 格', 'Board.swift'],
  ['MobileMatch3', '三支箭头 · 一个出口', '离场顺序　C → B → A', '死锁'],
  ['Twigspan Ants', '两只工蚁 · 两个候选目标', '各自预留一个目标', '可达'],
  ['Block Isle Solitaire', '直飞 · 消耗 2 滴，剩余 1 滴', '绕飞 · 消耗 3 滴，获得邮票', '花色'],
  ['僵尸清除计划', '占用运输道路 · 禁建', '道路畅通 · 位置可建', 'Placement.ts'],
]

module.exports = async page => {
  const lab = page.locator('#lab')
  const action = lab.locator('#wx-action')
  const explain = lab.locator('#wx-explain')
  const answer = lab.locator('#wx-how')
  const status = lab.locator('#wx-status')
  const svg = lab.locator('#wx-demo')
  const tabs = lab.locator('[data-demo]')
  const results = []
  await action.waitFor({state: 'visible', timeout: 8000})
  assert.equal(await lab.locator('[data-demo]:visible').count(), cases.length + 1)
  await lab.evaluate(section => section.scrollIntoView({behavior: 'instant'}))
  const checkActiveIcons = async () => {
    const icons = lab.locator('#wx-thumb, [data-demo]:not([hidden]) img')
    await page.waitForFunction(() => [...document.querySelectorAll('#wx-thumb, [data-demo]:not([hidden]) img')].every(img => img.src))
    await icons.evaluateAll(images => Promise.all(images.map(img => img.decode())))
  }
  await checkActiveIcons()
  for (const format of ['试玩广告','完整游戏']) {
    await lab.locator('[data-format="'+format+'"]').click()
    await checkActiveIcons()
  }
  const select = async index => {
    const tab = tabs.nth(index)
    await tab.click()
    // Finish any in-progress phone scroll before the next pointer action.
    await lab.evaluate(section => section.scrollIntoView({behavior: 'instant'}))
    assert.equal(await tab.getAttribute('aria-pressed'), 'true')
    assert.equal(await lab.locator('[data-demo][aria-pressed=true]').count(), 1)
    assert.equal(await explain.getAttribute('aria-expanded'), 'false')
    assert.ok(await answer.isHidden())
    assert.equal(await status.textContent(), cases[index][1])
  }
  for (const [i, [name, before, after, keyword]] of cases.entries()) {
    await select(i)
    assert.ok((await lab.locator('#wx-game-name').textContent()).startsWith(name + ' · '))
    assert.equal(await lab.locator('#wx-thumb').getAttribute('src'), await tabs.nth(i).locator('img').getAttribute('src'))
    assert.equal(await lab.getAttribute('data-tower'), String(i === 4))
    assert.ok(await svg.isVisible())
    assert.ok(await svg.locator('*').count() > 20)
    const initial = await svg.innerHTML()
    const label = await action.textContent()
    // Exercise real button keyboard activation, including cross-section key handling.
    await action.press('Enter')
    assert.equal(await status.textContent(), after)
    assert.notEqual(await svg.innerHTML(), initial)
    assert.notEqual(await action.textContent(), label)
    await explain.press('Space')
    assert.equal(await explain.getAttribute('aria-expanded'), 'true')
    assert.ok(await answer.isVisible())
    assert.ok((await answer.textContent()).includes(keyword))
    await explain.click()
    assert.ok(await answer.isHidden())
    await action.click()
    assert.equal(await status.textContent(), before)
    assert.equal(await action.textContent(), label)
    assert.equal(await svg.innerHTML(), initial)
    // Leave both controls active, then verify that selecting the next case clears them.
    await action.click()
    await explain.click()
    assert.equal(await status.textContent(), after)
    assert.ok(await answer.isVisible())
    const overflow = await lab.evaluate(section => section.scrollWidth - section.clientWidth)
    assert.ok(overflow <= 1, name + ' horizontal overflow ' + overflow)
    results.push({ name, result: after })
  }
  await tabs.nth(5).click()
  await lab.evaluate(section => section.scrollIntoView({behavior: 'instant'}))
  assert.match(await lab.locator('#wx-game-name').textContent(), /Starpatch Pier/)
  assert.equal(await explain.getAttribute('aria-expanded'), 'false')
  const cells = lab.locator('#wx-star-group')
  for (const branch of ['power', 'freeze']) {
    assert.match(await status.innerText(), /点选相连的黄星/)
    assert.match(await svg.textContent(), /36\.0 s/)
    if (branch === 'power') await cells.click()
    else await action.press('Enter')
    assert.match(await status.textContent(), /7 发 · \+245 分 · \+3\.5 秒/)
    if (branch === 'power') await cells.click()
    else await action.press('Space')
    assert.match(await status.textContent(), /93 颗/)
    assert.match(await svg.textContent(), /245.*39\.5 s/s)
    assert.equal(await lab.locator('[data-upgrade]:visible').count(), 2)
    await lab.locator('[data-upgrade="'+branch+'"]').click()
    assert.match(await svg.textContent(), branch === 'power' ? /0\.75 秒/ : /冻结 8 秒/)
    assert(await lab.locator('#wx-upgrades').isHidden())
    await action.click()
  }
  await explain.click()
  assert.match(await answer.textContent(), /StarRound\.swift/)
  results.push({ name: 'Starpatch Pier', result: '7 shots, 245 points, power and freeze' })
  await select(0)
  return results
}
