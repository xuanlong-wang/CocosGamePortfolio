import { playables } from './playables'

type WorkScene = [label: string, image: string, alt: string, caption: string]

/** A playable and a full release can share a site while keeping separate launch URLs. */
export interface Project {
  id: string
  title: string
  genres: string[]
  stack: string
  /** Confirmed releases for this work, independent of engine, build targets and Web trial. */
  stores: string[]
  featured?: boolean
  hasLab?: boolean
  description: string
  headline: string
  scenes: [WorkScene, ...WorkScene[]]
  engine: string
  engineVersion?: string
  dimension: '2D' | '3D' | ''
  platforms: string[]
  format: '完整游戏' | '试玩广告'
  icon: string
  href: string
  demoUrl: string
  color: string
}

const base = import.meta.env.BASE_URL
const entry = import.meta.env.MODE === 'portable' ? 'index.html' : ''

export const blockIsle: Project = {
  id: 'block-isle',
  title: 'Block Isle Solitaire',
  genres: ['卡牌'],
  stack: 'TypeScript',
  stores: ['Google Play', 'TikTok'],
  description: '整理牌列，找到两封信，再根据花色和燃油选择直飞或绕飞。',
  headline: '从接龙找信到海岛投递',
  scenes: [
    ['接龙找信', 'flight-2', '第 30 关的五列起始牌局', '最右边的 10、9、8、7 红黑交替，点数依次减一。照这个规律接牌，翻开暗牌找信。'],
    ['绕飞海岛', 'flight-3', '风车岛航线亮起，下一段需要梅花牌', '同一列接满五张明牌就能绕飞风车岛。下一段要用梅花牌，抽牌和飞行都要消耗燃油。'],
    ['投递结算', 'flight-4', '信件送达后，结算页列出投递和邮票奖励', '这趟绕飞刚好用完最后一滴燃油。送达信件获得 30 枚金币，首次拿到这枚邮票再得 20 枚。'],
    ['海报', 'album-poster', '展示 30 枚纪念邮票收集目标的宣传海报', '每条绕飞航线都有一枚纪念邮票。翻开集邮册，能看到最后三站的风车、邮局和灯塔。'],
  ],
  engine: 'Cocos Creator',
  engineVersion: '2.4.15',
  dimension: '2D',
  platforms: ['iOS'],
  format: '完整游戏',
  icon: base + 'images/block-isle/icon.webp',
  href: base + 'games/block-isle/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/CocosBlockIsleSolitaire/',
  color: '#46ebcf',
}

export const mobileMatch3: Project = {
  id: 'mobile-match3',
  title: 'MobileMatch3',
  genres: ['解谜'],
  stack: 'TypeScript',
  stores: ['Google Play', 'TikTok'],
  description: '判断箭头是否被挡住，找出一条让所有箭头都能离开棋盘的路线。',
  headline: '给每一支箭头找到出口',
  scenes: [
    ['首关网格', 'grid', '第 1 关网格上的六支箭头', '沿箭尖方向看向棋盘边缘。左上方的箭头前面没有障碍，可以先把它送出去。'],
    ['交错路径', 'level-59', '第 59 关相互阻挡的折线箭头', '第 59 关的路线交错得更密。先找出口畅通的箭头，点到被挡住的箭头会失去一颗心。'],
    ['关卡选择', 'levels', '选关末页显示已通过 59 关，第 60 关可以挑战', '最后一页列出了第 49 至 60 关。前 59 关已经通过，可以直接挑战最后一关。'],
    ['海报', 'poster', '花园小径中的箭头棋盘宣传海报', '海报把箭头棋盘放在花园小径中央，展示这套包含 60 关的方向解谜游戏。'],
  ],
  engine: 'Cocos Creator',
  engineVersion: '2.4.15',
  dimension: '2D',
  platforms: ['Web'],
  format: '完整游戏',
  icon: base + 'images/mobile-match3/icon.webp',
  href: base + 'games/mobile-match3/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/MobileMatch3/',
  color: '#83ddff',
}

