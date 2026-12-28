import './story.css'
import { blockSkipper, twigspanAnts, zombieCleanup, starpatchPier } from './projects'

const images = import.meta.env.BASE_URL + 'images/'

const platforms = {
  cocos: [
    zombieCleanup.title,
    '我用 Cocos Creator 和 TypeScript 开发游戏客户端，串联战斗、建造与编队系统。上线时，我构建 Android 发布包，完成应用签名和部署。Web 版供访客直接试玩。',
    ['游戏类型', '2D 俯视角 · 生存塔防'],
    ['开发环境', `${zombieCleanup.engine} ${zombieCleanup.engineVersion} · ${zombieCleanup.stack}`],
    ['发布流程', 'Android 打包、签名与部署'],
  ],
  ios: [
    'iOS 原生开发',
    '在 Starpatch Pier 中，我用 SwiftUI 管理界面，UIKit 绘制棋盘，Core Animation 表现星弹飞行。在 Twigspan Ants 中，我用不同刷新率验证工蚁变速后仍能按顺序取货、回程。',
    ['开发环境', 'Xcode · Swift · SwiftUI · UIKit'],
    ['验证方式', '模拟器与逻辑测试'],
    ['原生作品', [blockSkipper, twigspanAnts, starpatchPier]],
  ],
  web: [
    '浏览器内直接试玩',
    '用 MobileMatch3 的箭头棋盘演示触控适配。缩放后先把触点换算为棋盘坐标，再判断命中了哪支箭头。',
    ['客户端', 'Cocos Creator · TypeScript'],
    ['棋盘缩放', '0.75× — 1.5×'],
    ['试玩托管', 'GitHub Pages'],
  ]
} as const

type PlatformId = keyof typeof platforms

const workflow = [
  [
    '玩法策划',
    '从守住旧城，到护送车队',
    '前十波，我让玩家驾驶武装直升机守住旧城。第 11 波开始，玩家要选一条撤离路线，掩护车队前往工业园或雪镇。',
    '我把这一段设计成玩法的转折点。玩家要判断哪里最需要支援，为落地后的建营、救援和多据点防守做准备。',
    '看我怎么调数值',
  ],
  [
    '数值迭代',
    '让后半程的伏击更密集',
    '最初每条路线有 3 处伏击，每处 8 只敌人，伏兵血量是基础值的 10 倍。我想让玩家更在意何时调用支援。',
    '我把伏兵血量调回各自的基础值，改成 5 处伏击，每批多 2 只。只改护送路段，保留旧城的难度曲线。',
    '看我怎样拆任务',
  ],
  [
    'AI 分工',
    '先定好规则，再交给 AI',
    '我把关卡配置、伏击触发和护送结算拆开，给 AI 写清每个模块能改什么、用什么条件判断成功。',
    'AI 分模块实现，我对照策划检查代码。比如敌人还活着，但车队损伤在允许范围内，这次护送就应该算成功。',
    '查看对照结果',
  ],
  [
    '对照验证',
    '支援时机能改变结果吗？',
    '我检查代码，再上手试玩，把发现的问题带回下一轮。护送关还做了 32 组逻辑模拟，覆盖两条路线、4 个出发位置和 4 档模拟频率。',
    '同样使用默认装备和自动瞄准，不叫支援时能守住 2 到 3 处。在第 3 处呼叫炮艇、第 5 处使用火力覆盖，32 组都守住了全部 5 处。',
    '回看数值调整',
  ]
] as const

const batches = [[8, 8, 8], [12, 14, 16, 18, 20]]

// docs/verification/v4/f1/revision-45/balance.json 中两条路线各 16 组的 covered 值。
const verification = [
  {
    city: [2, 2, 2, 2, 3, 2, 2, 3, 2, 2, 2, 2, 2, 2, 2, 2],
    snow: [3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2, 3, 2, 2],
  },
  { city: Array<number>(16).fill(5), snow: Array<number>(16).fill(5) },
]

// 四张图片来自 docs/verification/v4/rework/left-*.png，保留项目预览的原始尺寸。
const resolutions = [
  ['tall', '390 × 844', '手机竖屏', '工业园'],
  ['portrait', '720 × 1280', '标准竖屏', '工业园'],
  ['snow', '720 × 1600', '长屏', '雪镇'],
  ['wide', '1018 × 614', '横屏', '工业园']
] as const

