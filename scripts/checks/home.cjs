// Browser actions shared by the home page regression checks.
async function openPortfolio(page) {
  await page.getByRole('button',{name:'打开作品集'}).click()
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-entry'))
}

async function openMenu(page) {
  const menu = page.locator('.home-menu')
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') {
    await menu.click()
  }
}

async function navigateHome(page, id) {
  await openMenu(page)
  await page.locator('.home-nav [data-page="' + id + '"]').click()
}

module.exports = { openPortfolio, openMenu, navigateHome }
