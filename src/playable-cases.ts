import type { Demo } from './lab'

// Each example isolates one rule from the corresponding creative's Game.ts.
export const adCases = [
  {
    id: 'playable-pin-rescue', cue: 'glass', topic: '熔岩冷却', stack: 'Cocos · 2D',
    question: ['水已经流下，', '宝箱能落地吗？'],
    description: '熔岩池还差一滴水才会凝成石桥。让最后一滴水落下，观察宝箱的落点。',
    action: '落下第 48 滴 ↓', reset: '退回一滴 ↺',
    principle: '水滴落地时才计入冷却进度',
    explanation: '每滴清水碰到池面时，先从粒子列表移除，再累计落地数量。进度等于落地数量除以 48，最高为 100%。宝箱触地和狐狸走到熔岩边缘时，都要检查同一个冷却状态。',
  },
  {
    id: 'playable-gate-rush', cue: 'arrow', topic: '过门判定', stack: 'Cocos · 3D',
    question: ['穿过数字门，', '人数会翻几次？'],
    description: '第一关从 5 名队员起跑。让队伍跨过右侧的三倍门，观察越过门后连续两帧的人数。',
    action: '穿过三倍门 →', reset: '回到起点 ↺',
    principle: '每道门只在首次越过时生效',
    explanation: '队伍沿跑道前进。累计距离到达关卡配置的门位置时，根据横坐标选择左右两侧的运算，随即把这道门标为已通过。即使某帧直接越过门面也能触发，下一帧则跳过这道门。',
  },
  {
    id: 'playable-zombie-survival', cue: 'tactics', topic: '脉冲范围', stack: 'Cocos · 3D',
    question: ['释放一次脉冲，', '能击中几只？'],
    description: '以屋顶上的队员为中心，试着释放一次电磁脉冲。观察范围内、边界上和范围外的目标。',
    action: '释放脉冲 ◎', reset: '重新充能 ↺',
    principle: '用地面距离判定范围伤害',
    explanation: '释放脉冲时，在 XZ 平面计算每只僵尸与队员的距离。距离严格小于 9.9 个场景单位的目标受到 7 点伤害，恰好在边界上的目标不受伤。判定与相机角度无关。',
  },
  {
    id: 'playable-screw-workshop', cue: 'blocks', topic: '暂存回填', stack: 'Cocos · 2D',
    question: ['红盒装满后，', '黄螺丝去哪儿？'],
    description: '红色工具盒还差一颗，黄色螺丝正在暂存槽里。放入最后一颗红螺丝，看看换盒后的收纳顺序。',
    action: '装入红螺丝 ↓', reset: '还原工具盒 ↺',
    principle: '先换满盒，再检查暂存槽',
    explanation: '同色螺丝集齐三颗就更换工具盒。第一关最先补入的是黄盒。每次结算会从暂存槽中找出能装盒的第一颗螺丝，等移动完成后继续检查。暂存槽没有可回填的螺丝时才判定是否满槽。',
  },
  {
    id: 'playable-bloom-defense', cue: 'wood', topic: '守卫合成', stack: 'Cocos · 2D',
    question: ['两株幼苗合成，', '会空出哪一格？'],
    description: '第一关的上排有两株幼苗。把左侧幼苗拖到中间，观察守卫等级和可种植的位置。',
    action: '向右合成 →', reset: '恢复阵形 ↺',
    principle: '同级守卫在落点升级',
    explanation: '落点为空就移动，并保留攻击冷却时间。两个守卫同级且未到三级时，落点升一级并清空起点。等级不符就保留原阵形。这样一次拖动只会改变参与操作的两个格子。',
  },
  {
    id: 'playable-parking-jam', cue: 'arrow', topic: '车道检测', stack: 'Cocos · 3D',
    question: ['车头前面有空位，', '就能出港吗？'],
    description: '这个示例只保留两辆车。横向车辆前面虽然有空位，但车道还没打通。先让竖向车辆驶离。',
    action: '移走前车 ↑', reset: '恢复车阵 ↺',
    principle: '从车头前一格一直检查到出口',
    explanation: '海港用 6 列、9 行的网格记录车位，每辆车占相邻两格。沿车头方向逐格检查，遇到停放或碰撞回弹的车辆就记录可移动距离。一直检查到边界还没有障碍时，车辆才可以出港。',
  },
  {
    id: 'playable-star-blocks', cue: 'blocks', topic: '落点预览', stack: 'Cocos · 2D',
    question: ['松手之前，', '能收几颗星？'],
    description: '第一关的第三行只缺中间两格。把横向双格糖块放到缺口上，预览这一行能收集的星星。',
    action: '预览双格糖块 ↓', reset: '移开糖块 ↺',
    principle: '用候选位置预演整行和整列',
    explanation: '预览时把糖块覆盖的格子放入临时集合，与原棋盘一起检查 8 行和 8 列。把将要消除的格子去重，再与星星位置对照。松手前移动预览不会消耗步数或改写棋盘。',
  },
  {
    id: 'playable-island-builder', cue: 'wood', topic: '跨岛寻路', stack: 'Cocos · 3D',
    question: ['桥还差一块，', '能去对岸吗？'],
    description: '首关已经交付 5 份木材。补上最后一块桥板，再看伐木工去对岸石堆时会经过哪些位置。',
    action: '补齐木桥 →', reset: '撤下桥板 ↺',
    principle: '建桥进度决定两岛是否连通',
    explanation: '第一关需要 6 份木材，第二关需要 9 份。桥没搭完时，点击对岸会提示先收集木材。完工后，跨岛路线会经过两端的桥头，再走向选中的石堆，避免角色从海面抄近路。',
  },
] satisfies Omit<Demo, 'render'>[]