export const blockSkipper: Project = {
  id: 'block-skipper',
  title: 'Block Skipper',
  genres: ['益智'],
  stack: 'Swift · UIKit',
  stores: ['App Store', 'Google Play', 'TikTok'],
  description: '摆放方块填满整行或整列，用一次落子同时消除横竖两条线。',
  headline: '消除方块，点亮海湾',
  scenes: [
    ['双行消除', 'double-row', '第 6 关拖动方块时，棋盘底部两行同时亮起', '把方块拖到棋盘下方，两行同时亮起。松手之前，就能预览这一步会消掉哪些方块。'],
    ['障碍关卡', 'level-60', '第 60 关有冰块、藤蔓和锁链的棋盘', '第 60 关要处理冰块、藤蔓和锁链。优先填满有障碍的行列，给后面的大块留出空间。'],
    ['海湾修复', 'harbor-complete', '完成建设的海湾，灯塔和船屋都已修好', '通过第 30 关后，用金币和木板修好灯塔，航线就能延伸到珊瑚码头。完成第 60 关还可以扩建船屋。'],
    ['海报', 'voyage-poster', '两座海岛、60 关航程的宣传海报', '地图上的航线把两座海岛串在一起，从灯塔所在的海湾一路驶向珊瑚码头。'],
  ],
  engine: 'iOS 原生',
  dimension: '2D',
  platforms: ['iOS'],
  format: '完整游戏',
  icon: base + 'images/block-skipper/icon.png',
  href: base + 'games/block-skipper/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/BlockSkipper/',
  color: '#ffb556',
}

export const twigspanAnts: Project = {
  id: 'twigspan-ants',
  title: 'Twigspan Ants',
  genres: ['解谜'],
  stack: 'Swift · UIKit · Core Graphics',
  stores: ['App Store', 'Google Play', 'TikTok'],
  description: '派工蚁搬运同色方块，放下木板搭桥，带伙伴渡过河流。',
  headline: '从同色搬运到分岔救援',
  scenes: [
    ['同色搬运', 'carry-8', '第 8 关，红色工蚁围着蘑菇搬运方块', '蘑菇帽的白色斑点被红色方块围住了。先派红蚂蚁清掉外层，白蚂蚁才能接手。'],
    ['旋转搭桥', 'rotate-20', '第 20 关，在岩石之间调整木板朝向', '转动弯角木板绕开岩石。新木板至少要有一条边接上桥面，才能继续向对岸延伸。'],
    ['分岔营救', 'rescue-30', '第 30 关，分岔的木桥通向两座小岛和对岸', '直走能到对岸，却会落下两侧小岛上的伙伴。留出几块木板铺设支路，让大家一起过河。'],
    ['海报', 'bridge-poster', '工蚁与旋转木板搭桥的宣传海报', '河道里的岩石挡住了直路。海报展示了如何挑选不同形状的木板，拼出一座桥。'],
  ],
  engine: 'iOS 原生',
  dimension: '2D',
  platforms: ['iOS'],
  format: '完整游戏',
  icon: base + 'images/twigspan-ants/icon.webp',
  href: base + 'games/twigspan-ants/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/twigspan-ants/',
  color: '#bbec7e',
}

export const zombieCleanup: Project = {
  id: 'zombie-cleanup',
  title: '僵尸清除计划',
  genres: ['动作射击', '生存塔防', '策略经营'],
  description: '驾驶武装直升机抵御尸潮，营救幸存者。撤离旧城后，建造防线、研发科技，逐步接管多个据点的防守。',
  headline: '从空中支援到据点指挥',
  scenes: [
    ['旧城防守', 'shots/siege', '旧城防守实机画面', '驾驶直升机守住旧城，自动射击清理近处的敌人。尸潮聚集时，呼叫空中火力支援。'],
    ['基地建设', 'shots/camp', '幸存者基地实机画面', '撤离后选址建营，在路边布设炮塔。搜集物资、研发科技，为下一次血月做准备。'],
    ['自由编队', 'shots/squads', '自由编队实机画面', '从驻军中选出队员，派小队外出救援，同时为其他据点留足防守兵力。'],
    ['海报', 'posters/duo', '建造选址与自由编队海报', '建造选址与自由编队，两处操作界面来自游戏实机。'],
  ],
  engine: 'Cocos Creator',
  engineVersion: '3.8.8',
  stack: 'TypeScript',
  dimension: '2D',
  platforms: ['Android'],
  stores: ['Google Play', 'TikTok'],
  featured: true,
  format: '完整游戏',
  icon: base + 'images/zombie-cleanup/cover.webp',
  href: base + 'games/zombie-cleanup/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/ZombieCleanupPlan/',
  color: '#ff9c43',
}

