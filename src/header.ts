import { mountSound } from './sound'

export const sections = {
  home:'首页', works:'作品集', series:'作品专题', lab:'技术拆解',
  platform:'多端开发', ai:'AI 协作', contact:'简历与联系',
} as const
export type Section = keyof typeof sections | 'resume'

export function mountHeader(current: Section, contentReady?: Promise<void>) {
  const nav = document.createElement('header')
  nav.className = 'site-header'
  const local = import.meta.env.MODE === 'portable'
  const base = local && current === 'resume' ? '../' : import.meta.env.BASE_URL
  const entry = local ? 'index.html' : ''
  const home = current === 'resume' ? base + entry : ''
  nav.innerHTML = `
  <a class="site-mark" href="${home}#home" aria-label="王璇珑 · 个人首页"><img src="${base}mark.svg" alt="" /></a>
  <nav aria-label="主导航">
    <a data-page="home" href="${home}#home">首页</a>
    <a data-page="works" href="${home}#works">作品集</a>
    <a data-page="resume" href="${base}resume/${entry}">简历
      <svg viewBox="0 0 18 18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.65" d="M2 16 16 2M2 2h14v14"/></svg>
    </a>
  </nav>`
  if (current !== 'resume') {
    nav.classList.add('home-nav')
    nav.querySelector('nav')!.innerHTML = Object.entries(sections).map(([key, label]) =>
      `<a data-page="${key}" href="#${key}">${label}${key === 'contact' ? nav.querySelector('svg')!.outerHTML : ''}</a>`
    ).join('')
    const links=nav.querySelector('nav')!
    links.id='home-links'
    const name=document.createElement('span')
    name.className='entry-name'
    name.textContent='王璇珑'
    nav.querySelector('.site-mark')!.after(name)
    const menu=document.createElement('button')
    menu.type='button'
    menu.className='home-menu'
    menu.setAttribute('aria-label','菜单')
    menu.setAttribute('aria-controls',links.id)
    menu.setAttribute('aria-expanded','false')
    links.before(menu)
    function close(){menu.setAttribute('aria-expanded','false')}
    menu.onclick=()=>menu.setAttribute('aria-expanded',String(menu.getAttribute('aria-expanded')!=='true'))
    links.addEventListener('click',close)
    nav.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
        event.preventDefault()
        close()
        menu.focus({preventScroll:true})
      }
    })
    document.addEventListener('pointerdown',event=>{
      if(!menu.contains(event.target as Node)&&!links.contains(event.target as Node))close()
    })
    nav.addEventListener('focusout',event=>{
      if(event.relatedTarget&&!nav.contains(event.relatedTarget as Node))close()
    })
    matchMedia('(max-width:730px)').addEventListener('change',close)
  }
  document.body.prepend(nav)
  mountSound(undefined, contentReady)
  function setActive(page: Section) {
    nav.querySelectorAll('nav a').forEach(a => {
      if (a.getAttribute('data-page') === page) a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    })
  }
  setActive(current)
  return setActive
}
