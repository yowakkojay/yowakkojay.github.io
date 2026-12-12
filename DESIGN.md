---
name: Yowakko Jay
description: 郁二杰的博客 · AI / 深度学习
colors:
  paper: "oklch(98.48% 0 0)"
  ink: "oklch(26.99% 0.0096 235.05)"
  ink-muted: "oklch(44.6% 0.03 256.802)"
  cinnabar: "oklch(55.27% 0.195 19.06)"
  peacock: "oklch(52.5% 0.115 200)"
  sumi: "oklch(18.15% 0 0)"
  night: "oklch(23.64% 0.0045 248)"
  chalk: "oklch(83.54% 0 264)"
  chalk-muted: "oklch(70.7% 0.022 261.325)"
  phosphor: "oklch(70.91% 0.1415 163.7)"
  sakura: "oklch(70.44% 0.1133 349)"
  moonlight: "oklch(94.66% 0 0)"
  celadon: "oklch(94.8% 0.106 136.49)"
typography:
  display:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif'
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.333
    letterSpacing: "normal"
  headline:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif'
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "normal"
  title:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif'
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.556
    letterSpacing: "normal"
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "normal"
  label:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", "PingFang SC", "Microsoft YaHei", monospace'
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.75
    letterSpacing: "normal"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "48px"
  xl: "64px"
components:
  nav-link:
    textColor: "{colors.cinnabar}"
    padding: "12px 8px"
  nav-link-dark:
    textColor: "{colors.phosphor}"
    padding: "12px 8px"
  link-inline:
    textColor: "{colors.ink}"
  link-inline-dark:
    textColor: "{colors.chalk}"
  chip-updated:
    backgroundColor: "oklch(55.27% 0.195 19.06 / 5%)"
    textColor: "{colors.cinnabar}"
    rounded: "{rounded.lg}"
    padding: "4px 8px"
  chip-updated-dark:
    backgroundColor: "oklch(94.8% 0.106 136.49 / 5%)"
    textColor: "{colors.celadon}"
    rounded: "{rounded.lg}"
    padding: "4px 8px"
  card-note:
    backgroundColor: "oklch(26.99% 0.0096 235.05 / 5%)"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  card-note-dark:
    backgroundColor: "oklch(83.54% 0 264 / 5%)"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  button-icon:
    textColor: "{colors.ink}"
    size: "36px"
    padding: "8px"
  button-icon-hover:
    textColor: "{colors.cinnabar}"
---

# Design System: Yowakko Jay

## Overview

**Creative North Star: "实验笔记本 The Lab Notebook"**

一本摊开在桌上的实验笔记本：克制、精确、有体温。每条记录都有等宽字体的日期戳，每个结论都可以推导，每段代码都可以运行。设计不抢内容的风头——密度舒适的排版、大量留白、列表而非卡片——但每一处保留下来的装饰都有理由：首页 Hero 画布上，一张缓慢形变的损失地形图里，六种梯度下降方案从同一组起点同时出发、走向不同的谷底，这是整本笔记本的扉页版画，声明"这里的数学是活的"。

这个系统有昼夜双重身份。亮色主题是白天实验台上的纸面：近白的纸、蓝灰的墨迹、朱砂红橙的记号笔。暗色主题是深夜的终端：深青灰的屏、粉笔灰的字、磷光薄荷绿的光标。两套主题共享同一副骨架，accent 与链接色随主题翻转色相——切换主题就像从纸笔切换到磷光屏，全页颜色 350ms 原地渐变是这次切换的仪式：内容原地保留，墨色在同一次呼吸里完成转换。

装饰极少，但不冷淡。语气是研究者写给同行的笔记：诚实、可追溯、偶尔玩味（macOS 三色窗口圆点、`#` 标题锚点、鼠标划过时地形塌陷成的势阱）。已确认的反面：不用 emoji 充当图标。

**Key Characteristics:**
- 昼夜双生的色彩系统：accent 与链接色随主题翻转（朱砂 ↔ 磷光，孔雀青 ↔ 樱粉）
- 内容永远是平坦的纸面；阴影只给悬浮其上的铬件（floating chrome）
- 等宽字体只承载元数据（日期、阅读时长、代码、搜索），正文是中文友好的系统无衬线
- 唯一的"大手笔"装饰是 Hero 损失地形画布（调速与优化器选择收在右上角的外观设置面板里）——全站其余部分保持安静
- 所有主题色都是 oklch + `@property` 注册，可以在主题切换时做属性级过渡

