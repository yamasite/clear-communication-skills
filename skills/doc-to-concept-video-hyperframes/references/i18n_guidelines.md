# 多语言指引（i18n Guidelines）

本文件是 `doc-to-concept-video-hyperframes` Skill 在多语言场景（zh-CN / en-US / ja-JP / ko-KR / id-ID）下的"单一真值"。SKILL.md Stage 0 / 1 / 4 / 5 / 7 在涉及多 locale 决策时，**必须**回到本文件查表。

> 本 Skill 的 i18n 是"分镜与视觉 locale-neutral，旁白与屏幕文本 locale-aware"——视觉代码（`scenes/Sxx_*.html` 与 `paradigms/*.html`）与时间轴语义层与语言无关，每个 locale 仅替换音频 / 字幕 / 屏幕文本字典 / 字体 CSS。
> 引擎：HyperFrames（HTML + GSAP）。所有可见文本通过 `<span data-i18n-key="<key>"></span>` 占位，由 `scripts/build-i18n.mjs` 在装配 `index.<locale>.html` 时按字典注入 `textContent`。

---

## §1 默认 5 种 locale

| locale  | 名称              | BCP-47 | 阅读方向 | 标点风格      | TTS 默认音色描述（无引擎绑定）          |
|---------|-------------------|--------|----------|---------------|------------------------------------------|
| zh-CN   | 简体中文          | zh-CN  | LTR      | 全角 ，。！？ | 中性女声 / 中速 / 科普口播感             |
| en-US   | American English  | en-US  | LTR      | ASCII , . ! ? | Neutral female / conversational / mid-pace |
| ja-JP   | 日本語            | ja-JP  | LTR      | 全角 、。！？ | 自然な女性ボイス / です・ます調 / 中速   |
| ko-KR   | 한국어            | ko-KR  | LTR      | 全角 ，。！？ | 자연스러운 여성 보이스 / 해요체 / 중속   |
| id-ID   | Bahasa Indonesia  | id-ID  | LTR      | ASCII , . ! ? | Neutral female / friendly / mid-pace     |

> Skill 不绑定任何 TTS 引擎或 voice id。Agent 把上面"音色描述"作为 prompt 喂给其自带的 TTS 工具；用户可在 Stage 0 Q5 显式覆盖。

---

## §2 阅读速度系数（用于 Stage 4.2 估算骨架）

每个 locale 的"自然朗读速度"差异极大；**不能用一套常量给所有 locale 估时**。下表是估算骨架（Stage 4.2 第一次跑）使用的系数，**实际成片时长以 Stage 5.1 实测音频（`ffprobe`）为准**。

| locale  | 计数单位          | 速度（单位 / 秒） | 同一段中文 8 秒的预期时长 |
|---------|-------------------|-------------------|--------------------------|
| zh-CN   | 汉字              | 4.5 字/秒         | 8.0 秒（基准）           |
| en-US   | 英文单词          | 2.5 词/秒         | ~11 秒（约 1.4×）        |
| ja-JP   | 日文文字（含假名+汉字） | 6.5 文字/秒  | ~9 秒（约 1.1×）         |
| ko-KR   | 한글 음절         | 6.0 음절/秒       | ~10 秒（约 1.25×）       |
| id-ID   | 印尼语单词        | 2.8 词/秒         | ~14 秒（约 1.6×~1.8×）   |

> **使用方法**（Stage 4.2 估算骨架）：
> ```
> est_narration_ms_per_locale[locale] = (count_units(narration_text, locale) / speed[locale]) * 1000
> ```
> 其中 `count_units` 按上表"计数单位"实现：
> - zh-CN：汉字数（去掉空格与标点）
> - en-US / id-ID：词数（按 `\s+` 切分）
> - ja-JP：日文文字数（除去全角空格、ASCII 标点）
> - ko-KR：한글 음节数（仅 U+AC00–U+D7AF 范围内字符）

> **重要**：上表只用于 Stage 4.2 第一次估算；Stage 5.1 TTS 完成后**无条件**用实测时长（`ffprobe -v error -show_entries format=duration ...`）重跑 Stage 4.2 + 4.3，最终成片不依赖估算系数。

---

## §3 字体选型（每 locale 默认 + 替代）

