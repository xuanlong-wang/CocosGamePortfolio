import './lab.css'
import { whenNear } from './nearby'
import { projects } from './projects'
import { adCases } from './playable-cases'
import { drawAdRule } from './playable-lab'
import { playCue, type Cue } from './sound'
import { drawPier, volley, type PierPhase } from './pier-lab'
import {
  completedLines, flight, pad, pitch, reserveBlocks, roadY, solveArrows, towerPlacement,
} from './lab-rules'

export interface Demo {
  id: string
  cue: Cue
  topic: string
  stack: string
  question: [string, string]
  description: string
  action: string
  reset: string
  principle: string
  explanation: string
  render: (stage: SVGSVGElement, played: boolean, phase: PierPhase) => string
}

const demos: Demo[] = [
  {
    id: 'block-skipper', cue: 'blocks', topic: '交叉消除', stack: 'Swift',
    question: ['同时消掉两条线，', '交点算几次？'],
    description: '第 6 行和第 4 列只差同一个格子。补上方块，看看游戏如何处理重叠的部分。',
    action: '放入方块 ↘', reset: '重置棋盘 ↺',
    principle: '先合并命中的格子，再结算',
    explanation: '在 Board.swift 里，行和列各记录一次消线。两条线命中的格子放进同一个集合，交点只出现一次。这样即使交点上有锁链，也不会被重复击中。',
    render: drawBoard,
  },
  {
    id: 'mobile-match3', cue: 'arrow', topic: '关卡求解', stack: 'Cocos Creator',
    question: ['三支箭头，', '谁能先离场？'],
    description: '三支箭头共用一条出口。最右边的先移走，下一支才有通道。',
    action: '逐步求解 →', reset: '重新排列 ↺',
    principle: '每轮只拿走能离场的箭头',
    explanation: '求解器复用游戏的阻挡规则。若还有箭头却没有可走的下一步，就找到了死锁。项目测试还用 256 组方向组合与穷举结果对照。',
    render: drawArrows,
  },
  {
    id: 'twigspan-ants', cue: 'wood', topic: '工蚁调度', stack: 'Swift',
    question: ['两只工蚁，', '会抢同一块吗？'],
    description: '两只工蚁同时出发。先为第一只预留最近的目标，再看看第二只会怎么选。',
    action: '分配目标 →', reset: '重新分配 ↺',
    principle: '先预留，再取走',
    explanation: '从蚁巢一侧按固定顺序搜索可达的同色方块。出发时先预留，其他工蚁会跳过这个目标。工蚁到达并真正取走方块后，通道才打开。',
    render: drawAnts,
  },
  {
    id: 'block-isle', cue: 'cards', topic: '航线判定', stack: 'Cocos Creator',
    question: ['三滴燃油，', '直飞还是绕飞？'],
    description: '第 30 关已找到两封信并接满五张牌。试试经过风车岛，比较两种路线的消耗。',
    action: '切换绕飞 →', reset: '切换直飞 ↺',
    principle: '航线、花色和奖励分别判定',
    explanation: '关卡配置记录两条航线要求的花色顺序。先用牌局状态决定航段是否可用，再核对燃油和飞行记录。首次绕飞送达时才追加邮票。',
    render: drawFlight,
  },
  {
    id: 'zombie-cleanup', cue: 'tactics', topic: '炮塔选址', stack: 'Android + Cocos',
    question: ['这座炮塔，', '为什么不能建？'],
    description: '运输车还要穿过这条路。把炮塔向上移三格，看看同一座炮塔在哪儿能建。',
    action: '上移三格 ↑', reset: '移回路中 ↓',
    principle: '先对齐网格，再检查整座炮塔的占地',
    explanation: '在 Placement.ts 中，触点先对齐到间距为 30 的网格。炮塔占地 60 × 60，选址时要给运输道路和卸货口留出空间，再排查已有设施和施工点。预览会标出禁建原因，位置合法后才能确认。',
    render: drawTower,
  },
  {
    id: 'starpatch-pier', cue: 'glass', topic: '七星齐射', stack: 'Swift · SwiftUI',
    question: ['消掉七颗星，', '能多守几秒？'],
    description: '这是第一关棋盘的局部。点一下黄星预览，再点一次开炮。七发星弹命中后，试试给灯塔改装炮塔。',
    action: '点选黄星', reset: '重新演示 ↺',
    principle: '选中和开炮共用一组星星',
    explanation: 'StarRound.swift 从点中的格子向上下左右搜索，跳过已访问的格子。普通计分为 5 × 星数²。每颗星争取 0.5 秒，第一关最多存到 41 秒。消除后先让星星下落，再移除空列，让右侧的列向左补齐。一次消掉至少六颗且仍有可消组合，就能触发本局唯一一次改装。',
    render: (stage, _, phase) => drawPier(stage, phase),
  },
  ...adCases.map((example):Demo=>({
    ...example, render: (stage, played) => drawAdRule(stage, example.id, played),
  })),
]

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const white = '#f6fbff'
const blue = '#77eaff'