## Colors

昼夜双生的双色系统——白天纸面上的朱砂，黑夜终端里的磷光。所有主题色以 `oklch()` 定义并通过 `@property` 注册为可过渡属性；frontmatter 中亮色组与暗色组并列，均为 normative。

### Primary

- **朱砂 Cinnabar Vermilion**（`cinnabar`）：亮色主题的 accent。导航链接、当前页下划线、章节标题、"最新文章"栏头、标题 hover 的 `#` 锚点、阅读进度条、头像描边、Hero 优化器粒子与指针聚光、表单 `accent-color`。它同时是亮色主题的引用色（blockquote 文字、"Updated" 徽章）。
- **磷光 Phosphor Mint**（`phosphor`）：暗色主题的 accent，职责与朱砂一一对应。OG 图的底部描边（#2bbc89）是它的近亲。

### Secondary

- **孔雀 Peacock Cyan**（`peacock`）：亮色主题的链接色。注意：链接常态显示为正文墨色，链接色只在 hover 时出现在下划线上（2px 加粗），以及脚注上标、Pagefind 搜索结果的 hover 态。
- **樱粉 Sakura Pink**（`sakura`）：暗色主题的链接色，职责同上。

### Tertiary

- **青瓷 Celadon**（`celadon`）：暗色主题的引用色。blockquote 斜体文字、"Updated" 徽章的文字与 5% 底色。亮色主题下该职责由朱砂兼任。

### Neutral

- **纸 Paper**（`paper`）：亮色页面底色。
- **墨 Ink**（`ink`）：亮色正文与主要文字。
- **灰墨 Muted Ink**（`ink-muted`）：亮色次要文字——日期、页脚、辅助说明、`#` 锚点常态。
- **松烟 Sumi**（`sumi`）：亮色标题色（`.title`、prose 标题），比正文更黑一等。
- **夜 Night**（`night`）：暗色页面底色，带一丝青相。
- **粉笔 Chalk**（`chalk`）：暗色正文与主要文字。
- **灰粉笔 Muted Chalk**（`chalk-muted`）：暗色次要文字。
- **月光 Moonlight**（`moonlight`）：暗色标题色，比正文更白一等。

### Named Rules

**昼夜法则 The Day-and-Night Rule.** 每一个主题色决策都必须以亮/暗一对的形式交付，写入 `@theme` 与 `html[data-theme="dark"]` 两处。accent 与链接色跨主题翻转色相族，绝不允许只改一个主题或硬编码某一主题的值。

**荧光笔法则 The Highlighter Rule.** accent 是记号笔，不是油漆桶：它出现在导航、当前页标记、2px 进度条、锚点、描边和 hover 态上，任何一屏的占比都很小。它从不填充大面积表面——没有 accent 底色的按钮或卡片。

**揭示法则 The Hover-Reveal Rule.** 链接常态穿正文墨色、带 2px 偏移的细下划线；链接色（孔雀/樱粉）只在 hover 时以加粗下划线（2px）揭示。链接色不是链接的常态颜色。

## Typography

**Display / Body Font:** 系统无衬线栈（ui-sans-serif → PingFang SC / Hiragino Sans GB / Microsoft YaHei / Noto Sans CJK SC，零 webfont）
**Label / Mono Font:** 系统等宽栈（ui-monospace → SFMono / Menlo / Consolas，含 PingFang SC / Microsoft YaHei 中文回退）

**Character:** 不加载任何网络字体是有意为之——中文渲染交给各平台原生字体，零 FOUT、零延迟、原生质感。无衬线承担全部阅读与标题；等宽承担元数据与代码，是笔记本的"仪器字体"。

### Hierarchy

- **Display**（semibold 600, 1.5rem/24px, line-height 1.333）：页面级标题（`.title`）。首页 H1、文章标题。颜色用标题色（松烟/月光），不用 accent。
- **Headline**（semibold 600, 1.25rem/20px, line-height 1.4）：章节标题（"最新文章"、prose 内 H2）。栏头可用 accent 着色（如"最新文章"）。
- **Title**（semibold 600, 1.125rem/18px, line-height 1.556）：prose H3、目录摘要"目录"。
- **Body**（regular 400, 1rem/16px, line-height 1.75）：正文与 UI。1.75 的行高是给中文的呼吸空间。阅读宽度约 65ch。
- **Label**（semibold 600, 1rem/16px, mono）：日期戳、阅读时长、代码、搜索 UI、键盘提示。等宽 + semibold 是元数据的制服。

