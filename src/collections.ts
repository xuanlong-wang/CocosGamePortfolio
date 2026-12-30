import { projects } from './projects'

export const stores = ['App Store','Google Play','TikTok']
export const collections = [
  { name:'全部作品', items:projects },
  { name:'Cocos', items:projects.filter(p=>p.engine==='Cocos Creator' && p.format==='完整游戏') },
  { name:'Unity', items:projects.filter(p=>p.engine==='Unity'), topic:0, color:'#8de9ff' },
  { name:'iOS 原生', items:projects.filter(p=>p.engine==='iOS 原生') },
  { name:'试玩广告', items:projects.filter(p=>p.format==='试玩广告'), topic:2, color:'#e3a8ff' },
  { name:'大型特色游戏', items:projects.filter(p=>p.featured), topic:1, color:'#ffb35b' },
]

export function mountCollections(root:HTMLElement, choose:(index:number)=>void) {
  const get = (s:string)=>root.querySelector<HTMLElement>(s)!
  collections.forEach(({topic,items},i)=>{
    if (topic === undefined) return
    const card = get(`[data-topic="${topic}"]`)
    const title = items.length===1 ? items[0].title+'　·　' : ''
    card.querySelector('.wx-status')!.textContent = items.length ? title + items.length + ' 款' : '作品待收录'
    card.addEventListener('click',()=>choose(i))
  })
  const grid = get('#wx-meridians')
  for (let i=-4;i<=4;i++) {
    const r=Math.sqrt(62*62-(i*12.4)**2)
    const ellipse=(rx:number,ry:number,cy=0)=>{
      const e=document.createElementNS('http://www.w3.org/2000/svg','ellipse')
      e.setAttribute('rx',String(rx))
      e.setAttribute('ry',String(ry))
      e.setAttribute('cy',String(cy))
      grid.append(e)
    }
    ellipse(r,r*.16,i*12.4)
    if(i>0) ellipse(62*Math.sin(i*.32),62)
  }
  const release = get('[data-topic="3"]')
  const drawer = get('#wx-drawer')
  const head = get('.wx-map thead')
  const body = get('.wx-map tbody')
  head.innerHTML = '<tr><th>作品</th>'+stores.map(name=>`<th>${name}</th>`).join('')+'</tr>'
  projects.filter(p=>p.stores.length>0).forEach(project=>{
    const row=document.createElement('tr')
    row.innerHTML='<th scope="row"><div class="wx-row"><img alt=""></div></th>'
    row.querySelector('img')!.src = project.icon
    row.querySelector('div')!.append(project.title)
    stores.forEach(store=>{
      const cell=row.insertCell()
      const sent=project.stores.includes(store)
      cell.textContent=sent?'✓':'—'
      cell.setAttribute('aria-label',sent?'已上传':'未上传')
      if (!sent) cell.classList.add('wx-no')
    })
    body.append(row)
  })
  function setOpen(open:boolean) {
    release.setAttribute('aria-expanded',String(open))
    release.querySelector('.wx-open')!.textContent=open?'−':'↗'
    drawer.hidden=!open
  }
  function market(index:number) {
    root.querySelectorAll('[data-market]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
    get('#wx-drawer-title').textContent=index?'国内上线经历':'海外同步上传'
    get('#wx-overseas').hidden=!!index
    get('#wx-note').hidden=!index
  }
  release.addEventListener('click',()=>{
    setOpen(drawer.hidden)
    if (!drawer.hidden) drawer.scrollIntoView({block:'nearest'})
  })
  root.querySelectorAll('[data-market]').forEach((b,i)=>b.addEventListener('click',()=>market(i)))
  market(0)
  setOpen(true)
}