function svg<K extends keyof SVGElementTagNameMap>(
  parent: SVGElement, tag: K, attrs: Record<string, string | number>, text?: string,
) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  if (text) el.textContent = text
  parent.append(el)
  return el
}

function gradient(stage: SVGSVGElement, name: string, colors: string[]) {
  const id = 'wx-lab-' + name
  const g = svg(stage, 'linearGradient', { id, x1: 0, x2: .7, y1: 0, y2: 1 })
  colors.forEach((color, i) => svg(g, 'stop', { offset: i / (colors.length - 1), 'stop-color': color }))
  return 'url(#' + id + ')'
}

function drawBoard(stage: SVGSVGElement, played: boolean) {
  const board = [
    '...3......', '...3......', '...3......', '...2......', '...2......',
    '111.004433', '...0......', '...4......', '...4......', '...4......',
  ]
  const col = 3, row = 5
  if (played) board[row] = board[row].replace('.', '5')
  const { lines, hits, overlap } = completedLines(board)
  const palette = [
    ['#90eaff', '#39bafa', '#2b60da', '#498ffc'],
    ['#f2d9ff', '#c086ff', '#8759e1', '#956cff'],
    ['#ccffff', '#55f7ed', '#04b5cc', '#4edef4'],
    ['#d2dfff', '#8ca3ff', '#4367c7', '#7788e2'],
    ['#faf8ff', '#bbd9e9', '#5d6fa9', '#9aaed0'],
    ['#fff9bb', '#ffbb5f', '#ea6939', '#ffc478'],
  ]
  const paints = palette.map((colors, i) => gradient(stage, 'block' + i, colors))
  const frame = gradient(stage, 'frame', ['#8ea4cb', '#577195', '#1d375e', '#121a30', '#a2c0e9'])
  const bevel = gradient(stage, 'sides', ['#374c67', '#151a2b', '#243252', '#0f1523'])
  const cells = svg(stage, 'g', { transform: 'translate(202 10) matrix(.91 .34 -.65 .69 0 0)' })
  for (let i = 10; i >= 0; i--) {
    svg(cells, 'rect', { x: -11 + i * .8, y: -11 + i, width: 310, height: 310, rx: 21, fill: i === 0 ? frame : bevel })
  }
  svg(cells, 'rect', { x: -8, y: -8, width: 304, height: 304, rx: 18, fill: '#131d30', stroke: '#bce5ff', 'stroke-width': .85 })

  board.forEach((line, y) => [...line].forEach((tile, x) => {
    const center = x === col && y === row
    const hit = hits.has(y * line.length + x)
    const g = svg(cells, 'g', { transform: `translate(${x * 29} ${y * 29})` })
    svg(g, 'rect', {
      width: 27, height: 27, rx: 4,
      fill: center ? '#16535e' : '#1b293f', stroke: center ? '#a1ffff' : '#43536d',
      'stroke-width': center ? 2.3 : .85, 'stroke-dasharray': center ? '4 2' : 'none',
    })
    if (center && !played) svg(g, 'path', { d: 'M6 14H21 M13.5 6V21', stroke: '#cfffff', 'stroke-width': 2.6 })
    if (tile === '.') return
    const color = hit && !center ? 2 : Number(tile)
    const top = svg(g, 'g', { opacity: hit && !center ? .62 : 1 })
    for (let depth = 0; depth <= 6; depth++) {
      svg(top, 'rect', {
        x: -depth * .7, y: -depth, width: 27, height: 27, rx: 5,
        fill: depth === 6 ? paints[color] : palette[color][2],
        stroke: depth === 6 ? '#d9f8ff' : 'none', 'stroke-width': .95,
      })
    }
    svg(top, 'path', { d: 'M-1 12V0 Q-1 -3 2 -3 H18', stroke: '#ffffffa4', 'stroke-width': 1.6, fill: 'none' })
    if (hit && !reduced.matches) {
      top.animate([
        { opacity: .3, translate: '0 5px' }, { opacity: 1, translate: '0 -6px' }, { translate: '0 0' },
      ], { duration: 510, delay: (Math.abs(x - col) + Math.abs(y - row)) * 54 })
    }
  }))

  if (played) return `${lines.map(line => line.length).join(' + ')} − ${overlap} = ${hits.size} 格`
  const pointer = svg(stage, 'g', { transform: 'translate(190 145)' })
  svg(pointer, 'ellipse', { cx: 0, cy: 11, rx: 28, ry: 14, fill: '#5afcff30', stroke: '#aefaff' })
  svg(pointer, 'path', { d: 'M0 -41V3', stroke: '#e8ffff', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' })
  const cube = svg(pointer, 'g', { transform: 'translate(0 -60)', style: 'filter:drop-shadow(0 0 16px #61e0ff)' })
  for (const [d, fill] of [
    ['M0 -12 23 -2 0 11 -23 1Z', '#efffff'],
    ['M-23 1 0 11 0 34 -23 24Z', '#3abbeb'],
    ['M23 -2 0 11 0 34 23 22Z', '#82fffc'],
  ]) svg(cube, 'path', { d, fill, stroke: '#e7ffff', 'stroke-width': 1.8, 'stroke-linejoin': 'round' })
  return '横竖两线各缺一格'
}

function puzzle(stage: SVGSVGElement) {
  const ice = gradient(stage, 'ice', ['#fff', '#82eeff', '#6491ff'])
  const lilac = gradient(stage, 'lilac', ['#f3e9ff', '#aa9bff', '#845ced'])
  for (let x = 0; x < 12; x++) {
    for (let y = 0; y < 10; y++) svg(stage, 'circle', { cx: 48 + x * 35, cy: 39 + y * 35, r: 1.5, fill: '#4c617d' })
  }
  const line = (d: string, stroke: string, width = 3, dash = 'none') => svg(stage, 'path', {
    d, stroke, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    'stroke-width': width, 'stroke-dasharray': dash,
  })
  const label = (text: string, x: number, y: number, size = 17, fill = white) => svg(stage, 'text', {
    x, y, fill, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 550,
  }, text)
  return { ice, lilac, line, label }
}

function drawArrows(stage: SVGSVGElement, played: boolean) {
  const { ice, lilac, label } = puzzle(stage)
  const arrows = [...'ABC'].map((name, i) => ({ name, x: 48 + i * 140, direction: 1 as const }))
  const { order, deadlocked } = solveArrows(arrows)
  for (const { name, x } of arrows) {
    const step = order.indexOf(name)
    const color = step === 0 ? ice : lilac
    const leaving = played && step >= 0
    const arrow = svg(stage, 'g', { opacity: leaving ? .18 : 1 })
    svg(arrow, 'path', {
      d: `M${x} 249V179h81m-23 -24 25 24-25 24`,
      fill: 'none', stroke: color, 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    })
    svg(arrow, 'circle', { cx: x, cy: 249, r: 10, fill: color })
    label(name, x + 40, 298, 21)
    if (leaving) {
      label(`第 ${step + 1} 步`, x + 40, 114, 18, blue)
      if (!reduced.matches) arrow.animate([
        { translate: '0', opacity: 1 }, { translate: '57px 0', opacity: 0 },
      ], { delay: 450 * step, duration: 400, fill: 'both' })
    }
  }
  if (!played) return '三支箭头 · 一个出口'
  return deadlocked ? '无可用出口 · 死锁' : '离场顺序　' + order.join(' → ')
}

function drawAnts(stage: SVGSVGElement, played: boolean) {
  const { ice, lilac, line, label } = puzzle(stage)
  const map = ['@...B', '....B']
  const assignments = reserveBlocks(map, ['B', 'B'])
  const goals = [map[0].length - 1, map.join('').length - 1]
  if (!played) line('M95 274 267 169H365', '#7382ba', 2, '6 9')
  assignments.forEach((goal, i) => {
    const y = 111 + i * 168
    const target = goals.indexOf(goal)
    const path = i ? 'M95 274H204Q222 274 222 255' : 'M95 110H180Q202 110 202 131'
    if (target >= 0) line(path + 'V' + (169 + target * 64) + 'H365', played ? blue : '#58668d', 3, played ? 'none' : '6 9')
    const ant = svg(stage, 'g', { transform: `translate(89 ${y})` })
    for (const [cx, r] of [[-23, 15], [0, 11], [21, 16]]) {
      svg(ant, 'circle', { cx, cy: 0, r, fill: lilac, stroke: '#d6f8ff' })
    }
    for (const k of [-1, 1]) svg(ant, 'path', {
      d: `M-12 0l-4 ${k * 24}M0 0l4 ${k * 22}M22 0l18 ${k * 23}`, stroke: '#d2e3ff', 'stroke-width': 2,
    })
    label('工蚁 ' + (i + 1), 89, y + 56, 16)
  })
  goals.forEach((goal, i) => {
    svg(stage, 'rect', { x: 350, y: i ? 211 : 146, width: 46, height: 46, rx: 10, fill: ice, stroke: white })
    if (played && assignments.includes(goal)) label('已预留', 372, i ? 289 : 121, 16, blue)
  })
  if (!played) return '两只工蚁 · 两个候选目标'
  return assignments.includes(-1) ? '等待可达目标' : '各自预留一个目标'
}

function drawFlight(stage: SVGSVGElement, detour: boolean) {
  const { ice, lilac, line, label } = puzzle(stage)
  const result = flight(detour, { letters: 2, run: 5, fuel: 3, suits: detour ? '♠♣♦' : '♥♦', hasStamp: false })
  const points = [[48, 249, '码头'], [153, 74, '风车岛'], [258, 214, '邮局'], [398, 109, '灯塔']] as const
  line('M48 249 C105 191 178 198 258 214', detour ? '#4d5a7d' : blue, 4, '5 8')
  line('M48 249 Q58 102 153 74 Q240 97 258 214', detour ? blue : '#4d5a7d', 4, '5 8')
  line('M258 214Q328 103 398 109', blue, 4, '5 8')
  points.forEach(([cx, cy, name], i) => {
    const fill = i === 1 ? detour ? lilac : '#25324b' : ice
    svg(stage, 'circle', { cx, cy, r: 25, fill, stroke: '#93caff' })
    label(name, cx, cy + 50, 16)
  })
  label([...result.route].join('   →   '), 236, 345, 26)
  if (!result.delivered) return '航线条件未满足'
  const outcome = result.stamp ? '获得邮票' : `剩余 ${result.remaining} 滴`
  return `${detour ? '绕飞' : '直飞'} · 消耗 ${result.spent} 滴，${outcome}`
}

function drawTower(stage: SVGSVGElement, moved: boolean) {
  const { x, y, blocked } = towerPlacement(240, roadY - (moved ? 3 * pitch : 0))
  const tint = blocked ? '#ff8772' : '#8bf5c4'
  const board = svg(stage, 'g', { transform: 'translate(44 28)' })
  const rect = (group: SVGElement, x: number, y: number, width: number, height: number, fill: string) =>
    svg(group, 'rect', { x, y, width, height, fill })
  const label = (x: number, y: number, text: string, fill: string) =>
    svg(board, 'text', { x, y, fill, 'font-weight': 600, 'font-size': 18, 'text-anchor': 'middle' }, text)

  rect(board, 0, 0, 390, 330, '#172333')
  const ground = ['#243343', '#1f3040', '#273747']
  for (let i = 0; i < 13; i++) {
    for (let j = 0; j < 11; j++) {
      rect(board, i * pitch + 1, j * pitch + 1, 28, 28, ground[(i * 17 + j * 17 + i * j) % 3])
    }
  }
  rect(board, 0, roadY - pitch, 390, pad, '#544333')
  for (let i = 0; i < 15; i++) rect(board, i * 26 + 4, 179, 18, 3, '#eeb564')
  for (const edge of [150, 207]) rect(board, 0, edge, 390, 3, '#c58f50')
  rect(board, 0, 156, 118, 48, '#43362a')
  label(59, 187, '运输道路', '#ffdda2')
  for (const x of [24, 76, 323, 346]) {
    for (const y of [27, 268]) {
      rect(board, x, y, 18, 20, '#131e27')
      rect(board, x + 2, y + 2, 14, 13, '#95816a')
      rect(board, x + 2, y + 2, 14, 3, '#d0b797')
      rect(board, x + 8, y + 2, 3, 14, '#5f5445')
    }
  }
  const tower = svg(board, 'g', { transform: `translate(${x} ${y})` })
  svg(tower, 'rect', {
    x: -pitch, y: -pitch, width: pad, height: pad, stroke: tint, 'stroke-width': 3, fill: tint, 'fill-opacity': .22,
  })
  rect(tower, -21, -19, 42, 40, '#0b1118')
  rect(tower, -18, -20, 36, 33, '#797f80')
  rect(tower, -18, -21, 36, 5, '#bec4bf')
  rect(tower, -14, -9, 29, 13, '#313842')
  rect(tower, 1, -18, 11, 8, '#cc9542')
  const gun = svg(tower, 'g', { transform: 'rotate(-29)' })
  rect(gun, 3, -5, 32, 11, '#111b25')
  rect(gun, 0, -3, 33, 5, '#b2c0cb')
  rect(gun, -11, -12, 25, 23, '#111c28')
  rect(gun, -9, -10, 21, 18, '#57626e')
  rect(gun, -9, -10, 19, 4, '#aabac3')
  if (blocked) {
    svg(board, 'rect', { x: 210, y: 60, width: pad, height: pad, fill: '#8bf5c414', stroke: '#8bf5c4', 'stroke-dasharray': '6 4', 'stroke-width': 2 })
    svg(board, 'path', { d: 'M240 143V84m-9 9 9-9 9 9', stroke: '#a7ebc5', fill: 'none', 'stroke-width': 3 })
  } else {
    svg(board, 'path', { d: 'M185 183l13 13 26-28', fill: 'none', stroke: tint, 'stroke-width': 4 })
    if (!reduced.matches) tower.animate([{ translate: `0 ${roadY - y}px` }, { translate: '0 0' }], { duration: 420, easing: 'ease-out' })
  }
  label(195, 266, blocked ? '炮塔挡住了运输车' : '已向上移动 3 格', tint)
  svg(board, 'rect', { width: 390, height: 330, fill: 'none', stroke: '#8592a1', 'stroke-width': 1.2 })
  return blocked ? '占用运输道路 · 禁建' : '道路畅通 · 位置可建'
}

export function mountLab(root: HTMLElement): (id: string) => void {
  root.innerHTML = `
    <div class="wx-two">
      <div class="wx-pad">
        <div class="wx-caption">03 &nbsp; / &nbsp; 技术拆解</div>
        <div class="wx-small-project"><img alt="" id="wx-thumb" decoding="async"><span id="wx-game-name"></span></div>
        <h2 class="wx-question" id="wx-q" tabindex="-1"></h2>
        <p class="wx-para" id="wx-desc"></p>
        <div class="wx-row wx-go">
          <button type="button" class="wx-cta" id="wx-action" aria-controls="wx-demo wx-status"></button>
          <button type="button" class="wx-more" id="wx-explain" aria-expanded="false" aria-controls="wx-how"></button>
        </div>
      </div>
      <div class="wx-sample">
        <svg id="wx-demo" viewBox="0 0 480 416" aria-hidden="true"></svg>
        <button id="wx-star-group" type="button" hidden></button>
        <div id="wx-upgrades" role="group" aria-label="选择一次炮塔改装" hidden>
          <button type="button" data-upgrade="power">强化火力 <small>每颗 +0.75 秒</small></button>
          <button type="button" data-upgrade="freeze">冻结敌人 <small>暂停推进 8 秒</small></button>
        </div>
        <span id="wx-status" class="wx-lab-status" role="status" aria-live="polite"></span>
      </div>
    </div>
    <div class="wx-answer" id="wx-how" hidden><strong></strong><p></p></div>
    <div class="wx-switch wx-demo-types" role="group" aria-label="案例类型">
      <button type="button" data-format="完整游戏">完整游戏</button>
      <button type="button" data-format="试玩广告">试玩广告</button>
    </div>
    <div class="wx-game-tabs" role="group" aria-label="技术案例"></div>
  `
  const get = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const stage = get<SVGSVGElement>('#wx-demo')
  const action = get<HTMLButtonElement>('#wx-action')
  const explain = get<HTMLButtonElement>('#wx-explain')
  const how = get('#wx-how')
  const question = get('#wx-q')
  const stars = get<HTMLButtonElement>('#wx-star-group')
  const upgrades = get('#wx-upgrades')
  const tabs = get('.wx-game-tabs')
  const examples = demos.map((demo, index) => {
    const project = projects.find(project => project.id === demo.id)!
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.demo = String(index)
    button.innerHTML = '<img alt="" decoding="async"><span><small></small></span>'
    button.querySelector('span')!.prepend(demo.topic)
    button.querySelector('small')!.textContent = project.title
    button.addEventListener('click', () => {
      select(demo.id)
      if (root.clientWidth < 700) {
        question.focus({ preventScroll: true })
        root.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' })
      }
    })
    tabs.append(button)
    return { demo, project, button }
  })

  let active = examples[0]
  const formats = root.querySelectorAll<HTMLButtonElement>('[data-format]')
  for (const button of formats) {
    button.addEventListener('click', () => {
      if (active.project.format === button.dataset.format) return
      const first = examples.find(item => item.project.format === button.dataset.format)
      if (first) select(first.project.id)
    })
  }
  let played = false
  let phase: PierPhase = 'ready'

  function show(visible: boolean) {
    how.hidden = !visible
    explain.textContent = visible ? '收起实现 −' : '查看实现 ＋'
    explain.setAttribute('aria-expanded', String(visible))
  }

  function render() {
    const { demo } = active
    const pier = demo.id === 'starpatch-pier'
    root.dataset.pier = String(pier)
    stage.replaceChildren()
    get('#wx-status').textContent = demo.render(stage, played, phase)
    stars.hidden = !pier || (phase !== 'ready' && phase !== 'aim')
    stars.setAttribute('aria-label', phase === 'aim' ? '再次点击黄星，开炮' : '预览七颗黄星')
    upgrades.hidden = !pier || phase !== 'upgrade'
    action.textContent = phase === 'aim' ? `开炮 · ${volley.shots} 发` : played ? demo.reset : demo.action
  }

  let nearby = false
  function loadIcons() {
    get<HTMLImageElement>('#wx-thumb').src = active.project.icon
    for (const {button, project} of examples) {
      const icon = button.querySelector('img')!
      if (!button.hidden && !icon.src) icon.src = project.icon
    }
  }
  function select(id: string) {
    active = examples.find(item => item.demo.id === id) ?? examples[0]
    played = false
    phase = 'ready'
    const { demo, project } = active
    for (const item of examples) {
      item.button.hidden = item.project.format !== project.format
      item.button.setAttribute('aria-pressed', String(item === active))
    }
    for (const button of formats) button.setAttribute('aria-pressed',String(button.dataset.format === project.format))
    root.dataset.playable = String(project.format === '试玩广告')
    root.dataset.tower = String(demo.id === 'zombie-cleanup')
    if (nearby) loadIcons()
    get('#wx-game-name').textContent = project.title + ' · ' + demo.stack
    question.replaceChildren(demo.question[0], document.createElement('br'), demo.question[1])
    get('#wx-desc').textContent = demo.description
    get('#wx-how strong').textContent = demo.principle
    get('#wx-how p').textContent = demo.explanation
    show(false)
    render()
  }

  function advance() {
    if (active.demo.id === 'starpatch-pier') {
      phase = phase === 'ready' ? 'aim' : phase === 'aim' && volley.upgrade ? 'upgrade' : 'ready'
      played = phase !== 'ready'
    } else played = !played
    playCue(phase === 'upgrade' ? 'tactics' : played ? active.demo.cue : 'close')
    render()
    if (phase === 'upgrade') upgrades.querySelector('button')!.focus({preventScroll:true})
  }
  action.addEventListener('click', advance)
  stars.addEventListener('click', advance)
  upgrades.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      phase = button.dataset.upgrade === 'power' ? 'power' : 'freeze'
      playCue(phase === 'power' ? 'blocks' : 'glass')
      render()
      action.focus({preventScroll:true})
    })
  })
  explain.addEventListener('click', () => show(how.hidden))
  select(active.demo.id)
  whenNear(root, () => { nearby = true; loadIcons() })
  return select
}