### Named Rules

**等宽即元数据法则 The Mono-is-Metadata Rule.** 等宽字体只用于日期、阅读时长、代码、搜索框与脚注标号——数据，不是散文。正文、标题、导航永远用无衬线。

**井号法则 The Hash-Mark Rule.** prose 内的标题在左侧沟槽携带一个 `#` 锚点标记：常态用 muted 色、绝对定位在 -1rem 处，hover 时变 accent 色。这是笔记本页边的索引符号，移动端（<sm）不出现。

## Layout

单列居中的阅读版面：内容列最大宽 1024px（max-w-5xl），两侧安全边距 16px（sm 起 32px），顶部留白 32px（sm 起 40px）。页眉为液态玻璃悬浮胶囊，头像、站点名、主导航与搜索/主题工具整合在同一条导航中。

节奏靠垂直间距而非分隔线：区块之间 48–64px（mb-12 / mt-16），列表条目间 16px（space-y-4）。正文阅读宽度约 65ch，prose 内标题上间距 48px。文章页在 lg（1024px）以上出现右侧粘性目录栏（basis-64，top-28），目录可伸出内容列右缘；移动端目录默认折叠为 `<details>`。页脚 `mt-auto` 贴底，短页面不留空洞。

正文断点为 sm（640px）与 lg（1024px，文章页双栏）。玻璃导航在 768px 起展开横向链接，更窄时使用下拉菜单；侧栏目录在导航下方 112px 处吸顶，章节跳转预留 7rem 顶部空间。

## Elevation & Depth

**纸面平，铬件浮。** 内容表面永远平坦——文章、列表、Note 卡片、GitHub 卡片都没有阴影；深度靠 5% 文字色叠层（global-text/5）的色调分层表达。阴影是结构信号，只标记"这一层浮在纸面之上"的 UI 铬件：右上角搜索/主题控制 pill、移动端下拉菜单。搜索对话框另有 8px 背景模糊，图片灯箱用 80% 黑遮罩。

### Shadow Vocabulary

- **chrome-low**（`box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05)` + 1px ring `rgb(0 0 0 / 0.10)`，暗色 ring 换 `rgb(255 255 255 / 0.15)`）：悬浮控制 pill（搜索 + 主题切换）。
- **chrome-high**（`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` + 同款 ring）：移动端导航下拉菜单。

### Named Rules

**浮铬法则 The Floating Chrome Rule.** 阴影只允许出现在悬浮于内容之上的铬件（控制 pill、下拉菜单、对话框、灯箱）。内容表面——卡片、列表、文章体——永远平坦。新增 UI 时先问："它浮在纸面上吗？"不是，就没有阴影。

## Shapes

小半径、诚实几何。圆角预算克制：行内代码 2px、代码块 4px、卡片与下拉菜单 6px、徽章 8px——没有超过 8px 的圆角矩形。完全圆（9999px）只给真正的 pill 与圆：头像、36px 图标按钮、回到顶部按钮、头像的 accent 描边。

直线与虚线是笔记本的标尺：表格用 1px 虚线（dashed #666）作行间与表头分隔，hr 也是虚线；行内代码带 1px 点线（dotted）边框。引用块没有左边框——它靠颜色（青瓷/朱砂）与斜体自成一体。标志性的剪影是等高线：Hero 画布里损失地形一圈圈嵌套的闭合曲线。

### Named Rules

**圆角预算法则 The Radius Budget Rule.** 圆角矩形不超过 8px；9999px 完全圆是 pill 与纯圆控件的特权，不分配给卡片或内容容器。

## Components

### 链接（cactus-link）

内容链接的角色：安静，但 hover 时开口说话。
- **Style:** 正文墨色 + 下划线（underline-offset 2px），常态下划线颜色同文字
- **Hover:** 下划线加粗到 2px 并染成链接色（孔雀/樱粉），文字颜色不变
- **变体:** 标签链接带 `#` 前缀（`before:content-['#']`），脚注上标带 `[ ]` 包围，hover 变链接色

### 导航（Nav）