export const starpatchPier: Project = {
  id: 'starpatch-pier',
  title: 'Starpatch Pier',
  genres: ['益智消除', '灯塔防守'],
  stack: 'Swift · SwiftUI · UIKit · Core Animation',
  stores: ['App Store', 'Google Play', 'TikTok'],
  description: '点亮相连的同色星星，让灯塔开炮击退海怪。主线有 30 关，每隔 5 关，蟹王就会出现在码头。',
  headline: '消掉星星，为灯塔争取时间',
  scenes: [
    ['七星齐射', 'volley', '第一关消除七颗黄星，灯塔向河豚齐射', '轻点相邻的黄星可以预览收益，再点一次开炮。首关这组七颗星能得 245 分，七发星弹让河豚晚 3.5 秒撞到灯塔。'],
    ['炮塔改装', 'upgrade', '将三连块放入炮塔改装盘，选择横排或竖列', '一次消掉至少六颗星，且还有下一组能消，就能改装炮塔。横放强化火力，竖放立即冻结敌人，每局只能选一次。'],
    ['冻结蟹王', 'freeze', '第 5 关，蟹王被冰封在海面上', '蟹王只需 24 秒就能到达灯塔。选择冻结能争取 8 秒，趁机清掉大片星星，避免第二次撞击。'],
    ['海报', 'poster-1', '海鹦与七星齐射的宣传海报', '进入官网可以观看首关实录，浏览五张海报。想换个节奏，还可以在拼块挑战中填满棋盘的整行或整列。'],
  ],
  engine: 'iOS 原生',
  dimension: '2D',
  platforms: ['iOS'],
  format: '完整游戏',
  icon: base + 'images/starpatch-pier/icon.webp',
  href: base + 'games/starpatch-pier/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/starpatch-pier/',
  color: '#ffcc59',
}

const parcelSite = base + 'games/parcel-perch/' + entry
const parcelGame = 'https://xuanlong-wang.github.io/parcel-perch/'

export const parcelPerch: Project = {
  id: 'parcel-perch',
  title: 'Parcel Perch',
  genres: ['收纳解谜'],
  engine: 'Cocos Creator',
  engineVersion: '2.4.15',
  stack: 'TypeScript',
  dimension: '2D',
  format: '完整游戏',
  platforms: ['Web'],
  stores: ['Google Play', 'TikTok'],
  hasLab: false,
  headline: '从海港出发，送完 30 站',
  description: '在层层叠放的货物里找齐订单，装箱、分拣，再把包裹送到动物朋友手中。每到一站，就为相册添一张照片。',
  scenes: [
    ['收纳装箱', 'x-pack3', '面包店的货架与面包、蛋糕两张订单', '第 3 站来到面包店。每次只能拿走最上面的物品，暂时用不上的可以先放进暂存格。'],
    ['快递分拣', 'x-sort6', '第 6 关传送带和五个投递口', '看圆标选目的地，方标显示箱内物品。即使装了同样的东西，两个包裹也可能要送往不同站点。'],
    ['到站签收', 'x-arrival1', '海港的小猫收到包裹，获得三星', '分拣时不会立即提示对错。等到客户拆开包裹，才能知道这一趟有没有送错。'],
    ['海报', 'poster-5-small', '收集 30 张动物照片的游戏海报', '集齐 30 站的签收照片，回看每一站的动物朋友和星级。官网可浏览全部五张海报。'],
  ],
  icon: base + 'images/parcel-perch/icon.png',
  href: parcelSite,
  demoUrl: parcelGame,
  color: '#74e8bf',
}

export const parcelAd: Project = {
  id: 'playable-parcel-perch',
  title: 'Parcel Perch 试玩版',
  genres: ['收纳解谜'],
  engine: 'HTML5',
  stack: 'TypeScript · DOM / CSS',
  dimension: '2D',
  format: '试玩广告',
  platforms: ['Web'],
  stores: [],
  hasLab: false,
  headline: '海港第一单',
  description: '试玩广告直接从首关开始。把 12 件物品装进 4 只纸箱，再为传送带上的 8 件快递找到正确的出口。',
  scenes: [
    ['首关打包', 'start', '海港的桌面上叠放着书本、相片、围巾和相机', '先找书本和相片。第一只箱子封好以后，可以自己选接下来要装围巾还是相机。'],
    ['选择出口', 'gameplay', '带有海鹦圆标的包裹和三个分拣出口', '海鹦圆标代表 Harbor。把包裹拖到左侧的出口，或直接轻点对应的标志。'],
    ['三星签收', 'finish', '小猫签收全部正确的快递，获得三颗星', '8 件全部送对，小猫开心地签收。选择 Play again 可以重玩，Play full game 则会进入 30 关完整版。'],
    ['海报', 'poster', '小猫签收快递的游戏海报', '海港的小猫收到了正确的包裹。试玩广告保留了首关从打包到签收的完整流程。'],
  ],
  icon: base + 'images/playable-parcel-perch/icon.svg',
  href: parcelSite + '#try',
  demoUrl: parcelGame + 'try/',
  color: '#ffce75',
}

