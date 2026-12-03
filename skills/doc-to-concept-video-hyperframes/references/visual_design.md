# 视觉设计指引（Visual Design）

> 在生成 `styles/theme.<name>.css`、`styles/fonts.<locale>.css` 与编排 storyboard 时阅读。
> 目标：让所有镜头**像出自同一支笔**，而不是 9 种风格的拼贴。

## 主题（Theme）选型

Skill 内置 9 套主题。Agent 在 Stage 0 询问用户偏好后，从中选一套：将其 CSS 变量写入
`outputs/hyperframes/<project_id>/styles/theme.<name>.css`，并由 `index.<locale>.html`
通过 `<link rel="stylesheet">` 引入。HyperFrames 模板的 HTML/JS 不持有任何主题色字面量，
全部通过 `var(--xxx)` 读取，从而满足"主题切换 0 改场景代码"的硬约束。

### 通用 / 教育类

| 主题             | 关键词           | bg       | fg       | accent   | 适用            |
| ---------------- | ---------------- | -------- | -------- | -------- | --------------- |
| serious-science  | 严肃 / 科普      | #0B1020  | #F5F7FA  | #4FB3FF  | 技术 / 学术     |
| minimal          | 极简 / 留白      | #FFFFFF  | #111111  | #FF5B5B  | 产品 / 设计     |
| storytelling     | 暖色 / 叙事      | #1A1410  | #FFEFD5  | #F4A261  | 品牌 / 故事     |
| dark-tech        | 深色 / 科技      | #06080F  | #E2E8F0  | #00D4FF  | 演示 / 发布会   |
| paper-academic   | 纸面 / 学术      | #F7F3EA  | #1F2937  | #2C5282  | 研报 / 白皮书   |

### 商业 / 产品类（B2B / B2C 商业氛围）

| 主题               | 关键词                      | bg       | fg       | accent   | accent2  | 适用                                                  |
| ------------------ | --------------------------- | -------- | -------- | -------- | -------- | ----------------------------------------------------- |
| product-launch     | 产品发布 / 高级感深紫       | #0E0B1A  | #F4F4FB  | #8B5CF6  | #22D3EE  | 新功能上线、产品介绍片、官网首屏 hero 视频            |
| saas-clean         | SaaS 简洁 / 浅蓝白          | #F8FAFC  | #0F172A  | #2563EB  | #14B8A6  | 企业 SaaS / 工具型产品功能介绍、官网爆款短视频        |
| enterprise-blue    | 企业蓝 / 沉稳商务           | #0A1F44  | #F0F4FA  | #3B82F6  | #F59E0B  | 大客户 / 行业方案 / 招投标演示                        |
| brand-vibrant      | 品牌活力 / 多巴胺渐变       | #FFF6EE  | #1F1147  | #FF4D8D  | #6C5CE7  | 消费品 / 营销片 / KOL 短视频 / 增长投放素材           |

**主题元数据扩展（仅商业类需要）**：
- `--accent2`：第二强调色，用于"对比 / 升级前后 / 新功能徽章"等需要双色提示的场景。
- `--gradient-hero`：每个商业主题在 `theme.<name>.css` 中暴露一个 `linear-gradient(135deg, ...)`，作为 hook 镜与 CTA 镜的背景。
- `--logo-safe-zone`：商业主题默认右上角 16:9 内 `120×120px` 区域留给 logo（用户在 Stage 0 提供 logo 资产时自动启用）。

**辅助色（每套主题都需要）**：
- `--surface`：略亮于 `--bg`（卡片背景）。
- `--muted`：低饱和（次要文字）。
- `--success` `--info` `--warning` `--danger`：仅用于强调，4 色克制使用。

**对比度硬要求**：`--fg / --bg` 与 `--accent / --bg` 的对比度 ≥ 4.5:1（WCAG AA）。

### 主题 → 适用场景速查

| 用户意图                                | 推荐主题                                  |
| --------------------------------------- | ----------------------------------------- |
| "讲清楚一个技术概念给工程师看"          | serious-science / paper-academic          |
| "让小白理解我们产品在干嘛"              | minimal / saas-clean                      |
| "新功能官宣 / 发布会片头"               | product-launch / dark-tech                |
| "投放给 C 端用户的 30s 短视频"          | brand-vibrant / storytelling              |
| "B2B 客户演示 / 招投标"                 | enterprise-blue / saas-clean              |
| "行业研报 / 白皮书改编"                 | paper-academic / enterprise-blue          |
| "讲我们公司的故事 / 创始人讲述"         | storytelling                              |

### 主题 CSS 变量样例

每个主题写成一个独立 CSS 文件，放在 `outputs/hyperframes/<project_id>/styles/theme.<name>.css`，
内部只声明 `:root { ... }` 的 CSS 变量；所有场景 HTML 通过 `var(--xxx)` 读取。