- **材质:** iOS 26 液态玻璃复刻，分层堆叠：① 底色近乎全透明（亮 3% / 暗 5%）；② 光学层 `.glass-optical`（放大 2rem、被 `.glass-layers` 裁剪盒裁回玻璃形状）施加 `blur(2px) saturate(180%) brightness(1.06)` 清玻璃高饱和提亮（暗色 brightness 1.38 做亮度提升）；③ 位移层 `.glass-warp`（同样放大裁剪）叠加 `backdrop-filter: url(#liquid-glass-lens)`（feImage 横纵渐变贴图 + feDisplacementMap scale 42 + 湍流微波纹 scale 8），贴图方向为**边缘向内拉**（厚玻璃边缘把世界向内弯折）——边缘只采样玻璃内部已提亮的内容，不会拉入外部暗色像素；仅 Chromium 渲染，Safari/Firefox 自动退化为无此层；④ `::after` 用 xor mask 做 1.1px 边缘环，conic-gradient 主高光弧朝向光源 `--light-angle`，两侧带蓝/粉低透明色散；⑤ `.glass-tint` 底色、表面高光与内缘受光 + 大半径柔投影。⚠️ 位移滤镜的采样元素必须大于可见玻璃并被裁剪，否则会从快照边界外拉入未提亮背景形成暗斑（"黑色星星"）。玻璃仅用于导航这一层浮动 UI。
- **桌面:** 整条 64px 高的胶囊导航距视口顶部 16px 吸顶。左侧头像与名称，中间导航，右侧搜索和主题按钮；当前页使用 accent 色，滑动胶囊带弹性回弹（520ms `cubic-bezier(.32,1.35,.42,1)`）。客户端导航重建后，滑块从模块级记录的上一页位置滑到新页当前项（首次访问直接就位，ResizeObserver 初始通知被跳过以免打断）；表面高光与镜边光源角 `--light-angle` 由指针位置驱动，rAF 阻尼最短弧跟随，离开后停在最后位置，不复位到固定坐标；收敛后结束动画循环。
- **移动:** 同材质、28px 圆角下拉菜单；当前页背景始终由 `aria-current` 决定，与键盘焦点分离，不使用桌面的滑动胶囊。展开时聚焦当前项（无当前项时聚焦第一项）；点击外部、焦点离开或 Escape 关闭。小高度视口下菜单可内部滚动。所有监听器随客户端导航清理。
- **菜单入场:** 460ms 弹性回弹（translateY -14px → 过冲 +2px → 0，配合 scale 0.94 → 1.012 → 1），transform-origin 顶部，玻璃材质从首帧保持一致。禁止在 backdrop-filter 的祖先上做 opacity 动画，以免改变 backdrop root，造成动画结束时背景采样突然恢复的闪烁。
- **降级:** `prefers-reduced-motion` 关闭滑动与展开动画；减少透明度/提高对比度偏好及不支持 backdrop-filter 的浏览器使用实色背景。
- **圆角例外:** 液态玻璃导航与菜单为浮动 chrome，采用上述胶囊/28px 圆角，不改变正文卡片的圆角预算。

### 文章列表行（Post Preview）

- **Style:** 等宽 semibold 的 muted 日期戳（min-w-30）+ 标题 cactus-link；桌面端日期与标题同列网格（`grid-cols-[auto_1fr]`），摘要缩进对齐标题列
- **摘要:** 三行截断的斜体引用（line-clamp-3）

### Note 卡片 / GitHub 卡片

- **Corner Style:** 6px 圆角（rounded-md）
- **Background:** 5% 文字色叠层（global-text/5）——色调分层，无阴影、无边框
- **Internal Padding:** 12px 16px（px-4 py-3）
- GitHub 卡片内含头像圆、标题、描述与星/叉/协议 chips（16px mask 图标 + 文字）；加载态用 50% 文字色 pulse 骨架

### 徽章（Updated Chip）

- **Style:** 引用色文字 + 同色 5% 底色，8px 圆角，padding 4px 8px

### Admonition（边注）

- **Style:** 2px 左边框（类型色）+ 类型色 5% 底色，无圆角，padding 16px 0 16px 16px
- **Title:** 类型色、bold、capitalize，前置 16px mask 图标
- **类型色:** note 蓝（blue-400）、tip 青柠（lime-500）、important 紫（purple-400）、caution 橙（orange-400）、warning 红（red-500）
- **补写（addendum）** 沿用主题强调色，用铅笔图标和 14px 等宽日期标出补写时间。区块内段距 8px，与正文间隔 24px。