const yarnSite = base + 'games/curly-yarn/' + entry

export const curlyYarn: Project = {
  id: 'curly-yarn',
  title: 'Curly Yarn',
  genres: ['拆线解谜', '模拟经营'],
  engine: 'Cocos Creator',
  engineVersion: '2.4.15',
  stack: 'TypeScript · SpriteFrame / Graphics',
  dimension: '2D',
  format: '完整游戏',
  platforms: ['Web'],
  stores: ['Google Play', 'TikTok'],
  hasLab: false,
  headline: '一幅针织画，六份毛线订单',
  description: '帮红帽狐狸经营毛线小店。看准织物下沿的颜色，用四个工作位轮流收线，在客人等不及之前交齐订单。',
  scenes: [
    ['拆线成团', 'play-red', '草莓针织画下沿正在向第一个红色线轴收线', '第 1 关，小兔要 3 团红毛线。每拆掉一针，上一针就会露出来。红线被挡住时，先收走下方的其他颜色。'],
    ['提前备货', 'play-lily', '第 5 关小鸭等待紫色毛线，下一单需要三团绿色毛线', '第 5 关开始，柜台会预告下一单。趁紫线还在卷，可以先给下一位客人备好绿线。毛线落桌后才算入库。'],
    ['越排取轴', 'play-hook', '第 21 关猫头鹰图案下，钩针指向后排绿色线轴', '第 21 关可以借一枚钩针。平时只能取每列最前面的线轴，这次能直接钩出后排的绿轴，解开被挡住的颜色。'],
    ['海报', 'poster-5-small', '第 30 关热气球针织画宣传海报', '最后一幅画是热气球。先用备用架添一个工作位，再用钩针拿到后排的线轴。官网可以翻看全部 5 张海报。'],
  ],
  icon: base + 'images/curly-yarn/icon.webp',
  href: yarnSite,
  demoUrl: 'https://xuanlong-wang.github.io/curly-yarn/',
  color: '#ffb660',
}

export const curlyYarnAd: Project = {
  id: 'playable-curly-yarn',
  title: 'Curly Yarn 试玩版',
  genres: ['拆线解谜'],
  engine: 'HTML5',
  stack: 'TypeScript · Canvas 2D',
  dimension: '2D',
  format: '试玩广告',
  platforms: ['Web'],
  stores: [],
  hasLab: false,
  headline: '小兔的第一单',
  description: '把毛线小店的首单做成一份独立的 HTML 试玩广告。跟着手势选轴、收线，给小兔递上 3 团红毛线。',
  scenes: [
    ['接单', 'order', '小兔点了三团红毛线，手势指向第一排的红色线轴', '先看清草莓下沿的颜色，再点第一排的红色线轴。第一枚线轴上架时才开始计时。'],
    ['收线', 'wind', '红色、奶白色和青色线轴同时拆解草莓图案', '先拆掉草莓下方的奶白线和青线，让更多红线露出来。四个工作位可以同时收线。'],
    ['递货', 'serve', '柜台右侧出现一团可以交给小兔的红毛线', '红毛线落在右边的小桌上，点一下就能递出一团。其余线轴还在转，不用等它们全部停下。'],
    ['完成', 'complete', '小兔收齐毛线后出现继续游戏和重新试玩两个入口', '交齐 3 团红毛线，就能看到小兔的好评。可以重玩这一单，也可以进入 30 关完整版。'],
  ],
  icon: base + 'images/playable-curly-yarn/icon.webp',
  href: yarnSite + '#try',
  demoUrl: 'https://xuanlong-wang.github.io/curly-yarn-ad/',
  color: '#56dfd8',
}

export const projects: Project[] = [
  blockIsle, mobileMatch3, blockSkipper, twigspanAnts, zombieCleanup, starpatchPier,
  ...playables, parcelPerch, parcelAd, curlyYarn, curlyYarnAd,
]
