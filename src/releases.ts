import type { Project } from './projects'
import { mountReleaseScroll } from './release-scroll'

const overseas = ['App Store', 'Google Play', 'TikTok']
const domestic = ['抖音小游戏', 'TapTap']

export function releaseChannels(projects: Project[]) {
  // Keep the saved index of Web 试玩 when a domestic release is added.
  const available = domestic.filter(store => projects.some(p => p.stores.includes(store)))
  return ['全部', ...overseas, 'Web 试玩', ...available]
}

function createMarket(name:string, stores:string[], projects:Project[]) {
  const entries = projects.filter(p=>stores.some(store=>p.stores.includes(store)))
  const head = document.createElement('thead')
  const body = document.createElement('tbody')
  const labels = head.insertRow()
  for (const text of ['作品 · ' + entries.length + ' 款', ...stores]) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.textContent = text
    labels.append(th)
  }
  for (const project of entries) {
    const row = body.insertRow()
    row.innerHTML = '<th scope="row"><div class="wx-row"><img alt=""></div></th>'
    row.querySelector('img')!.src = project.icon
    row.querySelector('div')!.append(project.title)
    for (const store of stores) {
      const cell = row.insertCell()
      const released = project.stores.includes(store)
      cell.textContent = released ? '✓' : '—'
      cell.setAttribute('aria-label',released ? '已发行' : '未列入发行记录')
      if (!released) cell.classList.add('wx-no')
    }
  }
  return { name, head, body, top:0 }
}

export function mountReleases(root: HTMLElement, projects: Project[]) {
  const get = <T extends HTMLElement = HTMLElement>(s:string) => root.querySelector<T>(s)!
  const card = get('[data-topic="3"]')
  const drawer = get('#wx-drawer')
  const list = get('#wx-release-list')
  const scroll = get('#wx-release-scroll')
  const table = get<HTMLTableElement>('.wx-map')
  const tabs = root.querySelectorAll<HTMLButtonElement>('[data-market]')
  const markets = [createMarket('海外',overseas,projects),createMarket('国内',domestic,projects)]
  const loop = mountReleaseScroll(scroll,table,get<HTMLButtonElement>('#wx-release-toggle'))
  let current = markets[0]

  function showMarket(index:number) {
    loop.stop()
    current.top = scroll.scrollTop
    current = markets[index]
    const { name, head, body } = current
    const count = body.rows.length
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)))
    get('#wx-drawer-title').textContent = name + (count ? '发行记录' : '上线经历')
    list.hidden = !count
    get('#wx-note').hidden = index!==1 || !!count
    table.replaceChildren(head,body)
    // Each market keeps its own row order and reading position.
    scroll.style.setProperty('--visible-rows',String(Math.min(10,Math.max(5,count-2))))
    scroll.scrollTop = current.top
    loop.measure()
  }

  function setOpen(open:boolean) {
    if (!open) loop.stop()
    card.setAttribute('aria-expanded',String(open))
    get('[data-topic="3"] .wx-open').textContent = open ? '−' : '↗'
    drawer.hidden = !open
    if (open) loop.measure()
  }
  card.addEventListener('click',()=>{
    setOpen(drawer.hidden)
    if (!drawer.hidden) drawer.scrollIntoView({block:'nearest'})
  })
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{
    if (markets[i] !== current) showMarket(i)
  }))
  showMarket(0)
  setOpen(true)
}