```css
/* styles/theme.serious-science.css */
:root {
  --bg: #0B1020;
  --fg: #F5F7FA;
  --accent: #4FB3FF;
  --surface: #131A2E;
  --muted: #8A93A8;
  --success: #4ADE80;
  --info: #60A5FA;
  --warning: #FACC15;
  --danger: #F87171;
  --font-sans: var(--font-modern-sans);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.minimal.css */
:root {
  --bg: #FFFFFF;
  --fg: #111111;
  --accent: #FF5B5B;
  --surface: #F4F4F4;
  --muted: #6B7280;
  --font-sans: var(--font-modern-sans);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.storytelling.css */
:root {
  --bg: #1A1410;
  --fg: #FFEFD5;
  --accent: #F4A261;
  --surface: #2A2018;
  --muted: #B89B7A;
  --font-sans: var(--font-humanist-sans);
  --font-serif: var(--font-cjk-humanist-serif);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.dark-tech.css */
:root {
  --bg: #06080F;
  --fg: #E2E8F0;
  --accent: #00D4FF;
  --surface: #0E1320;
  --muted: #64748B;
  --font-sans: var(--font-tech-sans);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.paper-academic.css */
:root {
  --bg: #F7F3EA;
  --fg: #1F2937;
  --accent: #2C5282;
  --surface: #EDE6D3;
  --muted: #6B6256;
  --font-sans: var(--font-academic-serif);
  --font-serif: var(--font-academic-serif);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.product-launch.css */
:root {
  --bg: #0E0B1A;
  --fg: #F4F4FB;
  --accent: #8B5CF6;
  --accent2: #22D3EE;
  --surface: #16122A;
  --muted: #8E89A6;
  --gradient-hero: linear-gradient(135deg, #8B5CF6 0%, #22D3EE 100%);
  --logo-safe-zone: 120px;
  --font-sans: var(--font-brand-sans);
  --font-mono: var(--font-brand-mono);
}
```

```css
/* styles/theme.saas-clean.css */
:root {
  --bg: #F8FAFC;
  --fg: #0F172A;
  --accent: #2563EB;
  --accent2: #14B8A6;
  --surface: #FFFFFF;
  --muted: #64748B;
  --gradient-hero: linear-gradient(135deg, #2563EB 0%, #14B8A6 100%);
  --logo-safe-zone: 120px;
  --font-sans: var(--font-modern-sans);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.enterprise-blue.css */
:root {
  --bg: #0A1F44;
  --fg: #F0F4FA;
  --accent: #3B82F6;
  --accent2: #F59E0B;
  --surface: #112650;
  --muted: #7B8AA8;
  --gradient-hero: linear-gradient(135deg, #0A1F44 0%, #3B82F6 100%);
  --logo-safe-zone: 120px;
  --font-sans: var(--font-modern-sans);
  --font-serif: var(--font-cjk-serif);
  --font-mono: var(--font-tech-mono);
}
```

```css
/* styles/theme.brand-vibrant.css */
:root {
  --bg: #FFF6EE;
  --fg: #1F1147;
  --accent: #FF4D8D;
  --accent2: #6C5CE7;
  --surface: #FFEEDB;
  --muted: #6B5C8A;
  --gradient-hero: linear-gradient(135deg, #FF4D8D 0%, #6C5CE7 100%);
  --logo-safe-zone: 120px;
  --font-sans: var(--font-display-sans);
  --font-mono: var(--font-tech-mono);
}
```

> 字体相关变量（`--font-modern-sans` / `--font-tech-sans` / `--font-cjk-serif` …）由
> `styles/fonts.<locale>.css` 在 `:root` 中按 locale 注入实际 `font-family` 列表，详见下节。
> 主题文件不直接写死字体名称，只通过中间变量引用，从而保持 locale-neutral。

## 字体

字体在 HyperFrames 中通过 `@font-face` 自托管或引用本地 woff2 加载，**不**依赖 Remotion 的
`@remotion/google-fonts`。每个 locale 一份 `styles/fonts.<locale>.css`，由
`build-i18n.mjs` 在 Pass 1 / Pass 2 装配 `index.<locale>.html` 时按目标 locale 注入。
场景 HTML 不出现具体字体名，统一通过 `var(--font-modern-sans)` 等中间变量读取。

**主题 × 字体类目（locale-neutral，仅决定"用哪类字"）**：

| 主题              | sans 类                       | serif 类（可选） | mono 类             |
| ----------------- | ----------------------------- | ---------------- | ------------------- |
| serious-science   | Modern Sans                   | —                | Tech Mono           |
| minimal           | Modern Sans                   | —                | Tech Mono           |
| storytelling      | Humanist Sans + CJK Humanist Sans | CJK Humanist Serif | Tech Mono           |
| dark-tech         | Tech Sans                     | —                | Tech Mono           |
| paper-academic    | Academic Serif                | Academic Serif   | Tech Mono           |
| product-launch    | Brand Sans                    | —                | Brand Mono          |
| saas-clean        | Modern Sans                   | —                | Tech Mono           |
| enterprise-blue   | Modern Sans + CJK Sans        | CJK Serif        | Tech Mono           |
| brand-vibrant     | Display Sans                  | —                | Tech Mono           |

**字体类目 × locale 实际字体（按 locale 加载，避免一次性塞 5 套 CJK 字体）**：