const platformMarkup = `
  <div class="wx-heading">
    <div><div class="wx-caption">04 &nbsp; / &nbsp; Platforms</div><h2 class="wx-title">多端开发</h2></div>
    <div class="wx-switch" role="group" aria-label="开发方向">
      <button type="button" data-device="cocos" aria-pressed="true">Cocos</button>
      <button type="button" data-device="ios">iOS · Xcode</button>
      <button type="button" data-device="web">Web</button>
    </div>
  </div>
  <div class="wx-two">
    <figure class="wx-devices wx-droid" data-screens="cocos">
      <div class="wx-handset back"><img loading="lazy" decoding="async" src="${images}zombie-cleanup/shots/camp-sm.webp" alt="工业园炮塔选址"></div>
      <div class="wx-handset front"><img loading="lazy" decoding="async" src="${images}zombie-cleanup/shots/siege-sm.webp" alt="武装直升机与旧城尸潮"></div>
      <figcaption>《僵尸清除计划》 · Web 试玩画面</figcaption>
    </figure>
    <div class="wx-devices" data-screens="ios" hidden>
      <div class="wx-handset back" style="--ar:.46"><img loading="lazy" decoding="async" src="${images}starpatch-pier/volley.webp" alt="Starpatch Pier 第一关七星齐射"></div>
      <div class="wx-handset front"><img loading="lazy" decoding="async" src="${images}twigspan-ants/carry-8.webp" alt="Twigspan Ants 第八关"></div>
      <div class="wx-terminal"><i></i>FleetCheck.swift<br><b>✓</b> 30 / 60 / 120 Hz<br><b>✓</b> 1× → 2× → 1×</div>
    </div>
    <div class="wx-devices" data-screens="web" hidden>
      <div class="wx-handset back" style="--ar:.56"><img loading="lazy" decoding="async" src="${images}block-isle/flight-1.webp" alt="卡牌接龙"></div>
      <div class="wx-handset front" style="--ar:.56"><img loading="lazy" decoding="async" src="${images}story/grid.webp" alt="箭头解谜第一关"></div>
    </div>
    <div class="wx-platform-info" aria-live="polite">
      <div id="wx-android-tag">Cocos Creator &nbsp; / &nbsp; Android</div>
      <h3 id="wx-platform-title"></h3>
      <p class="wx-para" id="wx-platform-copy"></p>
      <dl class="wx-facts"></dl>
      <a class="wx-more" id="wx-android-game" href="#ai">查看开发与迭代过程 ↓</a>
    </div>
  </div>`

