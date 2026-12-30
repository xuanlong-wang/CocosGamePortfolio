import { projects } from './projects'
import { mountReleases } from './releases'

export const collections = [
  { name:'全部作品', filterLabel:'全部', items:projects },
  { name:'Cocos', filterLabel:'Cocos', items:projects.filter(p=>p.engine==='Cocos Creator' && p.format==='完整游戏') },
  { name:'Unity', items:projects.filter(p=>p.engine==='Unity'), topic:0, color:'#8de9ff' },
  { name:'iOS 原生', filterLabel:'iOS 原生', items:projects.filter(p=>p.engine==='iOS 原生') },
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
  mountReleases(root,projects)
}
