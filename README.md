# CocosGamePortfolio

[访问作品集](https://xuanlong-wang.github.io/CocosGamePortfolio/) · [浏览六款游戏](https://xuanlong-wang.github.io/CocosGamePortfolio/#works) · [预览和下载简历](https://xuanlong-wang.github.io/CocosGamePortfolio/resume/)

王璇珑的游戏客户端开发作品集。个人首页展示可拖动的 3D 场景，向下依次是作品集、作品专题、技术拆解、多端开发、AI 协作、简历与联系。每款游戏有独立官网，试玩在对应的 GitHub Pages 页面打开。

[Starpatch Pier](https://xuanlong-wang.github.io/CocosGamePortfolio/games/starpatch-pier/) 为第六款作品。[七星齐射演示](https://xuanlong-wang.github.io/CocosGamePortfolio/?case=starpatch-pier#lab) 展示首关同色连通、计分、击退和两种炮塔改装。当前只展示 iOS 客户端和 Web 试玩。

早期版本资料见[五款作品版制作计划](docs/网站制作计划-五款作品版.md)和[验收记录](docs/五款作品版验收记录.md)。

主站使用浏览器原生上下滚动。首页姓名和职业介绍依次入场，后续内容第一次滚入视野时轻微上移、淡入，回看时保持可见。[观看入场与回滚预览](docs/scroll-reveal.mp4)

首页模型可以拖动，作品环支持横向切换。点击「查看作品」展开游戏画面、海报、玩法说明与技术栈。查看[桌面版图文展示](docs/screenshots/briefs-desktop.png)和[手机版图文展示](docs/screenshots/briefs-mobile.png)。

首次点击页面后开始循环播放《浮光 Afterglow》。顶部的声波按钮可以随时静音，旁边的箭头可打开设置，分别调整背景音乐和交互音效。主站、站内简历和各游戏官网共用声音偏好。滚动、自动轮播和 PDF 翻页不触发音效。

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

- 姓名、职业介绍和搜索摘要在 `index.html` 中。首页使用 Three.js 和 GSAP，无法显示 3D 时使用 `public/hero-fallback.png`。
- 「查看作品」的标题和图片组分别由 `headline` 和 `scenes` 提供。每组依次填写按钮文字、图片文件名、替代文字、玩法说明。图片放在 `public/images/<项目目录>/`，填写文件名时省略 `.webp`。
- 作品数据在 `src/projects.ts` 中。每款游戏只添加一条记录，`genres` 可填多个玩法。用 `engine` 区分引擎，用 `platforms` 记录开发平台。专题标记 `featured` 和项目形式 `format` 独立设置。
- `src/collections.ts` 负责合集条件和发行表。仅在已确认上传时填写 `stores`。浏览器试玩地址放在 `demoUrl`，与商店记录分开。未确认的商店链接留空。Unity 和试玩广告会在有匹配作品后自动显示。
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

## GitHub Pages 发布

仓库的 Pages 来源使用 GitHub Actions。推送到 `main` 后，[发布流程](https://github.com/xuanlong-wang/CocosGamePortfolio/actions/workflows/pages.yml) 会按仓库名设置 `SITE_BASE`，运行 `npm ci` 和 `npm run build:site`，只将 `dist/` 的内容部署到网站。可在同一页面查看发布结果或手动重新运行。

## 构建和检查

部署到域名根目录时使用 `npm run build`。若托管在 `/CocosGamePortfolio/`，可按以下方式生成文件并在本地预览。

```sh
SITE_BASE=/CocosGamePortfolio/ npm run build
SITE_BASE=/CocosGamePortfolio/ npm run preview -- --host 127.0.0.1 --port 4188
```

本地运行 `npm run build` 会同时生成网站发布目录 `dist/` 和可双击打开的 `preview/`。两个目录都无需提交。发布前检查直接打开每款游戏页面、从详情返回时保留筛选、查看海报、试玩和简历翻页下载。
