import { projects, zombieCleanup, type Project } from './projects'
import { playables as recordedAds } from './playables'
import { createOrbit } from './orbit'
import { playCue } from './sound'
import { collections, mountCollections } from './collections'
import { releaseChannels } from './releases'

const genres = ['全部玩法', ...new Set(projects.flatMap(p=>p.genres))]
const platforms = ['全部','Android','iOS','Web']
const dimensions = ['全部','2D','3D']
const channels = releaseChannels(projects)
const art = import.meta.env.BASE_URL + 'images/'
const defaults = {collection:0, genre:0, os:0, dimension:0, store:0, layout:0, panel:false, brief:false, scene:0, id:zombieCleanup.id}
const key = 'portfolio.gallery.v4'

function restore() {
  try {
    const saved=JSON.parse(sessionStorage.getItem(key) || 'null')
    const project = projects.find(p=>p.id===saved?.id)
    if (project && [collections, genres, platforms, dimensions, channels, [0,1], project.scenes].every((list,i)=>{
      const value=saved[['collection','genre','os','dimension','store','layout','scene'][i]]
      return Number.isInteger(value) && value>=0 && value<list.length
    })) return {...defaults, ...saved} as typeof defaults
  } catch { /* Browsing and filtering do not depend on storage. */ }
  return {...defaults}
}