### 代码块（Expressive Code）

- **Style:** dracula（暗）/ github-light（亮）双主题，4px 圆角，无窗口阴影，14px 等宽，行高 1.714rem
- **Frame:** 终端窗口的三个圆点改为 macOS 风格红/黄/绿三色（#FF5F57 / #FEBC2E / #28C840）
- **行内代码:** 等宽 14px，随代码主题着色；未被主题接管时带 1px 点线边框与 2px 圆角

### 目录（TOC）

- **Style:** `<details>` 折叠，摘要"目录"用 Title 级（18px semibold），marker hover 变 accent；条目缩进 16px
- **桌面:** 粘性右侧栏（top-28，避开悬浮导航），默认展开；**移动:** 默认折叠

### 搜索（Pagefind）

- **Style:** 对话框 + 8px 背景模糊；UI 字体为等宽；触发按钮是 36px 方角图标钮，hover 变 accent
- **结果链接:** 底部 6px 渐变模拟的粗下划线，hover 变链接色；匹配词 `<mark>` 用标题色 + semibold

### 主题切换（Theme Toggle）—— 签名组件

36px 图标按钮，日/月 SVG 在缩放与透明度间互换，hover 变 accent。点击触发全页颜色 350ms 原地渐变（cubic-bezier(0.41, 0.1, 0.13, 1)，慢启动快收尾）：临时挂 `.theme-transition` 类，由 JS 在 rAF 循环里把七个颜色 token 以 oklab 空间逐帧插值写为 `<html>` inline style，内容原地保留、颜色同拍变换（不用 CSS `@property` 变量过渡——该路径在 Chrome 150 Linux 上间歇性卡死在进度 0）；代码块的框体结构元素（背景/边框）由无层级同步规则纳入同一拍过渡，语法高亮 token 随切换瞬翻——不要给 token span 挂过渡，代码多的文章 token 可达 1800+，并发动画会卡出长帧触发渲染器降级（60s 内切换全部瞬变），历史上加过又因此回滚；Hero 画布在渐变期间每帧重读颜色同步变换。历史上曾用 View Transitions 圆形扩散与覆盖层开孔方案，因 Chrome 150 伪元素 clip-path 渲染坐标系回归（Element Plus #24589 / crbug 480074843）及视觉取舍废弃。`prefers-reduced-motion` 下直接切换，无动画。

### Hero 画布（Hero Canvas）—— 签名组件

首页 Hero 的装饰性背景（`aria-hidden`，不拦截指针）：一张"活的损失地形图"——深度学习里最有代表性的数学意象，也是笔记本的扉页版画。零依赖；默认用 WebGL 渲染，拿不到 WebGL 时退回 Canvas 2D，两条路画出来的是同一张图。