| locale | 默认无衬线字体             | 默认衬线字体（学术风）   | 等宽字体（code_walk） | 备注                                        |
|--------|---------------------------|--------------------------|-----------------------|---------------------------------------------|
| zh-CN  | Noto Sans SC（思源黑体）   | Noto Serif SC（思源宋体）| JetBrains Mono        | 标点全角；标点不挤前一字                    |
| en-US  | Inter                     | EB Garamond              | JetBrains Mono        | 行高 1.4–1.5；标题字距 -0.01em              |
| ja-JP  | Noto Sans JP              | Noto Serif JP            | JetBrains Mono        | 助词与名词之间禁止换行；行高 1.6            |
| ko-KR  | Pretendard / Noto Sans KR | Noto Serif KR            | JetBrains Mono        | 음节级别断行；띄어쓰기严格                  |
| id-ID  | Inter                     | EB Garamond              | JetBrains Mono        | 词边界断行；介词 di / ke / dari 不可单独成行 |

字体加载方式：HyperFrames 用原生 CSS `@font-face` 或 `@import` 加载，**不**走 React 组件 / `loadFont()` 函数。每个 locale 一份 `outputs/hyperframes/styles/fonts.<locale>.css`，避免一次性塞 5 套 CJK 字体（单个 CJK woff2 通常 6–10MB）。

`fonts.zh-CN.css` 示例（`@font-face` + 预加载提示）：

```css
/* outputs/hyperframes/styles/fonts.zh-CN.css */
@font-face {
  font-family: "Noto Sans SC";
  src: url("../assets/fonts/NotoSansSC-Regular.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: block; /* 帧捕获场景必须 block，避免首帧字体未到位 */
}
@font-face {
  font-family: "Noto Sans SC";
  src: url("../assets/fonts/NotoSansSC-Bold.woff2") format("woff2");
  font-weight: 700;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("../assets/fonts/JetBrainsMono-Regular.woff2") format("woff2");
  font-weight: 400;
}

:root {
  --font-sans: "Noto Sans SC", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

`fonts.en-US.css` 示例（用 Google Fonts `@import` 也可，但推荐本地 woff2 提升离线/CI 稳定性）：

```css
/* outputs/hyperframes/styles/fonts.en-US.css */
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=JetBrains+Mono&display=block");

