import { pierBoard, pierVolley } from './lab-rules'

export type PierPhase = 'ready' | 'aim' | 'upgrade' | 'power' | 'freeze'
const art = import.meta.env.BASE_URL + 'images/starpatch-pier/'
export const volley = pierVolley(34)
const palette: Record<string, string> = { R:'#fb456f', G:'#34d7a8', Y:'#ffbd16', P:'#b784ff', B:'#32baff' }
const star = 'M0 -19 Q2 -19 6 -7 L18 -6 Q22 -6 18 -2 L10 5 L12 17 Q12 20 8 17 L0 12 L-9 17 Q-13 20 -12 15 L-10 5 L-19 -3 Q-22 -6 -17 -6 L-6 -7 Q-2 -19 0 -19'

function board(aim: boolean) {
  let out = ''
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      const cell = (y + 2) * 10 + x + 2
      const yellow = volley.group.has(cell)
      const color = palette[pierBoard[cell]]
      const light = yellow && aim
      out += `<g transform="translate(${124 + x*58} ${121 + y*58})" opacity="${yellow ? 1 : aim ? .32 : .73}">
        <rect x="-26" y="-25" width="52" height="53" rx="12" fill="${color}"/>
        <rect x="-26" y="-26" width="52" height="51" rx="11" fill="url(#pier-gloss)" stroke="${yellow ? '#fff4b2' : color}" stroke-width="${light ? 4 : 2}"/>
        <path d="${star}" fill="${light ? '#fff' : color}" stroke="${yellow ? '#fffde3' : '#fff'}" stroke-width="2.5" stroke-linejoin="round"/>
      </g>`
    }
  }
  return out
}

function result(phase: PierPhase) {
  if (phase === 'upgrade') {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const shots = reduced ? '' : Array.from(volley.group, (_, i) =>
      `<g class="pier-shot" style="animation-delay:${i*63}ms"><path d="${star}" transform="scale(.55)" fill="#ffda42" stroke="#fff5bd" stroke-width="3"/></g>`).join('')
    return `${shots}<text x="240" y="151" fill="#ffe0a0" font-size="26">七星齐射 · 改装炮塔</text>
      <text x="240" y="187" fill="#cee5fa" font-size="19">本局只能选一次</text>`
  }
  const ice = phase === 'freeze'
  const emblem = ice
    ? `<g transform="translate(240 167)" stroke="#94f7ff" stroke-width="6" fill="none" stroke-linecap="round">
        ${Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${60*i})" d="M0 0V-56M-17 -45L0 -29 17 -45"/>`).join('')}
      </g>`
    : `<image href="${art}tower.webp" x="171" y="104" width="138" height="125"/>`
  return `${emblem}
    <text x="240" y="272" fill="${ice ? '#87ebff' : '#ffd564'}" font-size="31">${ice ? '冻结 8 秒' : '火力已强化'}</text>
    <text x="240" y="313" fill="#fff" font-size="20">${ice ? '敌人暂停推进' : '每颗星 0.5 → 0.75 秒'}</text>
    <text x="240" y="347" fill="#adcbe8" font-size="18">${ice ? '解冻后从 ' + volley.time + ' 秒继续' : '从下一次开炮起生效'}</text>`
}

export function drawPier(stage: SVGSVGElement, phase: PierPhase) {
  const aiming = phase === 'aim'
  const fired = phase !== 'ready' && !aiming
  const { shots, points, bonus, time } = volley
  stage.innerHTML = `
    <defs>
      <linearGradient id="pier-gloss" x2="0" y2="1">
        <stop stop-color="white" stop-opacity=".64"/><stop offset=".44" stop-color="white" stop-opacity=".12"/>
        <stop offset=".49" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#26103d" stop-opacity=".32"/>
      </linearGradient>
      <linearGradient id="pier-panel" x2="0" y2="1">
        <stop stop-color="#124e89"/><stop offset="1" stop-color="#061730"/>
      </linearGradient>
    </defs>
    <rect x="82" y="6" width="316" height="383" rx="26" fill="url(#pier-panel)" stroke="#eeb462" stroke-width="2"/>
    <rect x="90" y="87" width="300" height="297" rx="16" fill="#041a38"/>
    <image href="${art}tower.webp" x="95" y="10" width="72" height="72"/>
    <g text-anchor="middle" font-weight="650">
      <g fill="#c4dfff" font-size="17"><text x="211" y="33">得分</text><text x="321" y="33">距撞塔</text></g>
      <g fill="#ffe186" font-size="25"><text x="211" y="65">${fired ? points : 0}</text>
        <text x="321" y="65">${fired ? time : '36.0'} s</text></g>
      ${fired ? result(phase) : board(aiming)}
    </g>`
  if (aiming) return `${shots} 发 · +${points} 分 · +${bonus} 秒`
  if (!fired) return '第一关 · 点选相连的黄星'
  if (phase === 'upgrade') return `剩余 ${pierBoard.length - shots} 颗 · +${bonus} 秒`
  return phase === 'power' ? '金色横排 · 强化火力' : '蓝色竖列 · 冻结敌人'
}