- **版式**：Hero 高度 620px（sm 起 640px）。画布铺满整个 Hero，但文字区（标题、简介、社交链接）只留 30% 强度的地形纹理，文字区以下才是完整的"舞台"；分界由脚本按文字块实际高度写入 `--hero-text-h`，文字换行多少都不会压到图。
- **地形**：12 个缓慢游走的钟形峰/谷核（紧支撑 `(1 − r²/R²)³`，边界处值与一二阶导都为 0）叠加成标量场 L(θ)，取 23 条等高线（步长 0.2）；每 4 条加粗为计曲线，越靠近谷底线越实、山峰处退成背景。纸面方格 40px、4.5% 透明度，静止不动。WebGL 下是逐像素的隐式等高线：先把场值与梯度算进两张低分辨率半浮点纹理（2px 一个采样；当前重算时刻与下一段终点各一张），每帧在两张之间按模拟时间插值，再按"场值离等高线多远 ÷ 坡度"算出线宽内的覆盖度，比折线还准。Canvas 2D 回退路径用 marching squares 折线，追踪在 `src/utils/heroContours.ts`：先扫一遍把每个格子记到它跨过的等高线名下，每条线只走自己名下的格子（朴素写法是每条线各扫一遍全图），线段与朴素写法逐段相同，`tests/hero-contours.test.ts` 以朴素写法为基准比对。
- **赛跑**：每轮（12 模拟秒）从舞台里三处山坡（窄屏两处）同时出发六种方案——SGD / Momentum / Nesterov / AdaGrad / RMSProp / Adam，定义在 `src/data/heroOptimizers.ts`，更新式是教科书标准写法，只有学习率换算成"像素 / 步"；RMSProp 的 ε 按舞台尺寸取一个有意义的值（`heroEps`），否则它在谷底以学习率为幅度每步折返、永远停不下来。选中的方案用 accent 高亮（轨迹 + 迭代点 + 发光粒子），其余五种留墨色淡线做对照：同一段山坡，不同算法走出不同的路。
- **模拟时钟**：地形游走、迭代步进（每模拟秒固定 60 步）与每轮时长共用一个模拟时钟，轨迹与刷新率无关；外观设置里的"动画速度"是这只时钟的倍率，拖动时地形不跳变（模拟时间逐帧累加，而不是用真实时间乘倍率）。
- **鼠标**：指针进入舞台时，所在处塌出一个势阱——等高线朝指针弯曲，聚光半径内的线段用 accent 径向渐变重描，所有粒子被吸进指针；点击舞台空白处（避开链接、控件与外观设置面板），把最近的一个起点挪到点击处整轮重跑，并泛起一圈涟漪。文字区不响应指针；指针停在导航栏或展开的外观设置面板上时舞台同样不响应（面板下半部分悬在舞台上方，只按坐标判断会误判）。
- **可长期运行**：地形是时间的闭式函数（无累积漂移），轨迹是固定容量环形缓冲（无内存增长），画布每次清空重绘（无残影堆积）。离屏 / 隐藏标签页暂停；`prefers-reduced-motion` 下只画静态一帧（一轮赛跑预演到结束，换方案时重画），调速一栏随之隐藏；DPR 上限 2。Canvas 2D 回退路径的采样格距 5px，地形重绘持续超 6ms 自动降到 8 / 12px。
- **开销控制**（无风扇的机器上，这块画布是整页最贵的东西；都不改观感）：
  - **WebGL**（默认，`src/utils/heroGl.ts`）：模拟仍在主线程，绘制全在 GPU——每帧只填一小块 uniform、发十来个调用，工作量与线段数无关，所以不限帧，跟着屏幕逐帧出画。轨迹是三角形带加斜接接头，起点环、迭代点、粒子、光晕、涟漪是实例化的小四边形，都不带顶点属性。地形（纸面方格 + 等高线 + 指针势阱与聚光）每帧逐像素着色、垫到轨迹之下，等高线跟着刷新率连续地动；贵的只是累加 12 个核：场值与梯度按模拟时钟每 0.05 模拟秒算一次（1× 下每秒 20 次），一次写两张快照（当前时刻与下一段终点，同一个渲染目标的两路附件），每帧在两张之间按模拟时间插值，重算那一刻不跳变。启动时直接在首页画布上编译着色器并试画，成功后复用该上下文与程序，失败时换一张画布使用 Canvas 2D；上下文丢失时停画，恢复后重建；站内跳转离开首页时释放显存与上下文（换页没换成、落在同一张画布上时把渲染器接回来重建）。实测（Apple M4，headless Chrome，1920×1280 画布，模拟 160Hz，三轮中位数）：主线程回调耗时 7.7ms/秒，原始的单张 Canvas 2D 是 126.5ms/秒；每帧在 GPU 管线上的耗时约 0.3ms，重算场快照的那一帧约 0.5ms。
  - **Canvas 2D**（回退路径）：
    - **两层画布**：下层地形（纸面方格 + 等高线 + 指针聚光）、上层赛跑（起点、轨迹、涟漪），同尺寸叠放。地形每秒只挪几个像素，1× 下每秒重绘 20 次（间隔随倍速缩短）；指针在舞台里、颜色 / 尺寸 / 网格刚变过时改为每次出帧都重绘。赛跑层每次出帧都重绘。
    - **限帧**（`src/utils/framePacer.ts`）：出帧频率不跟着屏幕刷新率走——按最近 1 秒帧间隔的 20% 分位估出刷新周期，每 round(刷新率 / 60) 个动画帧出一帧：90Hz 及以内逐帧，120Hz 隔帧，160Hz 每 3 帧（约 53 帧/秒）。节奏均匀（不按时间阈值卡，那会在"差一点"的地方多等一帧反而抖）；另有一道"两次出画至少隔 9.5ms"的下线，只在时间戳成簇的环境里兜底。被跳过的动画帧时间照常累计，模拟速度不变。