export function mountGallery(root:HTMLElement, series:HTMLElement, go:(id:'works'|'lab'|'platform', project?:string)=>void) {
  const view = restore()
  const params = new URLSearchParams(location.search)
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const adGroup = collections.findIndex(group=>group.name==='试玩广告')
  const ads = collections[adGroup].items
  // A session from the previous catalogue can have an ad selected under Cocos.
  if (collections[view.collection].name==='Cocos' && ads.some(p=>p.id===view.id)) {
    Object.assign(view,{collection:adGroup,os:0,store:0})
  }
  const requested = projects.find(p=>p.id===params.get(location.hash==='#lab' ? 'case' : 'work'))
  if (navigation?.type !== 'back_forward') {
    if (location.hash === '#works' && params.get('collection') === 'playable') {
      const ad = requested?.format==='试玩广告' ? requested : ads[0]
      Object.assign(view, defaults, {collection:adGroup, id:ad?.id ?? defaults.id})
    } else if (requested && requested.id!==view.id && ['#works','#lab'].includes(location.hash)) {
      Object.assign(view, defaults, {collection:requested.format==='试玩广告' ? adGroup : 0, id:requested.id})
    }
  }
  const get = <T extends HTMLElement = HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const all = (selector:string)=>Array.from(root.querySelectorAll<HTMLButtonElement>(selector))
  const stage=get('.wx-orbit')
  const genreRow=get('.wx-genres')
  const filter=get('.wx-filter')
  const brief=get('#wx-work-brief')
  const toggle=get('#wx-project')
  const scene=get<HTMLImageElement>('#wx-scene-picture')
  const campaign=get('#wx-campaign')
  const trial=get<HTMLAnchorElement>('.wx-preview')
  const counter=get('.wx-index')
  let results:Project[]=[]
  let selected: Project | undefined
  const orbit=createOrbit(stage, index=>{
    view.brief=false
    view.scene=0
    select(results[index])
  })

  function save() {
    try { sessionStorage.setItem(key,JSON.stringify(view)) } catch { /* Private browsing */ }
  }
  function mark(name:string,index:number) {
    all(`[data-${name}]`).forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
  }
  function options(container:string,key:string,labels:string[],pick:(index:number)=>void) {
    labels.forEach((label,i)=>{
      const button=document.createElement('button')
      button.dataset[key]=String(i)
      button.textContent=label
      if (key==='collection') {
        const count=collections[i].items.length
        button.setAttribute('aria-label',`${label}，${count} 款`)
        button.setAttribute('aria-controls',stage.id)
        const small=document.createElement('small')
        small.textContent=String(count)
        button.append(small)
      }
      button.addEventListener('click',()=>pick(i))
      if(key==='genre') filter.before(button)
      else get(container).append(button)
    })
  }
  function showScene(index:number) {
    if (!selected) return
    const [,path,alt,text]=selected.scenes[index]
    view.scene=index
    scene.src=art+selected.id+'/'+path+'.webp'
    scene.alt=selected.title+' · '+alt
    get('#wx-scene-desc').textContent=text
    mark('scene',index)
    save()
  }
  function showBrief(open:boolean, reveal=false) {
    view.brief=!!selected && open
    orbit.hold(view.brief || view.panel)
    if (reveal) playCue(view.brief ? 'open' : 'close')
    brief.hidden=!view.brief
    toggle.setAttribute('aria-expanded',String(view.brief))
    toggle.textContent=view.brief?'收起作品 ↑':'查看作品 ↓'
    if(view.brief && selected) {
      get('#wx-work-title').textContent=selected.title
      get('.wx-brief-head h3').textContent=selected.headline
      get('.wx-brief-head p').textContent=selected.description
      const platform=selected.engine==='iOS 原生' ? '' : selected.platforms.join(' / ')
      const engine=[selected.engine,selected.engineVersion].filter(Boolean).join(' ')
      const ad=selected.format==='试玩广告'
      get('#wx-stack').textContent=[ad ? selected.dimension+' 试玩广告' : '',platform,engine,selected.stack].filter(Boolean).join(' · ')
      get('#wx-released').hidden=!selected.stores.length
      get('#wx-released span').textContent=selected.stores.join(' · ')
      const detail=get<HTMLAnchorElement>('#wx-official')
      detail.href=selected.href
      detail.textContent=recordedAds.some(item=>item===selected) ? '查看实录与详情 ↗' : '进入官网 ↗'
      get('#wx-to-example').hidden=selected.hasLab===false
      get('#wx-to-android').hidden=selected!==zombieCleanup
      campaign.replaceChildren()
      options('#wx-campaign','scene',selected.scenes.map(([label])=>label),showScene)
      showScene(view.scene)
      if (reveal) {
        const bar=get('.wx-ring-bottom')
        const header=document.querySelector<HTMLElement>('.home-nav')!.offsetHeight
        const top=bar.getBoundingClientRect().top
        if (top<header || brief.getBoundingClientRect().bottom>innerHeight) {
          const fits=scene.getBoundingClientRect().bottom-top <= innerHeight-header-16
          const target=fits ? bar : brief
          target.scrollIntoView({block:'start'})
        }
      }
    } else save()
  }
  function select(project?: Project) {
    selected=project
    if (project) {
      if (project.id!==view.id) view.scene=0
      view.id=project.id
    }
    const group=collections[view.collection]
    root.style.setProperty('--wx-work-color',project?.color || group.color || 'var(--pop)')
    all('[data-work]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.work===project?.id)))
    if (project) get('.wx-index span').textContent=String(results.indexOf(project)+1).padStart(2,'0')
    get('.wx-switchtitle strong').textContent=project?.title || group.name
    get('.wx-actions').hidden=get('.wx-highlight').hidden=trial.hidden=!project
    get('.wx-highlight').textContent=project===zombieCleanup ? 'Android · Cocos Creator · 2D 末日像素风'
      : project?.format==='试玩广告' ? '试玩广告 · '+project.dimension+' '+project.genres[0]+' · '+project.engine
      : project ? project.genres.join(' / ')+' · '+project.engine : ''
    if (project) {
      trial.href=project.demoUrl
      trial.setAttribute('aria-label',`Web 试玩《${project.title}》`)
    } else trial.removeAttribute('href')
    showBrief(view.brief)
  }

  function card(project:Project,index:number) {
    const b=document.createElement('button')
    b.dataset.work=project.id
    b.setAttribute('aria-label',project.title)
    const image=new Image()
    image.alt=''
    image.src=project.icon
    image.draggable=false
    b.append(image)
    if (project===zombieCleanup) {
      image.className='wx-chopper'
      const logo=new Image()
      logo.className='wx-game-logo'
      logo.src=art+project.id+'/title.webp'
      logo.alt=''
      b.append(logo)
    }
    b.addEventListener('click',()=>{
      if(project===selected) showBrief(!view.brief,true)
      else {
        orbit.select(index)
        if (view.layout===1) showBrief(true,true)
      }
    })
    return b
  }

  // Keep the main filters on one row for large collections. The active
  // genre always remains reachable when the expanded filter list collapses.
  function fitGenres() {
    const width=genreRow.clientWidth
    const available=all('[data-genre]:not([hidden])')
    const limit=width<390?3:width<510?4:width<670?5:width<880?7:9
    const compact=!view.panel && available.length>Math.max(6,limit)
    const active=available.findIndex(b=>b.getAttribute('aria-pressed')==='true')
    genreRow.classList.toggle('wx-compact',compact)
    available.forEach((b,i)=>{
      b.classList.toggle('wx-extra',i!==active && i>=limit-Number(active>=limit))
    })
  }
  new ResizeObserver(fitGenres).observe(genreRow)

  function render() {
    const group=collections[view.collection]
    const valid=group.items.length>0
    const channel=channels[view.store]
    results=group.items.filter(project=>
      (!view.genre || project.genres.includes(genres[view.genre])) &&
      (!view.os || project.platforms.includes(platforms[view.os])) &&
      (!view.dimension || project.dimension===dimensions[view.dimension]) &&
      (!view.store || (channel==='Web 试玩' ? !!project.demoUrl : project.stores.includes(channel)))
    )
    const count=results.length
    const current=results.find(p=>p.id===view.id) || results[0]
    root.dataset.empty=String(!count)
    root.dataset.category=String(view.collection)
    root.dataset.focus=String(count===1 && current===zombieCleanup && !view.layout)
    root.style.setProperty('--glint',group.color || 'var(--pop)')
    for(const key of ['collection','genre','os','dimension','store','layout'] as const) mark(key,view[key])
    genreRow.hidden=!valid
    all('[data-genre]').forEach((b,i)=>{
      b.hidden=!!i && !group.items.some(p=>p.genres.includes(genres[i]))
    })
    fitGenres()
    get('#wx-destinations').hidden=!valid || !view.panel
    filter.setAttribute('aria-expanded',String(view.panel))
    get('.wx-dimensions').hidden=!group.items.some(p=>p.dimension==='3D')
    get('#wx-destinations .wx-switch:first-child').hidden=view.collection===adGroup
    get('#wx-destinations .wx-switch:last-child').hidden=view.collection===adGroup
    const filters=Number(!!view.os)+Number(!!view.store)+Number(!!view.dimension)
    filter.classList.toggle('wx-applied',filters>0)
    get('.wx-filter span').textContent=view.panel?'收起':filters?'筛选 · '+filters:'筛选'
    get('.wx-activate').hidden=valid
    const shine=get('.wx-shine')
    shine.hidden=valid
    shine.querySelector('svg')?.remove()
    if(!valid) {
      const art=series.querySelector(`[data-topic="${group.topic}"] svg`)?.cloneNode(true) as SVGElement|undefined
      if (art) {
        art.removeAttribute('class')
        art.querySelectorAll('defs').forEach(el=>el.remove())
        art.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
        shine.append(art)
      }
    }
    get('.wx-switchtitle').hidden=valid && !count
    get('.wx-none').hidden=get('#wx-reset').hidden=!valid || !!count
    get('#wx-show-all').hidden=valid
    get('.wx-ring-bottom .wx-switch').hidden=!count || group.items.length<2
    all('[data-turn]').forEach(b=>b.hidden=count<2)
    counter.hidden=count<2
    get('.wx-index span:last-child').textContent=String(count).padStart(2,'0')
    all('[data-work]').forEach(b=>b.remove())
    stage.append(...results.map(card))
    orbit.reset(results.indexOf(current),view.layout===1)
    select(current)
  }

  function switchGroup(index:number) {
    Object.assign(view,defaults,{collection:index,id:view.id})
    render()
  }
  function setFilter(key:'genre'|'os'|'dimension'|'store',value:number) {
    view[key]=value
    view.brief=false
    view.scene=0
    render()
  }
  options('.wx-collections','collection',collections.map(g=>g.name),switchGroup)
  options('.wx-genres','genre',genres,i=>setFilter('genre',i))
  options('#wx-destinations .wx-switch:first-child','os',platforms,i=>setFilter('os',i))
  options('.wx-dimensions','dimension',dimensions,i=>setFilter('dimension',i))
  options('#wx-destinations .wx-switch:last-child','store',channels,i=>setFilter('store',i))
  filter.addEventListener('click',()=>{ view.panel=!view.panel; render() })
  get('#wx-reset').addEventListener('click',()=>{
    Object.assign(view,{genre:0,os:0,dimension:0,store:0,panel:false})
    render()
    filter.focus({preventScroll:true})
  })
  get('#wx-show-all').addEventListener('click',()=>switchGroup(0))
  all('[data-layout]').forEach((b,i)=>b.addEventListener('click',()=>{ view.layout=i; render() }))
  all('[data-turn]').forEach(b=>b.addEventListener('click',()=>orbit.move(Number(b.dataset.turn))))
  get('#wx-playback').addEventListener('click',()=>{
    orbit.togglePlayback()
    if (view.panel) {
      view.panel=view.brief=false
      render()
    } else if (view.brief) showBrief(false)
  })
  toggle.addEventListener('click',()=>showBrief(!view.brief,true))
  get('#wx-to-example').addEventListener('click',()=>go('lab',selected?.id))
  get('#wx-to-android').addEventListener('click',()=>go('platform'))
  root.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey) return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const step=e.key==='ArrowLeft'?-1:1
      if (campaign.contains(e.target as Node) && selected) {
        e.preventDefault()
        const count=selected.scenes.length
        playCue('filter')
        showScene((view.scene+step+count)%count)
        all('[data-scene]')[view.scene].focus({preventScroll:true})
        return
      }
      if (results.length<2) return
      e.preventDefault()
      orbit.move(step)
    }
  })
  mountCollections(series,index=>{ switchGroup(index); go('works') })
  render()
}
