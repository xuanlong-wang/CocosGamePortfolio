# CocosGamePortfolio

[访问作品集](https://xuanlong-wang.github.io/CocosGamePortfolio/) · [浏览全部作品](https://xuanlong-wang.github.io/CocosGamePortfolio/#works) · [试玩广告作品环](https://xuanlong-wang.github.io/CocosGamePortfolio/?collection=playable#works) · [预览和下载简历](https://xuanlong-wang.github.io/CocosGamePortfolio/resume/)

王璇珑的游戏客户端开发作品集。个人首页展示可拖动的 3D 场景，向下依次是作品集、作品专题、技术拆解、多端开发、AI 协作、简历与联系。每款游戏有独立官网，试玩在对应的 GitHub Pages 页面打开。

共 8 款完整游戏和 10 款试玩广告。「Cocos」只收录 5 款用该引擎开发的完整游戏。「全部作品」和简历轮播均展示 18 项。

[Curly Yarn 毛线小店](https://xuanlong-wang.github.io/CocosGamePortfolio/games/curly-yarn/)收录了 6 幅可切换的针织画、第 5 关实录、5 张海报和开发笔记。狐狸图标对应 [30 关完整版](https://xuanlong-wang.github.io/curly-yarn/)，小兔图标对应[首单试玩](https://xuanlong-wang.github.io/curly-yarn-ad/)。两个入口共用一个站内官网，广告入口直达[小兔的第一单](https://xuanlong-wang.github.io/CocosGamePortfolio/games/curly-yarn/#try)。

[Parcel Perch 官网](https://xuanlong-wang.github.io/CocosGamePortfolio/games/parcel-perch/)和[首关广告介绍](https://xuanlong-wang.github.io/CocosGamePortfolio/games/parcel-perch/#try)共用一个页面。海鹦图标对应 [30 关完整版](https://xuanlong-wang.github.io/parcel-perch/)，橘猫图标对应[首关试玩](https://xuanlong-wang.github.io/parcel-perch/try/)。两个 Web 包由游戏仓库托管，作品集只发布官网和展示素材。

作品环沿圆弧连续轮播。超过 6 款时，远端图标逐渐虚化、隐去，前方保留约三分之二圈。可拖动、点击图标、使用左右箭头或暂停轮播。查看详情、展开筛选或离开作品环时自动暂停。网格、单件作品和开启「减少动态效果」时默认静止。

作品可按玩法、画面维度（2D / 3D）和开发方式（Cocos / iOS 原生）筛选。开发方式与上方作品集标签联动。Cocos 只收录完整游戏，试玩广告有独立作品环，可按玩法和画面维度筛选。发行平台可在作品详情和发行表中查看。

[Starpatch Pier](https://xuanlong-wang.github.io/CocosGamePortfolio/games/starpatch-pier/) 为第六款作品。[七星齐射演示](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=starpatch-pier#lab) 展示首关同色连通、计分、击退和两种炮塔改装。

在[作品专题](https://xuanlong-wang.github.io/CocosGamePortfolio/#series)查看已发行平台。当前 3 款 iOS 原生游戏已在 App Store、Google Play 和 TikTok 发行，5 款 Cocos 完整游戏已在 Google Play 和 TikTok 发行。Block Isle Solitaire 的开发平台为 iOS，发行记录保留 Google Play 和 TikTok。国内暂时展示抖音小游戏与 TapTap 的上线经历。

国内、海外列表分别保留阅读位置。内容超出可用高度时，表头固定，作品向上循环滚动。鼠标悬停、键盘聚焦或触摸可暂停，支持手动滚动和「暂停滚动」按钮。开启系统「减少动态效果」时，列表默认静止。

早期版本资料见[五款作品版制作计划](docs/网站制作计划-五款作品版.md)和[验收记录](docs/五款作品版验收记录.md)。

主站使用浏览器原生上下滚动。首页姓名和职业介绍依次入场，后续内容第一次滚入视野时轻微上移、淡入，回看时保持可见。[观看入场与回滚预览](docs/scroll-reveal.mp4)

首页模型可以拖动，作品环支持横向切换。点击「查看作品」展开游戏画面、海报、玩法说明与技术栈。查看[桌面版图文展示](docs/screenshots/briefs-desktop.png)和[手机版图文展示](docs/screenshots/briefs-mobile.png)。

访问网站根地址时，入口会安静等候。点击「打开作品集」、轻触玻璃十字键或按回车，光轨散开，十字键移到个人首页，同时轻响一次玻璃音效并循环播放《浮光 Afterglow》。可以先用右上角的开关静音。首页左下角的「返回入口」会停止播放，方便重新观看。开启系统的「减少动态效果」后，转场改用短暂淡入淡出。

作品、技术拆解、简历等链接可直接访问。站内跳转延续播放进度。浏览器限制自动播放时，直接访问的页面会在首次点击、轻触或按键时重试。进入首页后，顶部声波按钮可静音，旁边的箭头可分别调整背景音乐和交互音效。主站、站内简历和各作品页共用声音偏好。滚动、自动轮播和 PDF 翻页保持安静。

## 本地预览

在访达双击项目根目录的 `index.html` 即可打开本地版。它会自动进入 `preview/index.html`，无需启动服务。需要复制本地版时，请保留整个 `preview` 文件夹。游戏试玩和在线简历需要联网。

从仓库重新下载项目后，先运行一次 `npm ci` 和 `npm run build:local` 生成本地版。修改作品或简历后，再次运行 `npm run build:local` 更新预览。

## 开发时实时预览

使用 Node.js 22.12 或更新的 22.x 版本。在项目目录中运行以下命令。

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5188
```

打开 [个人首页](http://127.0.0.1:5188/)、[作品集](http://127.0.0.1:5188/#works) 或 [简历](http://127.0.0.1:5188/resume/)。首次安装或依赖发生变化时才需要运行 `npm ci`。

## 内容维护

- 首页入口先绘制场景，随后按声音设置低优先级预取音频。打开作品集时预加载前方圆弧及两侧相邻图标。简历轮播按位置补图，横版封面通常使用项目目录下约 600 像素宽的 `card.webp`，例外在 `src/resume-carousel.ts` 中配置。
- 游戏官网保留首屏主图的 `src`。后续图集可用 `data-src="../../images/项目目录/缩略图.webp"` 并写明宽高，再在页面初始化时调用 `lazyPictures()`。原图用独立的放大或下载链接，实录在点击播放时加载。
- 姓名、职业介绍和搜索摘要在 `index.html` 中。入口与首页共用 `src/sculpture.ts` 中的场景，`src/entry/` 负责转场、光轨、模型和渲染。设备无法流畅运行 WebGL 时，使用同一组模型预渲染的 `controls.webp`，保留入场与拖动交互。
- 「查看作品」的标题和图片组分别由 `headline` 和 `scenes` 提供。每组依次填写按钮文字、图片文件名、替代文字、玩法说明。图片放在 `public/images/<项目目录>/`，填写文件名时省略 `.webp`。
- 作品数据在 `src/projects.ts` 中。完整游戏和独立试玩广告分别建档。每项的 `genres` 可填多个玩法。用 `engine` 区分引擎，用 `platforms` 记录开发平台。专题标记 `featured` 和项目形式 `format` 独立设置。没有技术演示的作品设为 `hasLab: false`。
- `src/collections.ts` 负责合集与开发方式的对应关系，`src/gallery.ts` 负责作品筛选。`src/releases.ts` 负责国内外平台和发行记录，`src/release-scroll.ts` 负责循环滚动。
- 新增项目时，按 `AGENTS.md` 逐款列出发行平台选项，等本人确认后填写 `stores`。引擎和开发平台分别填入 `engine` 和 `platforms`，Web 试玩地址填入 `demoUrl`。仅有 Web 试玩时，`stores` 留空。新增发行渠道时，在对应市场的平台列表中同步登记。
- 带录屏的 8 款广告数据在 `src/playables.ts`，详情页共用 `src/playable-page.ts` 和 `src/playable-page.css`。案例文案与示意图分别在 `src/playable-cases.ts` 和 `src/playable-lab.ts`。可用 `?collection=playable&work=playable-pin-rescue#works` 选中作品，用 `?case=playable-pin-rescue#lab` 打开技术拆解。
- 新增作品时，在 `games/<项目目录>/index.html` 创建独立页面，把素材放入 `public/images/<项目目录>/`，再将该作品加入 `projects` 数组。构建时会自动发现新页面。核对详情页中的试玩链接与作品数据一致，返回链接指向 `../../#works`。
- 在 `src/lab.ts` 用相同的项目 ID 注册演示，规则放在 `src/lab-rules.ts`。核对演示结果、重置与键盘操作后，同步更新 `scripts/checks/` 对应测试。04 与 05 的文案、对照数据和画幅映射在 `src/story.ts`。
- 简历预览和下载共用 `public/resume/wang-xuanlong.pdf`。更换在线地址时同步更新主站和简历页。发布前请确认 PDF 中的个人信息可以公开。
- 简历页「代表作品」轮播自动读取 `src/projects.ts` 中的全部作品。新项目默认使用游戏图标，也可以在 `src/resume-carousel.ts` 的 `artwork` 中指定项目图片目录下的横版封面。
- `src/audio/` 存放背景音乐和 11 个交互音效。循环区间与音效顺序在 `src/sound-engine.ts` 中定义，声音面板和通用交互在 `src/sound.ts` 中维护。

| 作品 | 目录 | 客户端技术 |
| --- | --- | --- |
| Block Isle Solitaire | `games/block-isle/` | Cocos Creator、TypeScript |
| MobileMatch3 | `games/mobile-match3/` | Cocos Creator、TypeScript |
| Block Skipper | `games/block-skipper/` | Swift、UIKit |
| Twigspan Ants | `games/twigspan-ants/` | Swift、UIKit |
| 僵尸清除计划 | `games/zombie-cleanup/` | Cocos Creator 3.8.8、TypeScript、Android |
| Starpatch Pier | `games/starpatch-pier/` | iOS、Swift、SwiftUI、UIKit、Core Animation |
| Parcel Perch | `games/parcel-perch/` | Cocos Creator 2.4.15、TypeScript、Web |
| Curly Yarn | `games/curly-yarn/` | Cocos Creator 2.4.15、TypeScript、SpriteFrame、Graphics、Web |

### 试玩广告

[Curly Yarn 试玩版](https://xuanlong-wang.github.io/CocosGamePortfolio/?work=playable-curly-yarn#works)复用完整版的 TypeScript 收线和订单逻辑，用 Canvas 2D 呈现 45 秒的一单挑战，仅提供 Web 试玩。

[Parcel Perch 试玩版](https://xuanlong-wang.github.io/CocosGamePortfolio/?work=playable-parcel-perch#works)用 TypeScript 和 HTML 制作，复用首关装箱逻辑，官网展示首关打包、分拣和签收画面。

下表中的 8 款广告均使用 Cocos Creator 3.8.8 和 TypeScript 开发，提供两关试玩链接、手机扫码、录屏、海报和技术演示。录屏在点击后加载。

| 作品 | 画面 | 技术演示 |
| --- | --- | --- |
| [熔洞救援](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-pin-rescue/) | 2D | [熔岩冷却](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-pin-rescue#lab) |
| [云桥冲锋](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-gate-rush/) | 3D | [过门判定](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-gate-rush#lab) |
| [最后一班直升机](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-zombie-survival/) | 3D | [脉冲范围](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-zombie-survival#lab) |
| [发条工坊](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-screw-workshop/) | 2D | [暂存回填](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-screw-workshop#lab) |
| [萌芽保卫战](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-bloom-defense/) | 2D | [守卫合成](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-bloom-defense#lab) |
| [海港挪车](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-parking-jam/) | 3D | [车道检测](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-parking-jam#lab) |
| [星糖方块](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-star-blocks/) | 2D | [落点预览](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-star-blocks#lab) |
| [灯塔小岛](https://xuanlong-wang.github.io/CocosGamePortfolio/games/playable-island-builder/) | 3D | [跨岛寻路](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=playable-island-builder#lab) |

## GitHub Pages 发布

仓库的 Pages 来源使用 GitHub Actions。推送到 `main` 后，[发布流程](https://github.com/xuanlong-wang/CocosGamePortfolio/actions/workflows/pages.yml) 会按仓库名设置 `SITE_BASE`，运行 `npm ci` 和 `npm run build:site`，只将 `dist/` 的内容部署到网站。可在同一页面查看发布结果或手动重新运行。

## 构建和检查

部署到域名根目录时使用 `npm run build`。若托管在 `/CocosGamePortfolio/`，可按以下方式生成文件并在本地预览。

```sh
SITE_BASE=/CocosGamePortfolio/ npm run build
SITE_BASE=/CocosGamePortfolio/ npm run preview -- --host 127.0.0.1 --port 4188
```

本地运行 `npm run build` 会同时生成网站发布目录 `dist/` 和可双击打开的 `preview/`。两个目录都无需提交。发布前检查直接打开每款游戏页面、从详情返回时保留筛选、查看海报、试玩和简历翻页下载。

在已安装 Playwright 和 Chrome 的测试环境运行 `node scripts/checks/orbit.cjs`，检查圆弧轨迹、虚化、循环、手动暂停和分类切换。运行 `node scripts/checks/playables.cjs` 检查试玩广告筛选、详情、录屏、二维码图片和技术演示。运行 `node scripts/checks/parcel-perch.cjs` 检查双入口、图标、海报、试玩链接和返回时的作品选择。`TEST_ROOT=local` 检查双击版，也可以将 `TEST_ROOT` 设为带末尾斜杠的线上作品集地址。

运行 `node scripts/checks/releases.cjs` 核对各款游戏的发行平台、列表循环衔接、触屏手势、鼠标滚轮、暂停与国内外切换。

运行 `node scripts/checks/lazy.cjs` 验证首次打开和恢复作品时的请求、作品环与简历轮播补图、音频优先级、海报放大和按需播放实录。

运行 `node scripts/checks/curly-yarn.cjs` 验证毛线小店和首单广告的分类、发行记录、回到作品集时的选中状态、简历轮播、关卡图鉴、海报浏览和实录字幕。

运行 `node scripts/checks/entry.cjs` 验证入口、触摸和键盘操作、重播、静音与直达链接。运行 `node scripts/checks/sound.cjs` 可在静音浏览器中测量音乐和音效信号，检查允许和限制自动播放时的启动方式、静音偏好、站内续播及交互反馈。