| 类目               | zh-CN              | en-US           | ja-JP            | ko-KR                       | id-ID           |
|--------------------|--------------------|-----------------|------------------|-----------------------------|-----------------|
| Modern Sans        | Noto Sans SC       | Inter           | Noto Sans JP     | Pretendard / Noto Sans KR   | Inter           |
| Tech Sans          | Noto Sans SC       | Inter           | Noto Sans JP     | Pretendard                  | Inter           |
| Humanist Sans      | Noto Sans SC       | Source Sans 3   | Noto Sans JP     | Pretendard                  | Source Sans 3   |
| CJK Humanist Sans  | Source Han Sans SC | —               | Source Han Sans JP | Source Han Sans KR        | —               |
| CJK Humanist Serif | Source Han Serif SC| —               | Source Han Serif JP| Source Han Serif KR       | —               |
| Academic Serif     | Source Han Serif SC| EB Garamond     | Noto Serif JP    | Noto Serif KR               | EB Garamond     |
| Brand Sans         | Noto Sans SC       | Geist / Inter   | Noto Sans JP     | Pretendard                  | Geist / Inter   |
| Display Sans       | Noto Sans SC Bold  | Manrope / Poppins | Noto Sans JP Bold | Pretendard Bold          | Manrope / Poppins |
| CJK Sans           | Noto Sans SC       | —               | Noto Sans JP     | Noto Sans KR                | —               |
| CJK Serif          | Source Han Serif SC| —               | Source Han Serif JP| Source Han Serif KR       | —               |
| Tech Mono / Brand Mono | JetBrains Mono | JetBrains Mono / Geist Mono | JetBrains Mono | JetBrains Mono | JetBrains Mono / Geist Mono |

### `@font-face` 装配样例

每个 locale 一份独立 CSS 文件，HyperFrames 渲染前把字体文件预先放在
`outputs/hyperframes/<project_id>/assets/fonts/`，CSS 中以**相对路径**引用以保证浏览器缓存命中。

```css
/* styles/fonts.zh-CN.css */
@font-face {
  font-family: "Noto Sans SC";
  src: url("../assets/fonts/NotoSansSC-Regular.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: "Noto Sans SC";
  src: url("../assets/fonts/NotoSansSC-Bold.woff2") format("woff2");
  font-weight: 700;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("../assets/fonts/JetBrainsMono-Regular.woff2") format("woff2");
  font-weight: 400;
  font-display: block;
}

:root {
  --font-modern-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-tech-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-humanist-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-cjk-humanist-serif: "Source Han Serif SC", "Songti SC", serif;
  --font-academic-serif: "Source Han Serif SC", "Songti SC", serif;
  --font-brand-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-display-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-cjk-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-cjk-serif: "Source Han Serif SC", "Songti SC", serif;
  --font-tech-mono: "JetBrains Mono", ui-monospace, monospace;
  --font-brand-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

```css
/* styles/fonts.en-US.css */
@font-face {
  font-family: "Inter";
  src: url("../assets/fonts/Inter-Regular.woff2") format("woff2");
  font-weight: 400;
  font-display: block;
}
@font-face {
  font-family: "Inter";
  src: url("../assets/fonts/Inter-Bold.woff2") format("woff2");
  font-weight: 700;
  font-display: block;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("../assets/fonts/JetBrainsMono-Regular.woff2") format("woff2");
  font-weight: 400;
  font-display: block;
}

:root {
  --font-modern-sans: "Inter", system-ui, sans-serif;
  --font-tech-sans: "Inter", system-ui, sans-serif;
  --font-humanist-sans: "Source Sans 3", system-ui, sans-serif;
  --font-academic-serif: "EB Garamond", Georgia, serif;
  --font-brand-sans: "Geist", "Inter", system-ui, sans-serif;
  --font-display-sans: "Manrope", "Poppins", system-ui, sans-serif;
  --font-tech-mono: "JetBrains Mono", ui-monospace, monospace;
  --font-brand-mono: "Geist Mono", "JetBrains Mono", monospace;
}
```

> 关键：`font-display: block` 在录制场景下比 `swap` 更安全——录制器会等到 woff2 真正下载完成才开始抽帧，
> 避免 Pass 1 中前几帧出现"先用 fallback 字体再切换"的肉眼可见跳变。
> `build-i18n.mjs` 在装配 `index.<locale>.html` 时只 `<link>` 当前 locale 的 fonts CSS，
> 其他 locale 的字体不会被加载，从而把单次渲染的字体下载量控制在最小。

**字号建议**（1920×1080 基准；CJK 与拉丁文字号一致即可，无需为 CJK 单独放大）：

- 标题（H1）：56–72px
- 章节标题：40–48px
- 正文：28–32px
- 字幕条：36–40px
- 注释：22–26px

**locale 相关字号微调**：

| locale | 字幕条字号 | 行高     | 备注                                                     |
|--------|-----------|----------|----------------------------------------------------------|
| zh-CN  | 36–40px   | 1.55–1.65| 标点全角不挤前一字                                       |
| en-US  | 36–40px   | 1.4–1.5  | 长行考虑 -0.01em 字距收紧                                |
| ja-JP  | 34–38px   | 1.6–1.7  | 多假名行视觉密度高，行高放宽                            |
| ko-KR  | 36–40px   | 1.5–1.6  | 음节级别换行；不要在助词与体言之间断行                  |
| id-ID  | 36–40px   | 1.4–1.5  | 词长平均偏长，行宽压力比英文更大                         |

**禁止**：1080p 视频使用 < 22px 的字号。手机用户看不清。

## 留白与栅格

- **页边距**：左右 80px，上下 64px（最小安全边）。
- **行高**：1.4–1.6（中文 1.6，英文 1.4）。
- **元素间距**：以 8px 为基础栅格（8 / 16 / 24 / 32 / 48 / 64 / 96）。
- **单镜元素数 ≤ 7**：超过就拆镜。人脑短时记忆容量决定了这个上限。

## 动效曲线（GSAP tween presets）

HyperFrames 用 GSAP 替代 Remotion `spring()`。在 `assets/templates/motion-presets.js` 暴露
3 套通用预设；场景脚本 `import { gentleEnter, emphasizePop, decisiveExit } from './motion-presets.js'`
后挂到 timeline 上。

```js
// assets/templates/motion-presets.js
// 入场：温和、稍带回弹（对应原 enter spring：damping 14 / stiffness 120）
export const gentleEnter = {
  duration: 0.6,
  ease: "power2.out",
  from: { opacity: 0, y: 24 },
  to:   { opacity: 1, y: 0 },
};