const aiMarkup = `
  <header class="vc-lead">
    <img loading="lazy" decoding="async" class="vc-cover" src="${images}zombie-cleanup/cover.webp" alt="">
    <div class="wx-caption">05 &nbsp; / &nbsp; AI 协作</div>
    <h2>Vibe Coding</h2>
    <p class="vc-game">《僵尸清除计划》<span>Cocos Creator + Android</span></p>
    <p class="vc-intro">我负责游戏策划、玩法机制、数值设计和代码架构。我把需求拆成小任务交给 AI 实现，再检查代码、亲自试玩，决定下一轮改什么。</p>
  </header>
  <div class="vc-body">
    <nav aria-label="第 11 波撤离护送开发流程" class="vc-navigation">
      ${workflow.map(([label], index) => `
        <button type="button" data-step-choice="${index}" aria-controls="vc-case"><i>0${index + 1}</i>${label}</button>
      `).join('')}
    </nav>
    <div id="vc-case">
      <div class="vc-text">
        <div class="vc-label">第 11 波 &nbsp; / &nbsp; 车队护送</div>
        <div aria-live="polite" aria-atomic="true">
          <h3 id="vc-heading"></h3>
          <p id="vc-copy"></p>
          <p id="vc-decision"></p>
        </div>
        <button type="button" id="vc-next"></button>
      </div>
      <div class="vc-example">
        <figure class="vc-views" data-vc-pane="0">
          <div class="vc-stack">
            <img loading="lazy" decoding="async" src="${images}zombie-cleanup/shots/siege-sm.webp" alt="旧城防守">
            <img loading="lazy" decoding="async" src="${images}story/map.webp" alt="第 11 波选路界面，可向东前往工业园或向北前往雪镇">
            <img loading="lazy" decoding="async" src="${images}story/escort.webp" alt="直升机护送车队穿过第 5 处伏击">
          </div>
          <figcaption>旧城防守　→　选择路线　→　空中护送</figcaption>
        </figure>
        <div class="vc-bars" data-vc-pane="1" hidden>
          <div class="vc-controls" role="group" aria-label="每条路线的伏兵配置版本">
            <button type="button" data-vc-balance="0">调整前</button><button type="button" data-vc-balance="1">调整后</button>
          </div>
          <div id="vc-counts" aria-label="每处伏击的敌人数量"></div>
          <div class="vc-summary" id="vc-total" aria-live="polite"></div>
        </div>
        <div class="vc-tasks" data-vc-pane="2" hidden>
          <div class="vc-task-head">我的任务拆分 <span>第 11 波</span></div>
          <div><em>01</em><div><b>关卡配置</b><p>把航程位置和每批数量配成一组，城市与雪镇共用节奏。</p></div></div>
          <div><em>02</em><div><b>预警与出怪</b><p>提前 2.6 秒预警，按批次从道路两侧生成敌人。</p></div></div>
          <div><em>03</em><div><b>护送结算</b><p>运输车存活、单段损伤低于 42 点才算成功。每处只结算一次。</p></div></div>
        </div>
        <div class="vc-tests" data-vc-pane="3" hidden>
          <div class="vc-controls" role="group" aria-label="选择护送策略">
            <button type="button" data-vc-support="0">不呼叫支援</button><button type="button" data-vc-support="1">定点支援</button>
          </div>
          <div id="vc-test-result" aria-live="polite"></div>
          <div class="vc-matrix" id="vc-city" aria-label="城市 16 组模拟结果"></div>
          <div class="vc-matrix" id="vc-snow" aria-label="雪镇 16 组模拟结果"></div>
          <div class="vc-footnote">每格为一组模拟守住的地点数，每条路线共 5 处。这里只比较支援策略，不代表改版胜率或真机性能。</div>
        </div>
      </div>
    </div>
    <section class="vc-screens" aria-label="多屏适配">
      <div class="vc-text">
        <div class="wx-caption">多屏适配 &nbsp; / &nbsp; Cocos Creator</div>
        <h3>换了屏幕，<br>操作还要顺手。</h3>
        <p>我把开火模式和建设按钮排在左侧。竖屏时对齐小地图，宽屏时靠近左侧安全区，给摇杆留出位置。</p>
        <p>我让 AI 按可用区域重排界面。尺寸变化时同步更新触控区域，重置摇杆，取消正在拖动的建筑。</p>
        <div class="vc-presets" role="group" aria-label="切换项目预览尺寸">
          ${resolutions.map(([, size, label], index) => `
            <button type="button" data-vc-screen="${index}" aria-controls="vc-screen-img">
              <i></i><span>${label}<small>${size}</small></span>
            </button>
          `).join('')}
        </div>
      </div>
      <figure class="vc-monitor" aria-live="polite">
        <div class="vc-glow"><img loading="lazy" decoding="async" id="vc-screen-img" alt=""></div>
        <figcaption id="vc-screen-caption"></figcaption>
      </figure>
      <p class="vc-check"><strong>触控复测</strong><span>在 4 种尺寸的编辑器预览中，逐一切换开火模式、打开建设面板、返回战场并点开战术地图，确认按钮与摇杆的触控区域没有重叠。</span></p>
    </section>
  </div>`

function element<T extends HTMLElement = HTMLElement>(root: HTMLElement, selector: string): T {
  const node = root.querySelector<T>(selector)
  if (!node) throw new Error('Missing story element ' + selector)
  return node
}

// 本地文件预览有时禁用存储，仍可在当前页面正常切换。
const storagePrefix = 'portfolio.story.v1.'
function previous(key: string) {
  try { return sessionStorage.getItem(storagePrefix + key) } catch { return null }
}
function remember(key: string, value: string) {
  try { sessionStorage.setItem(storagePrefix + key, value) } catch { /* Storage disabled. */ }
}

function setupPlatforms(section: HTMLElement) {
  section.innerHTML = platformMarkup
  const buttons = section.querySelectorAll<HTMLButtonElement>('[data-device]')
  const screens = section.querySelectorAll<HTMLElement>('[data-screens]')

  function select(id: PlatformId) {
    const [title, copy, ...facts] = platforms[id]
    remember('platform', id)
    section.dataset.android = String(id === 'cocos')
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.device === id)))
    screens.forEach(figure => { figure.hidden = figure.dataset.screens !== id })
    element(section, '#wx-android-tag').hidden = id !== 'cocos'
    element(section, '#wx-android-game').hidden = id !== 'cocos'
    element(section, '#wx-platform-title').textContent = title
    element(section, '#wx-platform-copy').textContent = copy
    element(section, '.wx-facts').replaceChildren(...facts.map(([label, value]) => {
      const item = document.createElement('div')
      const term = document.createElement('dt')
      const description = document.createElement('dd')
      term.textContent = label
      if (typeof value === 'string') {
        description.textContent = value
      } else {
        value.forEach((project, i) => {
          const anchor = document.createElement('a')
          anchor.href = project.href
          anchor.textContent = project.title
          if (i) description.append(' / ')
          description.append(anchor)
        })
      }
      item.append(term, description)
      return item
    }))
  }

  buttons.forEach(button => {
    const id = button.dataset.device
    if (id === 'cocos' || id === 'ios' || id === 'web') {
      button.addEventListener('click', () => select(id))
    }
  })
  const saved = previous('platform')
  select(saved === 'ios' || saved === 'web' ? saved : 'cocos')
  return select
}