### 外观设置面板（Appearance Settings）

玻璃导航右端的调谐图标按钮（`mdi:tune-variant`）展开一块右对齐的面板（17rem 宽、实色纸面底、1.25rem 圆角、chrome 阴影，超高时内部滚动）。展开时焦点落到第一项；点击外部、焦点离开或 Escape 收起。面板里的每一项都是一个设置，立刻生效并记在 `localStorage`：

- **深色模式**：见"主题切换"。
- **玻璃模糊**：滑块 2–14px（通透 ↔ 磨砂），拖动实时预览、松手落盘；不支持 backdrop-filter 或偏好实色玻璃时隐藏。
- **动画速度**（仅首页）：Hero 模拟时钟的倍率，九档 0.25× / 0.5× / 0.75× / 1× / 1.25× / 1.5× / 2× / 3× / 4×（默认 1×，定义在 `src/data/heroSettings.ts`），两端标注"慢 / 快"，输出形如 `1.5×`，`aria-valuetext` 读作"1.5 倍"；`prefers-reduced-motion` 下画布是静态的，这一栏随之隐藏。
- **优化器**（仅首页）：见下节。

两个 Hero 设置只在首页出现——别的页面上没有那块画布。

### 优化器选择器（Hero Optimizer Picker）

外观设置面板里的单选组（原生 radio + `sr-only`，键盘方向键可切换）。可见 legend"优化器"与面板其他分区标签同级（无衬线 15px semibold）；选项是等宽 semibold 14px 的文字 chips，自动折行：未选项用 muted，hover 变正文色，选中项为 accent 文字 + 2px accent 下划线（accent 是记号笔，不做底色块）；聚焦环 2px accent。选中项下方是等宽说明：更新式每步一行（正文色；最长的 Adam 三行，在面板宽度内不折行）+ 一句话脾气（muted）。选择记在 `localStorage`，换方案时画布让所有粒子从同一组起点重新出发，读者看到的是"同一段山坡、不同的走法"。

### 阅读进度条 / 回到顶部 / 灯箱

- **进度条:** 视口顶部 2px（h-0.5）accent 色发丝线，随滚动生长
- **回到顶部:** 48px 圆形按钮（桌面 40px→48px），锌灰底，滚动越过页头后从下方滑入（300ms），hover 出现链接色 2px 描边
- **灯箱:** 80% 黑遮罩 + 200ms 透明度/缩放过渡，点击图外、X 或 ESC 关闭

## Do's and Don'ts

### Do:

- **Do** 以亮/暗成对的方式交付每个主题色，写入 `@theme` 与 `[data-theme="dark"]` 两处，并用 `@property` 注册保证可过渡（昼夜法则）。
- **Do** 把 accent 当荧光笔用：导航、锚点、发丝进度条、描边、hover 态（荧光笔法则）。
- **Do** 用等宽 + semibold 承载元数据（日期、阅读时长、代码、搜索 UI），正文与标题留给无衬线（等宽即元数据法则）。
- **Do** 尊重 `prefers-reduced-motion`：主题切换直切、Hero 画布只画静态一帧。
- **Do** 用 5% 文字色叠层表达内容层的深度（Note 卡、GitHub 卡），保持纸面平坦。
- **Do** 新增 UI 时用现有的两级阴影词汇（chrome-low / chrome-high），且只给浮在纸面上的铬件。

### Don't:

- **Don't** 用 emoji 充当图标——图标只用 SVG（MDI 图标集或内联 SVG，mask 着色的 16px 小图标）。
- **Don't** 硬编码单一主题的 accent 或链接色值；它们随主题翻转，引用 token 而非数值。
- **Don't** 引入网络字体；系统无衬线/等宽栈是有意决策（中文原生渲染、零 FOUT）。
- **Don't** 给 blockquote 加左边框；它靠引用色与斜体识别，左边框属于 admonition。
- **Don't** 给内容表面（卡片、列表、文章体）加阴影或超过 8px 的圆角；阴影属于浮铬，圆角预算 ≤8px。
- **Don't** 在正文密度上使用卡片网格；文章列表就是"日期戳 + 链接"的行，列表即纸张。