// 强调：快速、稍硬、含微回弹（对应原 emphasize spring：damping 10 / stiffness 200）
export const emphasizePop = {
  duration: 0.4,
  ease: "back.out(1.4)",
  from: { scale: 1.0 },
  to:   { scale: 1.08 },
  yoyo: true,
  repeat: 1,
};

// 退场：快、不回弹（对应原 exit spring：damping 20 / stiffness 180）
export const decisiveExit = {
  duration: 0.3,
  ease: "power1.in",
  to: { opacity: 0, x: -30 },
};
```

**禁止**滥用强回弹（例如 `back.out(3)` 或 `elastic`），会显得幼稚，破坏严肃感。
所有 emphasis 默认使用 `back.out(1.4)` 上限，超出值需要在 storyboard 注释中说明理由。

## 转场（Transition）

HyperFrames 把"转场"理解为"前一镜尾段动画 + 后一镜首段动画"的拼接，**不**存在跨场景的
全局 transition 对象——避免 Pass 2 时其他 locale 的 caption 长度变化导致转场错位。

| transition_in | 视觉效果         | GSAP 实现要点                                | 适用                          |
| ------------- | ---------------- | -------------------------------------------- | ----------------------------- |
| cut           | 直接切           | 不做尾段动画                                 | 节奏紧、强调突变              |
| fade          | 淡入             | `tl.to(scene, { opacity: 1, duration: 0.3 })` | 同节内子镜、平稳过渡          |
| slide-left    | 左移入           | `tl.from(scene, { x: 80, duration: 0.4 })`   | 时间推进、流程下一步          |
| wipe          | 擦除             | CSS `clip-path` 在 0.4–0.5s 内由 0 → 100%    | 章节切换                      |

**禁止**：
- 整支视频用同一种转场（节奏单调）。
- ≥ 2 秒的转场（除片头/片尾外，转场不超过 0.5s）。

## 反模式速查

| 症状                                | 原因                             | 修法                              |
| ----------------------------------- | -------------------------------- | --------------------------------- |
| 视频"像 PPT"                        | concept_card 连用 / 缺动效       | 插入 metaphor 或 flow，并参照 §动效资产库给每镜补 idle 动效 |
| 文字溢出                            | 旁白过长 / 字号过大              | 旁白拆句 / 字号梯度调整            |
| 颜色看着脏                          | accent 太多种 / 饱和度不一致     | 收敛到 1 主色 + 1 强调辅色        |
| 节奏乏味                            | 单镜时长全部 5–7 秒              | 长短交错（3-3-7-3-9-3）           |
| 看完不知道讲了啥                    | 缺锚点镜                         | 末镜加 concept_card(thesis)       |
| 信息过载                            | 单镜元素 ≥ 8                     | 拆镜，每镜一个核心信息            |
| 画面"伪静止"（≥1.5s 无动效）        | 没有 idle / emphasis             | 按 §动效资产库 "idle 动效" 给镜头叠加循环动效 |
| 动效满天飞但讲不清                  | 一镜并行 ≥ 3 种入场动效          | 一镜最多 1 个 entry + 1 个 idle + 0–2 个 emphasis |

---

## 动效资产库（Motion Library）

> **本节是 Motion-First 原则的实现规范**。Stage 3 编排 storyboard 时，每一镜必须从下面四类各挑选合适的预设填入 `motion` 字段；Stage 5 在 HyperFrames 场景脚本中按这些预设用 GSAP 实现，并通过 `window.__timelines["<scene_id>"] = tl;` 注册到引擎。
>
> 设计哲学：**少而精**——每类只列 4–6 个高复用预设，避免"动效满天飞"。

### 1. 入场动效（entry）— 每镜必选 1 个

| 名称           | 视觉效果                                | 适用范式                          | GSAP 实现要点                                                 |
| -------------- | --------------------------------------- | --------------------------------- | ------------------------------------------------------------- |
| `fade-up`      | 元素从下方 24px 处淡入上移               | 通用，concept_card 首选            | `tl.from(el, { y: 24, opacity: 0, duration: 0.6, ease: "power2.out" })` |
| `slide-in`     | 元素从一侧 80px 滑入                     | flow / timeline / compare         | `tl.from(el, { x: dir === "left" ? -80 : 80, opacity: 0, duration: 0.5 })` |
| `scale-in`     | 元素从 0.85 缩放到 1.0                   | metaphor / hook                   | `tl.from(el, { scale: 0.85, opacity: 0, duration: 0.5, ease: "back.out(1.2)" })` |
| `typewriter`   | 文字逐字出现                             | 标题 / 金句 / code_walk           | 把 `[data-i18n-key]` 里文字拆为 `<span>` 后 `tl.from(spans, { opacity: 0, duration: 0.05, stagger: 0.06 })`（汉字 60ms / 英文 35ms） |
| `number-tick`  | 数字从 0 滚动到目标值                    | chart / 数据强调                  | `tl.fromTo({ v: 0 }, { v: 0 }, { v: target, duration, ease: "power1.out", onUpdate() { el.textContent = Math.round(this.targets()[0].v); } })` |
| `draw-path`    | SVG 路径按 `strokeDashoffset` 自描       | architecture / flow 的连线         | 先在 setup 中读 `len = path.getTotalLength()` 并 `path.style.strokeDasharray = len`，再 `tl.fromTo(path, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.6 })` |
| `staggered`    | 上述任一动效在子元素间错开 80–150ms     | 任何"列表 / 节点 / 并列项"        | GSAP 的 `stagger: 0.12` 直接挂到上述任一预设上                |

**硬规则**：
- 一镜的 entry **最多 1 种**（可 staggered 应用到多个子元素），避免 fade-up + slide-in + scale-in 三种叠用导致眼花。
- entry 总时长 **300–600ms**：上限 600ms 防止拖节奏，下限 300ms 防止"闪现感"——少于 300ms 观众根本看不清动画在做什么。
- **typewriter / number-tick 例外**：这两种动效本身就是"逐字 / 逐数字递增"的可读过程，必须按内容长度自适应延长，**不**受 600ms 上限约束：
  - `typewriter`：每个汉字 ≥ 60ms，每个英文字符 ≥ 35ms；末字符出现后再保持 ≥ 1.0s 才允许进入退场。
  - `number-tick`：滚动总时长 = `clamp(目标值位数 × 120ms, 600ms, 1500ms)`；滚到目标值后稳定显示 ≥ 1.5s 才允许进入退场。
- staggered 子元素相邻入场起始间隔 **100–220ms**：太密变成"一片闪烁"（< 80ms），太稀拖节奏（> 250ms）。
- 所有 entry 时长以**秒**为单位写入 GSAP duration；storyboard 中的 `entry_ms` 仅用于自检，不参与运行时计算。

### 2. 持续动效（idle / loop）— 单镜 ≥ 4 秒时必选 1 个

| 名称              | 视觉效果                                            | 适用范式                          | GSAP 实现要点                                                                                  |
| ----------------- | --------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `particle-drift`  | 30–60 个半透明小圆在背景缓慢漂移                    | dark-tech / serious-science 主题  | 在 setup 阶段批量生成 `<div class="particle">` 并用 `gsap.to(particles, { y: "+=20", duration: 6, repeat: -1, yoyo: true, stagger: { each: 0.2, repeat: -1 } })`，**不要**挂到主 timeline 上（idle 与 seek 解耦） |
| `glow-breath`     | 核心元素 `box-shadow` 的 spread 在 0.5→1.0 间呼吸    | concept_card / hook               | `gsap.to(el, { boxShadow: "0 0 32px var(--accent)", duration: 1.6, repeat: -1, yoyo: true, ease: "sine.inOut" })` |
| `arrow-flow`      | flow 中箭头上叠加 dash 线，dashoffset 持续滚动      | flow / architecture 的连线        | `gsap.to(path, { strokeDashoffset: "-=20", duration: 1.2, repeat: -1, ease: "none" })`         |
| `line-pulse`      | 分隔线 / 边框透明度 0.4↔1.0 周期脉冲                 | 任何带分隔线的镜头                | `gsap.to(line, { opacity: 1.0, duration: 1.0, repeat: -1, yoyo: true, ease: "sine.inOut" })` （初始 opacity 0.4） |
| `camera-drift`    | 整镜内容 scale 1.0→1.04 + translate 微推            | metaphor / 锚点 / 长镜头          | `gsap.to(rootEl, { scale: 1.04, x: 8, duration: 8, repeat: -1, yoyo: true, ease: "sine.inOut" })` |
| `none-with-reason`| 显式声明不要 idle，并在 storyboard 写明理由         | duration_sec < 4 的极短镜头        | 仅当镜头本就 < 4 秒时允许；超过 4 秒**禁止**用 none                                            |

**硬规则**：
- idle 是"低饱和、低频率"的——透明度变化幅度 ≤ 0.6，scale 变化幅度 ≤ 0.06，frequency ≤ 0.5Hz，否则会喧宾夺主。
- 一镜的 idle **最多 1 种**；同一支视频中 ≤ 2 种不同 idle 交替（更多会显得混乱）。
- idle 必须使用 `repeat: -1`（无限循环），且**不要**注册到 `window.__timelines[...]`——HyperFrames seek 引擎只驱动主 timeline，idle 由浏览器内置 RAF 自然循环即可。

### 3. 强调动效（emphasis）— narration 关键词触发

| 名称               | 视觉效果                                  | 触发场景                          | GSAP 实现要点                                                            |
| ------------------ | ----------------------------------------- | --------------------------------- | ------------------------------------------------------------------------ |
| `scale-pulse`      | 元素 scale 1.0 → 1.08 → 1.0，250ms 内完成 | 关键词、术语首次出现              | `tl.to(el, { scale: 1.08, duration: 0.12, ease: "back.out(1.4)", yoyo: true, repeat: 1 }, atSec)` |
| `glow-burst`       | accent 色 glow 从 0 → 0.6 → 0，350ms      | 数字 / 结论强调                   | `tl.to(el, { boxShadow: "0 0 24px var(--accent)", duration: 0.18, yoyo: true, repeat: 1 }, atSec)` |
| `underline-sweep`  | 元素下方 accent 色横线从左滑出 220ms      | 概念名 / 标签                     | `tl.fromTo(line, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.22 }, atSec)` |
| `flash-highlight`  | 元素背景闪一下 accent 半透明 200ms        | 对比项 / 选中态                   | `tl.to(el, { backgroundColor: "rgba(79,179,255,0.3)", duration: 0.1, yoyo: true, repeat: 1 }, atSec)` |
| `shake-tiny`       | 元素 ±2px 横向抖动 3 次（共 250ms）        | 警告 / 反例 / 失败演示             | `tl.to(el, { x: "+=2", duration: 0.04, repeat: 5, yoyo: true }, atSec)`  |

**硬规则**：
- emphasis **必须**绑定到 narration 关键词的播报时刻（用 `timeline.json` 的 `audio_clip_duration_ms` 反推关键词出现秒数 `atSec`）；不要在镜头中段无脑触发。
- 单镜 emphasis ≤ 3 次，否则观众疲劳。

### 4. 数据 / 范式专属动效（data）

| 范式            | 推荐动效                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `flow`          | entry: `staggered draw-path`（节点 staggered scale-in，连线 draw-path）；idle: `arrow-flow`     |
| `architecture`  | entry: `draw-path` 连线 + 节点 `fade-up`；idle: `line-pulse` 在数据流主路径                       |
| `stack`         | entry: 自下而上 `staggered fade-up`；idle: 顶层 `glow-breath`                                    |
| `compare`       | entry: 左右两列 `staggered slide-in`；emphasis: 当前讨论列 `flash-highlight`                      |
| `code_walk`     | entry: `typewriter`；emphasis: 当前行 `underline-sweep` + 该行背景 `flash-highlight`             |
| `metaphor`      | entry: `scale-in` + `staggered`；idle: 隐喻物 `camera-drift` 或场景内角色循环动作                 |
| `chart`         | entry: 柱/线 `draw-path` 或 `number-tick`；idle: 当前活跃数据点 `glow-breath`                     |
| `timeline`      | entry: 时间轴 `draw-path` + 节点 `staggered fade-up`；idle: 当前节点 `glow-breath`                |
| `concept_card`  | entry: 标题 `fade-up` + 副标题延迟 0.2s `fade-up`；idle: 卡片边框 `line-pulse` 或背景 `particle-drift` |

### 5. 转场组合（transition_in × exit）

| 组合                                  | 体感            | 推荐用法                  |
| ------------------------------------- | --------------- | ------------------------- |
| `cut` + `fade-out-soft`               | 干脆            | 对比强烈的相邻镜头        |
| `fade` + `dissolve`                   | 丝滑            | 同一节内的子镜            |
| `slide-left` + `slide-out`            | 推进感          | 流程 / 时间线推进         |
| `wipe` + `scale-down`                 | 章节感          | 章节 / 主题切换           |
| 全片只用 `cut` + `cut`                | ❌ 节奏单调      | 禁止                      |

**硬规则**：转场总时长 ≤ 0.5s（除 hook 入场和片尾外）。

### 6. 性能预算

| 资产类型              | 单镜上限                              | 备注                                                           |
| --------------------- | ------------------------------------- | -------------------------------------------------------------- |
| 粒子（背景圆点）      | ≤ 60 个，半径 ≤ 4px                   | 一次性创建 DOM；用 `gsap.to(..., { repeat: -1 })` 自循环       |
| CSS filter（blur 等） | 整镜 ≤ 1 处                           | 比 `box-shadow` 贵 10 倍，能用阴影就别用 filter                |
| `<img>` / `<video>`   | 整镜 ≤ 2 个                           | 多用 SVG / 纯 CSS 矢量                                         |
| transform 动画        | 不限                                  | GPU 加速，便宜                                                 |
| layout 动画（width/height/left/top） | 整镜 ≤ 1 处          | 触发重排，贵；优先改 `transform`                                |

> 渲染慢通常不是动效"多"，而是动效用错了实现：能用 `transform / opacity` 就别用 `width / box-shadow / filter`。
> HyperFrames 录制时浏览器单帧预算 ≈ 33ms（30fps），超出会拖慢整体渲染但**不**会破坏视频时长——
> seek 引擎按帧推进，单帧再慢也只是录制变慢。

### 7. HyperFrames Catalog 块（替代手写范式）

HyperFrames Catalog 提供若干预制视觉块，可作为上述 9 大范式的替代实现，尤其适合
"数据可视化 + 文字弹幕"类镜头。常用块：

| Catalog 块            | 替代/增强范式      | 备注                                                              |
| ---------------------- | ------------------ | ----------------------------------------------------------------- |
| `data-chart`           | chart              | 柱/线/饼图通用块，支持 `number-tick`-style 入场                    |
| `swiss-grid`           | concept_card       | 瑞士网格排版，自带 `staggered fade-up`                             |
| `nyt-graph`            | timeline / chart   | NYT 风格折线 + 注释，附带 `glow-breath` 当前点                    |
| `kinetic-captions`     | hook / 金句        | 大字弹幕动效，可嵌套 `data-i18n-key` 用于多 locale                |
| `shader-transitions`   | 转场（章节切换）   | GLSL shader 转场，限定 ≤ 0.5s，**不要**整片连用                   |
| `flash-through-white`  | 转场（强制断点）   | 闪白转场，仅用于"前后强对比"语义节点（如对比镜后切结论镜）        |

**使用规则**：
- Catalog 块必须与 `data-i18n-key` 协议兼容，块内文字一律走 i18n.json 注入，不写死字面量。
- Catalog 块的 GSAP timeline 由块自身导出 `init({ timeline })` 的形式接入，场景脚本只负责把
  返回的 `tl` 注册到 `window.__timelines["<scene_id>"]`。
- Catalog 块的 `idle` 部分仍遵循"不挂主 timeline、独立 RAF 循环"的规则，避免被 seek 引擎反复回退。

---

## 最小可读时长（Min Readable Time）

> **本节是 Min Readable Time 原则的实现规范**。SKILL.md 核心原则给出了硬规则；这里给出每类元素的具体实现参数与抽帧验证脚本。
>
> 设计哲学：**入场再炫，看不清就是失败**——动效只是"让眼睛知道东西出现了"，真正"看懂内容"靠入场结束后的稳定停留时间。

### 7.1 元素类最小停留时长

> 计量口径：`stay_ms = exit_start_sec × 1000 - entry_end_sec × 1000`（中间稳定可读区间），不含入场 / 退场动画时长。

| 元素类型                         | `stay_ms` 下限 | 备注                                                          |
| -------------------------------- | -------------- | ------------------------------------------------------------- |
| 标题 / 金句 / central_thesis     | ≥ 2000ms       | 视频要让观众"记住"的核心金句，必须有充足凝视时间              |
| 正文短文本（≤ 12 个汉字 / 等价）        | ≥ 1500ms       | 短句子也至少留 1.5s，少于这个阈值观众读完前画面就切了         |
| 正文长文本（> 12 个汉字 / 等价）        | 见下方"长文本 locale 分档" | 按 locale 的阅读速度自适应，不再用一刀切公式 |
| 图表最终态（柱 / 折线 / 数字）   | ≥ 2500ms       | `number-tick` 滚到目标 + 折线画完后必须有 2.5s 静态可读        |
| 代码行（code_walk 高亮当前行）   | ≥ 2000ms       | 代码需要扫读，比普通文本更慢                                  |
| 时间轴 / 流程图节点（首次出现）  | ≥ 1200ms       | 节点本身字少；但若节点上挂标签文字，按"短文本"规则取长       |
| 对比项（compare 范式 A vs B）    | ≥ 2000ms / 列  | 双列要让观众"扫两遍"对比，单列时长不能短                      |
| 隐喻物（metaphor 主体角色）      | ≥ 2500ms       | 隐喻需要观众脑内做映射，更耗时                                |
| 装饰性元素（粒子 / 光晕 / 底纹） | 不约束          | 不承担可读语义，可任意快慢                                    |

**长文本 `stay_ms` locale 分档公式**（"等价"指：与 12 个汉字信息量相当的字数，按下表系数换算）：

| locale | "正文长文本"判定阈值 | `stay_ms` 公式                              | 解释                              |
|--------|----------------------|----------------------------------------------|-----------------------------------|
| zh-CN  | > 12 汉字            | `max(2500, 字数 × 250 / 6) ≈ 字数 × 167ms` 但下限 2500ms  | 6 字/秒阅读速度 + 25% 余量        |
| en-US  | > 8 词               | `max(2500, 词数 × 350 / 3) ≈ 词数 × 117ms` 但下限 2500ms  | 阅读 ≈ 3 词/秒，比朗读快           |
| ja-JP  | > 18 文字            | `max(2500, 文字数 × 200 / 8) ≈ 文字数 × 25ms` 但下限 2500ms| 假名阅读快，约 8 字/秒            |
| ko-KR  | > 14 음节            | `max(2500, 음절数 × 250 / 7) ≈ 음节数 × 36ms` 但下限 2500ms| 약 7 음절/秒                       |
| id-ID  | > 9 词               | `max(2500, 词数 × 380 / 3) ≈ 词数 × 127ms` 但下限 2500ms  | 印尼语词长，阅读约 3 词/秒        |

> Stage 6 自检"最小可读时长检查"按本表 + storyboard `key_elements[].kind` 的下限值逐元素验证。Pass 2 渲染其他 locale 时自动套用对应 locale 的公式（同一段文字在不同 locale 的 `stay_ms` 下限不同，是预期行为）。

### 7.2 退场不得抢词

- 当一镜中某元素对应 narration 子句正在播报时，**禁止**该元素提前 `fade-out / scale-down / slide-out`。
- 退场起始秒 ≥ "该元素对应 narration 子句结束秒 + 0.2s"。
- 实现方式：在 storyboard `motion.exit` 节点同时记录 `bind_caption_id`（绑定到 captions.json 中的某条 caption），Stage 5.3 装配时从 `timeline.json` 反查该 caption 的 `to_sec` 作为退场起始下限。

### 7.3 入场速度下限（防"闪现"）

| 入场预设      | `entry_ms` 下限 | 备注                                           |
| ------------- | --------------- | ---------------------------------------------- |
| `fade-up`     | ≥ 300ms         | 少于此观众识别不出"动了一下"                   |
| `slide-in`    | ≥ 350ms         | 位移 80px 以内，350–500ms 最自然               |
| `scale-in`    | ≥ 300ms         |                                                |
| `typewriter`  | 按字数自适应：每汉字 ≥ 60ms / 每英文字符 ≥ 35ms；末字符后 stay ≥ 1000ms | 不受 600ms 上限约束 |
| `number-tick` | `clamp(位数 × 120ms, 600ms, 1500ms)`；末值后 stay ≥ 1500ms | 不受 600ms 上限约束 |
| `draw-path`   | ≥ 400ms         | 路径长则按 `路径像素长度 × 1.2ms / px` 自适应  |
| `staggered`   | 子元素首尾相隔 ≥ 子元素数 × 100ms | 太密变"一片闪烁"          |

### 7.4 范式专属最小可读时长矩阵

| 范式            | 关键元素停留要求                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `concept_card`  | 标题 ≥ 2000ms；副标题 ≥ 1500ms（首字符出现后计时）                                |
| `flow`          | 每个步骤节点 ≥ 1200ms；当前 active 节点 ≥ 2000ms                                  |
| `architecture`  | 每个组件块 ≥ 1500ms；连线绘制完成后 ≥ 1200ms                                      |
| `stack`         | 每层 ≥ 1500ms；全栈展示完成后稳定 ≥ 2000ms                                        |
| `compare`       | 双列同时显示后 ≥ 3000ms（让观众对比扫读）                                         |
| `code_walk`     | 当前行 ≥ 2000ms；整段代码全部出现后再停留 ≥ 1500ms                                |
| `metaphor`      | 隐喻主体 ≥ 2500ms；类比关系连线/标签出现后 ≥ 2000ms                               |
| `chart`         | 图表绘制完成（含 number-tick 滚完）后稳定 ≥ 2500ms；坐标轴标签 ≥ 2000ms           |
| `timeline`      | 每个时间节点 ≥ 1200ms；全时间轴展开后 ≥ 2000ms                                    |
| `concept_card` (锚点镜) | central_thesis ≥ 3000ms（视频终点要给观众"凝视时间"）                       |

### 7.5 抽帧验证脚本约定

> Stage 6 自检会用本节脚本判定一个元素是否满足"最小可读时长"。HyperFrames 用 `npx hyperframes still`
> 在指定秒数抽 PNG，再做像素差比对——而不是 Remotion 的 `getCompositionsOnLambda` 或帧号 API。

- 对每个标记为 `key_text / key_chart / key_node` 的元素，从其入场动画完成秒到退场动画起始秒之间抽 N 帧（N = `floor(stay_ms / 200)`），抽帧步长 0.2s。
- 任意相邻两帧的像素差应 < 5%（说明确实"稳定"），且 N ≥ 上表对应阈值 / 200。
- 满足两个条件 → 通过；任一不满足 → 该元素必须延长停留或减慢入场。

### 7.6 反模式速查（动画太快不可读）

| 症状                                          | 原因                                       | 修法                                                      |
| --------------------------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| "字一闪就没了，没看清第几个字"                 | typewriter 每字 < 60ms 或 stay < 800ms     | 提高每字时长到 ≥ 60ms，末字符后 stay ≥ 1000ms             |
| "数字滚动太快，没看清是几位数"                 | number-tick 总时长 < 600ms                 | 按 `位数 × 120ms` 自适应，最少 600ms，滚完 stay ≥ 1500ms  |
| "对比 A vs B 还没看完左列就切到下一镜"         | compare 整镜时长 < 4 秒                    | 整镜 ≥ 6 秒，双列同显 ≥ 3000ms                            |
| "代码高亮飞快闪过 N 行"                       | code_walk 每行 < 2000ms                    | 每行 ≥ 2000ms，必要时减少高亮行数                         |
| "图表柱状图刚画完就切走"                       | chart 末态 stay < 2500ms                   | 延长该镜到 chart 末态后稳定 ≥ 2500ms                      |
| "staggered 列表 7 个子项瞬间全冒出来"          | 子元素间隔 < 80ms                          | 拉到 100–220ms                                            |
