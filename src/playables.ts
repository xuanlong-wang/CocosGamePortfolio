import type { Project } from './projects'

// The eight Web Mobile builds are independent of the portfolio and its host path.
type Creative = Pick<Project, 'id' | 'title' | 'description' | 'headline' | 'scenes' | 'dimension' | 'color'> & {
  name: string
  genre: string
  second: string
  bytes: number
}

const creatives: Creative[] = [
  {
    id: 'playable-pin-rescue', title: '熔洞救援', name: 'Ember Rescue',
    dimension: '2D', genre: '拉针解谜', color: '#ffb54c', bytes: 2277046,
    description: '先用清水冷却熔岩，再把小狐狸救出矿洞。', headline: '一池清水，一座熔岩桥',
    second: '左右镜像布局，水道中增加一道金针。',
    scenes: [
      ['开局', 'start', '熔洞救援的竖屏初始画面', '狐狸被困在矿洞左下方，清水与宝箱由两根金针托住。'],
      ['冷却熔岩', 'gameplay', '清水流入熔岩池，宝箱仍由右侧金针托住', '先放水，等熔岩凝成石桥再放宝箱。最后抽掉挡住小狐狸的竖针。'],
      ['通关', 'finish', '熔洞救援通关结算与下一关按钮', '小狐狸拿到了宝箱。这次演示从拉开第一根金针到救援成功，用时 4.6 秒。'],
      ['海报', 'poster', '熔洞救援竖版宣传海报', '戴绿领巾的橘色小狐狸躲在熔岩上方，清水从洞顶落下。'],
    ],
  },
  {
    id: 'playable-gate-rush', title: '云桥冲锋', name: 'Cloud Brigade',
    dimension: '3D', genre: '数字跑酷', color: '#78d9ff', bytes: 2349895,
    description: '左右滑动，穿过数字门，带队击败终点守卫。', headline: '在云桥上算好下一步',
    second: '起始人数改为 7，守卫护甲提高至 61，数字门与路障重新排列。',
    scenes: [
      ['开局', 'start', '云桥冲锋的竖屏初始画面', '五名蓝色队员面前是增加八人和人数翻三倍两扇门。'],
      ['数字选门', 'gameplay', '蓝色队伍穿过数字门，跑向红色守卫', '滑动选择数字门，尽量拿到金色徽章。冲过终点时，队伍人数必须大于守卫的护甲值。'],
      ['通关', 'finish', '云桥冲锋通关结算与下一关按钮', '77 名队员抵达终点，守卫有 42 点护甲。交锋后还剩 35 人，队伍顺利过关。'],
      ['海报', 'poster', '云桥冲锋竖版宣传海报', '蓝色跑者从云上的数字门冲出，终点处有一位红色守卫。'],
    ],
  },
  {
    id: 'playable-zombie-survival', title: '最后一班直升机', name: 'Last Airlift',
    dimension: '3D', genre: '生存射击', color: '#d2f16c', bytes: 2343383,
    description: '拖动走位，拾取补给，在尸潮中等到救援。', headline: '守住屋顶，赶上最后一班直升机',
    second: '救援等待时间从 19 秒变为 24 秒，增援更密集，并增加一份恢复补给。',
    scenes: [
      ['开局', 'start', '最后一班直升机的竖屏初始画面', '屋顶中央的队员被僵尸包围，附近有两箱补给。'],
      ['电磁脉冲', 'gameplay', '屋顶的队员释放脉冲击退靠近的僵尸', '拖动走位，角色自动瞄准最近的敌人。拾取闪电增强火力，被包围时释放脉冲，救援抵达后前往绿色停机坪。'],
      ['通关', 'finish', '最后一班直升机通关结算与下一关按钮', '直升机带着队员安全撤离。这次演示共击退 107 只僵尸，保住了 4 颗心。'],
      ['海报', 'poster', '最后一班直升机竖版宣传海报', '穿蓝色装备的队员守在屋顶，直升机从晚霞中飞来。'],
    ],
  },
  {
    id: 'playable-screw-workshop', title: '发条工坊', name: 'Clockwork Club',
    dimension: '2D', genre: '螺丝拆解', color: '#ffaf77', bytes: 2202467,
    description: '拧下同色螺丝装满工具盒，拆开整座机械装置。', headline: '按颜色拆开机械火箭',
    second: '火箭换成带太阳能翼的卫星，零件含 15 颗螺丝和 5 种颜色。',
    scenes: [
      ['开局', 'start', '发条工坊的竖屏初始画面', '工作台上方有红、蓝两个工具盒，下方是一枚由多层零件固定的火箭。'],
      ['拆卸零件', 'gameplay', '拆下火箭上的螺丝，零件绕固定点摆动', '先拆下和工具盒同色的螺丝。每盒装满三颗就会换色，暂时放不下的螺丝会占用暂存槽。'],
      ['通关', 'finish', '发条工坊通关结算与下一关按钮', '12 颗螺丝全部归位。下一关换成带有太阳能翼的卫星，还会多出一种颜色。'],
      ['海报', 'poster', '发条工坊竖版宣传海报', '红色火箭的外壳、金色齿轮和螺丝在工作台上分散开。'],
    ],
  },
  {
    id: 'playable-bloom-defense', title: '萌芽保卫战', name: 'Bloom Brigade',
    dimension: '2D', genre: '合成塔防', color: '#9ede69', bytes: 2429910,
    description: '种下炮台，合成进化，挡住来偷果实的史莱姆。', headline: '合成守卫，保住草莓小屋',
    second: '初始阵形重新安排，敌人增至 21 只，移动速度和生命值提高。',
    scenes: [
      ['开局', 'start', '萌芽保卫战的竖屏初始画面', '三名幼苗守卫站在弯曲小路两侧，第一波史莱姆正在接近。'],
      ['合成升级', 'gameplay', '升级后的守卫沿着弯道阻挡史莱姆', '把同级守卫拖到一起升级，再用种子补齐空地。冰晶王子能让史莱姆减速，尤其适合拦截最后的首领。'],
      ['通关', 'finish', '萌芽保卫战通关结算与下一关按钮', '三波敌人都被挡在小屋外。这次演示合成了 11 次守卫，击退 17 只史莱姆。'],
      ['海报', 'poster', '萌芽保卫战竖版宣传海报', '幼苗守卫与向日葵在草地上并肩阻击紫色史莱姆。'],
    ],
  },
  {
    id: 'playable-parking-jam', title: '海港挪车', name: 'Harbor Shuffle',
    dimension: '3D', genre: '挪车解谜', color: '#79ddea', bytes: 2346884,
    description: '观察车顶箭头，按顺序驶离拥挤的海港。', headline: '让码头上的车依次出港',
    second: '车辆从 13 辆增至 17 辆，阻挡关系与出场顺序发生变化。',
    scenes: [
      ['开局', 'start', '海港挪车的竖屏初始画面', '海港停车场停了十三辆车，车顶箭头标出每辆车离场的方向。'],
      ['腾出车道', 'gameplay', '海港停车场中的车辆陆续离开', '沿箭头查看前方有没有车，点击通路完整的车辆。发生碰撞会扣一颗心，找不到出口时可以点「提示路线」。'],
      ['通关', 'finish', '海港挪车通关结算与下一关按钮', '13 辆车全部出港。只移走前方畅通的车，就能给后面的车留出空间。'],
      ['海报', 'poster', '海港挪车竖版宣传海报', '黄色出租车驶向海港出口，身后排列着多辆彩色小车。'],
    ],
  },
  {
    id: 'playable-star-blocks', title: '星糖方块', name: 'Starlit Sweets',
    dimension: '2D', genre: '方块消除', color: '#b09cff', bytes: 2031991,
    description: '拖入糖果方块，填满整行或整列，收集星星。', headline: '六步之内，收齐星糖',
    second: '星星增至 8 颗，起始方块变为多格组合，仍然限 6 步完成。',
    scenes: [
      ['开局', 'start', '星糖方块的竖屏初始画面', '八乘八棋盘上分布着五颗金星，下方有三个可放置的糖果方块。'],
      ['整行消除', 'gameplay', '补齐棋盘中的空格，收集星糖', '将糖果拖入空位，补满整行或整列。放下前会高亮即将消除的区域，优先选择带星星的线。'],
      ['通关', 'finish', '星糖方块通关结算与下一关按钮', '用 3 步收齐了 5 颗星星。下一关仍然只有 6 步，目标增加到 8 颗。'],
      ['海报', 'poster', '星糖方块竖版宣传海报', '带有星星的糖果方块在暮色中的云端城堡上空发亮。'],
    ],
  },
  {
    id: 'playable-island-builder', title: '灯塔小岛', name: 'Beacon Bay',
    dimension: '3D', genre: '采集建造', color: '#65eac4', bytes: 2372351,
    description: '伐木采石、搭桥过海，点亮小岛上的灯塔。', headline: '搭一座木桥，点亮海上灯塔',
    second: '在 48 秒内收集 9 份木材和 6 份石材，完成搭桥和修塔。',
    scenes: [
      ['开局', 'start', '灯塔小岛的竖屏初始画面', '两座小岛隔海相望，伐木工站在松树林前，未点亮的灯塔位于对岸。'],
      ['点亮灯塔', 'gameplay', '木桥连通两座岛，修好的灯塔向海面投下两束光', '点松树采木材，送到桥头搭桥。过桥采石后，点击灯塔送入石材，旋转的光束会照亮航线。'],
      ['通关', 'finish', '灯塔小岛通关结算与下一关按钮', '6 份木材铺好桥面，4 份石材修好灯塔。第二关要在 48 秒内交付更多材料。'],
      ['海报', 'poster', '灯塔小岛竖版宣传海报', '戴红色毛线帽的伐木工抱着木材过桥，夕阳映亮海边灯塔。'],
    ],
  },
]

const base = import.meta.env.BASE_URL
const entry = import.meta.env.MODE === 'portable' ? 'index.html' : ''

export const playables = creatives.map(ad => ({
  ...ad,
  format: '试玩广告' as const,
  genres: [ad.genre],
  engine: 'Cocos Creator',
  engineVersion: '3.8.8',
  stack: 'TypeScript',
  platforms: ['Web'],
  stores: [],
  icon: base + 'images/' + ad.id + '/icon.webp',
  href: base + 'games/' + ad.id + '/' + entry,
  demoUrl: 'https://xuanlong-wang.github.io/' + ad.id + '/',
} satisfies Project & Creative))