function renderBalance(ai: HTMLElement, index: number) {
  const counts = batches[index]
  element(ai, '#vc-counts').replaceChildren(...counts.map((count, i) => {
    const bar = document.createElement('div')
    const amount = document.createElement('b')
    const label = document.createElement('span')
    amount.textContent = String(count)
    label.textContent = `第 ${i + 1} 处`
    bar.style.height = count * 4 + '%'
    bar.append(amount, label)
    bar.setAttribute('aria-label', `${label.textContent}，${count} 只伏兵`)
    return bar
  }))
  const total = counts.reduce((sum, count) => sum + count, 0)
  const health = index === 1 ? '各类伏兵恢复基础血量' : '伏兵血量为基础值的 10 倍'
  element(ai, '#vc-total').textContent = `每条路线 ${total} 只 · ${health}`
}

function renderSupport(ai: HTMLElement, index: number) {
  const results = verification[index]
  const all = results.city.concat(results.snow)
  const min = Math.min(...all)
  const max = Math.max(...all)
  element(ai, '#vc-test-result').textContent = min === max
    ? `${all.length} 组均守住 ${max} 处`
    : `每组守住 ${min} 至 ${max} 处`

  for (const [route, name] of [['city', '城市'], ['snow', '雪镇']] as const) {
    const title = document.createElement('strong')
    title.textContent = name
    element(ai, '#vc-' + route).replaceChildren(title, ...results[route].map((count, i) => {
      const cell = document.createElement('span')
      cell.textContent = String(count)
      cell.dataset.full = String(count === batches[1].length)
      cell.setAttribute('aria-label', `${name}第 ${i + 1} 组，守住 ${count} 处`)
      return cell
    }))
  }
}

function renderScreen(ai: HTMLElement, index: number) {
  const [file, dimensions, shape, place] = resolutions[index]
  const img = element<HTMLImageElement>(ai, '#vc-screen-img')
  img.src = `${images}story/${file}.webp`
  img.dataset.shape = file
  img.alt = `${place}守点界面，${shape}的开火、建设、战术地图和摇杆布局`
  element(ai, '#vc-screen-caption').textContent = `${place}　/　${dimensions}　·　编辑器预览`
}

function renderStep(ai: HTMLElement, index: number) {
  const [, title, copy, decision, next] = workflow[index]
  ai.querySelectorAll<HTMLElement>('[data-vc-pane]').forEach(pane => {
    pane.hidden = Number(pane.dataset.vcPane) !== index
  })
  element(ai, '#vc-heading').textContent = title
  element(ai, '#vc-copy').textContent = copy
  element(ai, '#vc-decision').textContent = decision
  element(ai, '#vc-next').textContent = next
}

// 切换流程时保留各个对照控件的当前选项。
function choices(
  ai: HTMLElement,
  attribute: string,
  initial: number,
  render: (ai: HTMLElement, index: number) => void,
  target: string,
) {
  const options = ai.querySelectorAll<HTMLButtonElement>(`[${attribute}]`)
  const panel = element(ai, target)
  function select(index: number, animate = true) {
    remember(attribute, String(index))
    options.forEach(option => {
      option.setAttribute('aria-pressed', String(Number(option.getAttribute(attribute)) === index))
    })
    render(ai, index)
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.animate?.(
        [{ opacity: 0.36, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 300, easing: 'ease-out' },
      )
    }
  }
  options.forEach(button => {
    button.addEventListener('click', () => select(Number(button.getAttribute(attribute))))
  })
  const saved = previous(attribute)
  const valid = saved !== null && Array.from(options).some(option => option.getAttribute(attribute) === saved)
  select(valid ? Number(saved) : initial, false)
  return select
}

export function mountStory(platform: HTMLElement, ai: HTMLElement): (id: PlatformId) => void {
  const selectPlatform = setupPlatforms(platform)
  ai.setAttribute('aria-label', 'AI 协作与多屏适配')
  ai.innerHTML = aiMarkup

  let step = 0
  const goToStep = choices(ai, 'data-step-choice', step, (root, index) => {
    step = index
    renderStep(root, index)
  }, '.vc-example')
  element(ai, '#vc-next').addEventListener('click', () => {
    goToStep(step === workflow.length - 1 ? 1 : step + 1)
  })
  choices(ai, 'data-vc-balance', 1, renderBalance, '#vc-counts')
  choices(ai, 'data-vc-support', 1, renderSupport, '.vc-tests')
  choices(ai, 'data-vc-screen', 3, renderScreen, '#vc-screen-img')
  return selectPlatform
}
