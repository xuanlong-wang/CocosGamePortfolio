import { mountHeader, sections, type Section } from './header'
import { mountGallery } from './gallery'
import { mountLab } from './lab'
import { mountStory } from './story'
import { mountReveals } from './reveal'

const element=(id:string)=>document.getElementById(id)!
const intro=element('intro')
const stage=intro.querySelector<HTMLDivElement>('.sculpture')!
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const active=mountHeader('home')
const header=document.querySelector<HTMLElement>('.home-nav')!
const areas=(Object.keys(sections) as (keyof typeof sections)[]).map(id=>({ id, node:element(id) }))

const selectLab=mountLab(element('lab'))
const selectPlatform=mountStory(element('platform'),element('ai'))
mountGallery(element('works'),element('series'),(id,project)=>{
  if (id==='lab' && project) selectLab(project)
  if (id==='platform') selectPlatform('cocos')
  const target=element(id)
  target.tabIndex=-1
  target.focus({preventScroll:true})
  if(location.hash==='#'+id) target.scrollIntoView()
  else location.hash=id
})

const directCase=new URLSearchParams(location.search).get('case')
if(location.hash==='#lab' && directCase) selectLab(directCase)
if(import.meta.env.MODE!=='portable') {
  element('resume-link').setAttribute('href',import.meta.env.BASE_URL+'resume/')
}

const scenes = areas.map(area=>area.id==='home' ? intro : area.node)
let section:Section='home'
let progress=-1
let hero:ReturnType<typeof import('./sculpture').createSculpture> | undefined

function update() {
  const headerHeight=header.offsetHeight
  const tops=scenes.map(node=>node.getBoundingClientRect().top)
  const edge=headerHeight+(innerHeight-headerHeight)*(reduced.matches ? .24 : .5)
  const bottom=scrollY+innerHeight >= document.documentElement.scrollHeight-3
  const current=bottom?'contact':areas[Math.max(0,tops.filter(y=>y<=edge).length-1)].id
  const amount=reduced.matches ? 1 : Math.max(0,Math.min(1,scrollY/Math.max(1,intro.offsetHeight-headerHeight)))
  if(section!==current) {
    section=current
    active(current)
  }
  header.classList.toggle('scrolled',scrollY>40)
  if (amount!==progress) {
    progress=amount
    hero?.setProgress(progress)
  }
}
let pending=false
function schedule() {
  if (!pending) requestAnimationFrame(()=>{ pending=false; update() })
  pending=true
}
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',schedule)
window.addEventListener('pageshow',schedule)
const observer=new ResizeObserver(schedule)
for (const node of [...scenes,header]) observer.observe(node)

// Resolve deep links after mounting the dynamically sized sections.
const anchor=areas.find(({id})=>'#'+id===location.hash)
if (anchor) {
  const align=()=>anchor.node.scrollIntoView({behavior:'instant'})
  align()
  // Reloading during a smooth jump can restore the old scroll position
  // after the initial fragment lookup. Preserve browser back/forward history.
  const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (navigation?.type==='reload') {
    window.addEventListener('pageshow',()=>requestAnimationFrame(()=>{
      if (location.hash==='#'+anchor.id) align()
    }),{once:true})
  }
}
let requested=false
function motionChanged() {
  update()
  if (!reduced.matches && !requested) {
    requested=true
    import('./sculpture').then(({createSculpture})=>{
      hero=createSculpture(stage)
      hero?.setProgress(progress)
    }).catch(()=>stage.classList.remove('active'))
  }
}
reduced.addEventListener('change',motionChanged)
motionChanged()
mountReveals(reduced)
