import { playables } from './playables'
import { adCases } from './playable-cases'
import { lazyPictures } from './nearby'
import { mountSound, playCue } from './sound'

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const index = playables.findIndex(item => item.id === document.body.dataset.playable)
const ad = playables[index]
const example = adCases.find(item => item.id === ad.id)!
const root = import.meta.env.MODE === 'portable' ? '../../' : import.meta.env.BASE_URL
const entry = import.meta.env.MODE === 'portable' ? 'index.html' : ''
const media = root + 'images/' + ad.id + '/'
const next = playables[(index + 1) % playables.length]
const previous = playables[(index + playables.length - 1) % playables.length]
const page = (id: string) => root + 'games/' + id + '/' + entry
const digits = (n: number) => String(n).padStart(2, '0')
const number = digits(index + 1) + ' / ' + digits(playables.length)

document.body.style.setProperty('--accent', ad.color)
get<HTMLAnchorElement>('.back').href = root + entry + '?work=' + ad.id + '#works'
get('header').insertAdjacentHTML('beforeend', `
  <nav aria-label="切换试玩广告">
    <a href="${page(previous.id)}" aria-label="上一款，${previous.title}" title="${previous.title}">←</a>
    <span>${number}</span>
    <a href="${page(next.id)}" aria-label="下一款，${next.title}" title="${next.title}">→</a>
  </nav>`)
get('h1').insertAdjacentHTML('beforebegin', `
  <div class="eyebrow">${ad.name}</div>`)
get('h1').insertAdjacentHTML('afterend', `
  <div class="ad-meta">试玩广告 <i></i> ${ad.dimension} ${ad.genre} <i></i> Cocos Creator</div>`)
get('.ad-actions').insertAdjacentHTML('beforeend', `
  <button type="button" id="watch"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3L17 10L5 17Z"/></svg>实机录屏</button>
  <button type="button" data-dialog="qr" aria-label="手机扫码试玩" title="手机扫码试玩">
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM11 12h4v3h3v4M12 16v3M18 11v2"/></svg>
  </button>`)
get('.ad-hero').insertAdjacentHTML('beforeend', '<a class="ad-below" href="#shots">实机画面与海报　↓</a>')
get('main').insertAdjacentHTML('beforeend', `
  <section class="ad-wrap" id="shots">
    <div class="eyebrow">01 / 玩法与画面</div>
    <h2>${ad.headline}</h2>
    <div class="ad-stills">
      ${ad.scenes.map(([label, path, alt, text],i)=>`
        <figure>
          <button type="button" class="shot" aria-label="放大查看${label}">
            <img width="540" height="960" data-src="${media}${path}.webp" alt="${alt}">
            <span aria-hidden="true">＋</span>
          </button>
          <figcaption><strong>${digits(i+1)}　${label}</strong>${text}</figcaption>
        </figure>`).join('')}
    </div>
    <div class="ad-level">
      <div><strong>第二关</strong><p>${ad.second}</p></div>
      <a href="${ad.demoUrl}?v=B" target="_blank" rel="noopener noreferrer">挑战第二关 ↗</a>
    </div>
  </section>
  <section class="ad-wrap ad-tech">
    <div>
      <div class="eyebrow">02 / 技术拆解</div>
      <h2>${example.principle}</h2>
      <p>${example.explanation}</p>
      <a class="ad-case" href="${root}${entry}?case=${ad.id}#lab">动手试试 · ${example.topic} ↗</a>
    </div>
    <dl>
      <div><dt>开发</dt><dd>${ad.engine} ${ad.engineVersion}</dd></div>
      <div><dt>渲染</dt><dd>${ad.dimension === '3D' ? '3D 网格 · Canvas 界面' : 'Canvas 2D · 动态纹理'}</dd></div>
      <div><dt>语言</dt><dd>${ad.stack}</dd></div>
      <div><dt>Web 包</dt><dd>单文件 HTML · ${(ad.bytes/1e6).toFixed(2)} MB</dd></div>
    </dl>
  </section>
  <footer class="ad-wrap">
    <a href="${root}${entry}?collection=playable&work=${ad.id}#works">← 试玩广告作品集</a>
    <a href="${page(next.id)}"><img width="64" height="64" data-src="${root}images/${next.id}/icon.webp" alt=""><span><small>下一款</small>${next.title} →</span></a>
  </footer>
  <dialog aria-labelledby="ad-caption">
    <button type="button" class="close" aria-label="关闭">×</button>
    <div class="ad-lightbox">
      <img id="ad-still" alt="" hidden>
      <video controls muted playsinline preload="none" aria-label="${ad.title}实机录屏" hidden></video>
      <div class="ad-caption-row">
        <button type="button" aria-label="上一张" data-step="-1">←</button>
        <span id="ad-caption" aria-live="polite"></span>
        <button type="button" aria-label="下一张" data-step="1">→</button>
      </div>
    </div>
  </dialog>`)

lazyPictures()
mountSound()
const viewer = get<HTMLDialogElement>('dialog')
const picture = get<HTMLImageElement>('#ad-still')
const movie = get<HTMLVideoElement>('video')
const caption = get('#ad-caption')
const steps = viewer.querySelectorAll<HTMLButtonElement>('[data-step]')
let current = 0

function open(mode: 'movie' | 'qr' | 'shot', position = 0) {
  current = (position + ad.scenes.length) % ad.scenes.length
  const [label,path,alt] = ad.scenes[current]
  for (const step of steps) step.hidden = mode !== 'shot'
  movie.hidden = mode !== 'movie'
  picture.hidden = mode === 'movie'
  if (mode === 'movie') {
    caption.textContent = ad.title + ' · 实机录屏'
    movie.poster = media + 'start.webp'
    movie.src = media + 'recording.mp4'
  } else {
    const qr = mode === 'qr'
    caption.textContent = qr ? '用手机扫码试玩《' + ad.title + '》' : label + '　' + (current+1) + ' / ' + ad.scenes.length
    picture.src = media + (qr ? 'qr.png' : path+'.webp')
    picture.alt = qr ? ad.title+' 网页试玩二维码' : alt
  }
  viewer.dataset.mode = mode
  if (!viewer.open) viewer.showModal()
  else playCue('filter')
  if (mode === 'movie') void movie.play().catch(()=>{ /* Native controls remain available. */ })
}

document.querySelectorAll<HTMLButtonElement>('.shot').forEach((btn,i) => btn.onclick = () => open('shot',i))
get('#watch').onclick = () => open('movie')
get('[data-dialog="qr"]').onclick = () => open('qr')
get('.close').onclick = () => viewer.close()
steps.forEach(btn => btn.onclick = () => open('shot', current + Number(btn.dataset.step)))
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close() })
viewer.addEventListener('keydown', e => {
  if (viewer.dataset.mode !== 'shot' || !['ArrowRight','ArrowLeft'].includes(e.key)) return
  e.preventDefault()
  open('shot', current + (e.key === 'ArrowRight' ? 1 : -1))
})
viewer.addEventListener('close', () => {
  if (movie.hasAttribute('src')) {
    movie.pause()
    movie.removeAttribute('src')
    movie.load()
  }
})