:root {
  --font-sans: "Inter", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

> `index.<locale>.html` 头部由 `build-i18n.mjs` 注入：
> ```html
> <link rel="stylesheet" href="styles/fonts.<locale>.css">
> ```
> 不要在 scene HTML 中重新声明 `font-family`——所有字体都由主题（`styles/themes/<theme>.css`）与 `--font-sans` / `--font-serif` / `--font-mono` CSS 变量统一驱动。

---

## §4 字幕换行规则（与 SKILL.md Stage 4.3 互为引用）

| locale | 单行最大字符 | 切分规则                                                                 |
|--------|--------------|--------------------------------------------------------------------------|
| zh-CN  | ≤ 22 汉字    | 在标点（，。；！？）后切分；不切名词短语中间                              |
| en-US  | ≤ 36 字符    | 按词边界切；介词 / 连词不留行尾；逗号后优先切                            |
| ja-JP  | ≤ 18 文字    | 助词（は・を・に・で・が…）必须与前面的体言留在同一行；句读点（、。）后切 |
| ko-KR  | ≤ 24 음节    | 严格按 띄어쓰기（空格）切；助词不可与体言分开                            |
| id-ID  | ≤ 40 字符    | 按词边界切；连词（dan / atau / tetapi）尽量不留行尾                      |

**两行字幕**（仅极端长句允许）：第二行不超过第一行的字符数；两行的语义必须能各自构成完整子句。

**HyperFrames 落地**：每条字幕由 `build-i18n.mjs` 派生为一个 `caption clip`：

```html
<div class="caption clip"
     data-start="3.000"
     data-duration="2.500"
     data-track-index="9">
  这是一条字幕内容
</div>
```

- `data-start / data-duration` 直接拷贝自 `outputs/script/captions.<locale>.json.items[]`，**不**独立估时。
- `data-track-index="9"` 是字幕轨（与 narration 的 `2`、BGM 的 `3` 隔开）。
- `textContent` 由 `build-i18n.mjs` 直接 inject（不走 i18n 字典——captions 已是 locale 特有产物）。

---

## §5 翻译风格指南（口播视频专用）

> 译稿是给 TTS 念 + 给观众听的，不是给读者看的。**口语化、节奏短、对仗轻**是统一原则。

### §5.1 zh-CN（master 默认）
- 避免书面语：「该方案 → 这个做法」「如下所示 → 看下面」「综上所述 → 一句话总结」
- 4 字格慎用：偶尔 1–2 处可以增强记忆，但不要 3 个连用
- 数字：阿拉伯数字优先，但「一」「二」「三」类小数字可保留汉字（"第一步、第二步"）

### §5.2 en-US
- Active voice over passive：`The cache is updated by` → `The cache updates`
- Contractions OK：`it is → it's` / `do not → don't`，更口语
- 不要堆砌长句；一句 ≤ 18 词，不行就拆两句
- 避免 jargon when concept first appears；首次出现专有名词加一句"i.e., …"通俗解释

### §5.3 ja-JP
- 口语 です・ます調 是默认；技术词汇可保留英文外来语（例：API、Raft、TLS），不必硬翻
- 句末避免连续「〜です」三连击；插入「〜ですね」「〜になります」「〜と言えます」交错
- 数字读法：3.14 = "サン テン イチヨン" 还是 "三点一四"？默认读 "サンテンイチヨン"
- 4 字熟语 / 漢語：使用要克制，1 段最多 1 个；多了观众会觉得"硬"

### §5.4 ko-KR
- 默认 해요체（밝은 종결）：`...입니다 → ...이에요 / ...예요`；技术深度内容可混用 합니다 / 해요，不要全篇 합니다
- 句子结构：动词在最后，避免连续 3 个长句导致观众"听完动词才知道意思"——中长短交替
- 외래어 表记尊重国立国语院规范（예：API → 에이피아이 / 캐시 → 캐시）

### §5.5 id-ID
- 默认 bahasa standar，避免 slang（`gue / lo` 仅限品牌活力主题）
- 长词组拆短：`dengan menggunakan teknologi yang ... → kami pakai teknologi yang ...`
- 词缀慎用 me- / ber- 同段不重复 3 次以上，节奏会沉
- 数字：阿拉伯数字优先；价格单位 Rp 必须紧贴数字（`Rp 50.000`）

### §5.6 跨 locale 通用反模式（**禁**）
- ❌ 直译中文 4 字格：「画龙点睛」直译成 `the dragon's eye`、`龍に目を入れる`、`눈동자를 그리다` —— 全部不通；必须找等价隐喻或换说法
- ❌ 把中文双关原样保留：观众听不懂笑话
- ❌ 把英文专有名词翻译成本地完全不用的译名（如把 "PostgreSQL" 在日语里写成「ポストグレ」前先确认本地社群是否这么叫）
- ❌ 译稿明显比 master 长 1.5×：会撑爆场景时长；改写到 ±20% 内

---

## §6 屏幕文本（i18n key）的版面约束

`screen_text_keys[].max_chars_per_locale` 在 storyboard 中按以下默认值给：

| kind            | zh-CN | en-US | ja-JP | ko-KR | id-ID | 说明                                     |
|-----------------|-------|-------|-------|-------|-------|------------------------------------------|
| title           | 14    | 28    | 14    | 18    | 30    | 单行大标题；超过强制改写更短             |
| subtitle        | 18    | 36    | 18    | 22    | 38    | 副标题；可两行                           |
| label           | 8     | 16    | 8     | 12    | 18    | 节点 / 列名                              |
| button          | 6     | 12    | 6     | 10    | 14    | CTA 按钮；超过会破排版                   |
| caption_static  | 22    | 36    | 18    | 24    | 40    | 与字幕换行规则一致                       |
| number_unit     | 6     | 8     | 6     | 8     | 10    | "12.4 万 / $1.2K / 1.2M"                 |
| brand           | —     | —     | —     | —     | —     | 不译；保留原文                           |

> 表中数值是默认上限；storyboard 可针对具体场景在 `screen_text_keys[].max_chars_per_locale` 覆盖（更严不更宽）。

---

## §7 Locale-Neutral Visuals 落地（HyperFrames 强制）

`outputs/hyperframes/scenes/*.html` 与 `outputs/hyperframes/paradigms/*.html` 中**禁止**出现任何中文 / 英文 / 日 / 韩 / 印尼裸字面量字符串（除调试 console / 数学符号 / SI 单位外）。所有可见文本必须以 `data-i18n-key="<key>"` 占位，例如：

```html
<!-- ✅ 正确：scene HTML 是 locale-neutral -->
<section class="scene" id="S03">
  <h1 class="title" data-role="title" data-i18n-key="S03.term"></h1>
  <p class="definition" data-i18n-key="S03.definition"></p>
  <span class="highlight" data-i18n-key="S03.highlight"></span>
</section>

<!-- ❌ 错误：scene HTML 中硬编码中文/英文 -->
<h1 class="title">Raft 共识算法</h1>
```

`scripts/build-i18n.mjs` 在 Stage 5.3 装配 `index.<locale>.html` 时：

1. 读 `outputs/i18n/<locale>.json`。
2. 扫描所有 `data-i18n-key="<key>"` 节点，把 `textContent` 替换为 `i18n[<key>]`。
3. 缺 key 时回退到打印 key 名（便于 Stage 5.4 自检定位）：

```js
// build-i18n.mjs 节选
const text = i18n[key];
if (text === undefined) {
  console.warn(`[i18n] missing key in ${locale}.json: ${key}`);
  return `${openTag}${key}${closeTag}`; // 回退到 key 字符串
}
```

**Pass 1（master locale 出 mp4 + 全 locale 译稿评审）vs Pass 2（其他 locale 触发 TTS + 渲染）的工作流不变**——只是装配工具从 React Composition 换成了 `build-i18n.mjs`。

---

## §8 TTS voice style 模板

把下表整段（含语速、停顿描述）拼到 `voice_per_locale[<locale>]`，再追加一句"语速正常偏快、句间停顿自然且紧凑、不要过度断句"作为防长停顿默认追加：

```yaml
zh-CN: "中性女声、中速、科普口播感、咬字清晰、不要过度抑扬"
en-US: "Neutral female, conversational, mid-pace, clear articulation, light intonation"
ja-JP: "自然な女性ボイス、です・ます調、中速、はっきりとした発音、語尾を伸ばさない"
ko-KR: "자연스러운 여성 보이스, 해요체, 중속, 또렷한 발음, 어미를 늘이지 않음"
id-ID: "Suara perempuan netral, gaya bertutur santai, kecepatan sedang, artikulasi jelas, intonasi ringan"
```

商业类主题（product-launch / brand-vibrant）可把上面的"中速"改为"略快、有活力"；学术类主题（paper-academic）可改为"略慢、稳重"。

---

## §9 跨 locale 节奏校验默认期望

- master_locale 估算时长偏差：≤ ±10%
- 其他 locale 实测 vs master：±20% 以内为正常；超过 30% 通常意味着译稿风格与 master 错位（典型：英文译稿过度 academic、印尼语译稿堆词缀），应回到 §5 翻译风格指南改写
- 整片静默占比上限：所有 locale 共用 SKILL.md 核心原则的 ≤ 10%

---

## §10 已知坑

1. **日语 TTS 平假名长度问题**：很多日语 TTS 把"AI"读成"エーアイ"而不是"アイ"。需要时在 narration 文本里直接写 `エーアイ` 强制。
2. **韩语外来语漂移**：同一英文单词不同 TTS 引擎可能给出不同외래어（`cache → 캐시 / 캐쉬`）。在 `i18n/ko-KR.json` 里固定一种写法，narration 也保持一致。
3. **印尼语 TTS 数字读法**：`100.000` 在 id-ID 是 10 万（千分位用 .），但部分 TTS 会读成 100；narration 里建议改写成 `seratus ribu`（一十万）以避免歧义。
4. **中文 TTS 数字与单位**：`5%` 念"百分之五" or "五个百分点"？前者更口语，后者更技术；按主题选。
5. **CJK 字体在无头 Chrome 中 fallback**：preview 走系统字体看着没问题，render 走的是无头 Chrome（**只有 `@font-face` 显式声明的字体可用**）。务必把所有用到的字体在 `styles/fonts.<locale>.css` 中以 `@font-face` 加载，并设 `font-display: block`（强制等字体到位再绘）。

---

## §11 修改记录

| 日期       | 改动              |
|------------|-------------------|
| 2026-05-15 | 创建：5 locale 默认表 + 阅读速度系数 + 字体选型 + 字幕换行规则 + 翻译风格指南 + 屏幕文本版面约束 + voice style 模板（Remotion 版） |
| 2026-06-03 | HyperFrames 移植：字体加载切换为 CSS `@font-face`；字幕落地为 `<div class="caption clip" data-track-index="9">`；i18n 注入由 `build-i18n.mjs` 替换 `data-i18n-key` 节点 textContent |
