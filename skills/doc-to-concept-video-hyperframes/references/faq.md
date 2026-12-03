# 常见问题（FAQ）

> 排错知识库。Agent 在主路径上不需要读这一份；只在用户报问题时按关键词检索。
> 关键词索引：字幕滞后 / 闪烁 / 溢出 / TTS / 动效 / PPT / 渲染 / 多语言 / Pass 2 / 字体 / 商业视频 / 文档过长 / GSAP / data-track-index / data-duration / chrome-headless-shell / FFmpeg / build-i18n / Catalog / shader-transitions

---

## 文档与范式选择

**Q: 文档很长（几万字）怎么办？**

A: 不要试图全讲。Stage 2 给实体打优先级时，强制限制 P0 ≤ 7 个、P1 ≤ 8 个，其余下放到"延伸阅读"卡。视频解释的是"骨架 + 灵魂"，细节让观众回去读原文。

**Q: 用户给的文档很抽象，找不到合适范式怎么办？**

A: 先尝试"类比"——读 `references/scene_library.md` 的 `metaphor` 范式。如果一个抽象概念能映射到日常事物（流水管道 / 城市交通 / 邮局 / 工厂流水线），就用 `metaphor` 镜头讲清楚再回到 `architecture` / `flow` 范式。

**Q: 怎么验证一个镜头的"信息密度合适"？**

A: 启发式：一镜只让观众记住一件事。如果一镜的 `goal` 写出了"…和…"或"…，并且…"，几乎肯定该拆成两镜。

---

## 讲解音轨与字幕

**Q: 想要带配音，但 Skill 没接 TTS？**

A: 默认就带——Stage 5.1 会调用 Agent 自带的 TTS 工具，把 `narration.md` 里每个场景的文本合成为 `outputs/hyperframes/assets/audio/<locale>/Sxx.{wav,mp3}`，并在 `index.<locale>.html` 中通过 `<audio class="clip" data-start data-duration data-track-index="2" data-volume="1.0" src="assets/audio/<locale>/Sxx.mp3">` 挂入旁白音轨。Skill 不绑定具体引擎或 voice id，由 Agent 决定用哪种 TTS（自带能力 / 本地 CLI / 云端 API）。如果用户明确不要语音，在 Stage 0 设 `narration: false`，Stage 5.1 会跳过 TTS 与字幕层。

**Q: 字幕和讲解语音对不上（错开 1-2 秒）？**

A: 90% 是因为没遵守"先音轨、后字幕"。检查：

1. `outputs/script/timeline.<locale>.json` 的 `audio_clip_duration_ms` 是否在 Stage 5.1 被回写——没回写意味着用了 Stage 4.2 的预估时长，遇到长 narration 会偏。
2. `captions.<locale>.json` 是否在 5.1 之后**重新派生**过——如果还是 4.3 第一次产出的版本，时间窗对应的是估算时长，不是实测音频。
3. `index.<locale>.html` 中的 `<audio class="clip" data-start data-duration>` 与 `<div class="caption clip" data-start data-duration>` 是否都直接读 `timeline.json` / `captions.json`——任何一方自己估时间就会失同步。`scripts/build-i18n.mjs` 的逻辑必须是"timeline → audio clip + caption clip 同源派生"。

按 Stage 4.2 → 4.3 → 5.1 → 4.2 → 4.3（回写后重派生）→ 5.3（重跑 build-i18n.mjs）的顺序重跑即可修复。

**Q: 字幕略慢于语音 + 语音之间有长停顿（场景边界死气）？**

A: 这是 Tight Timeline 没落地。根因有两个，必须同时修：

1. **场景时长还停留在估算骨架**：旧版逻辑是"音频实测 vs 估算偏差 > 1.2x 才重算"，这个条件分支会漏掉"音频比估算短"的常见情形——TTS 念得比预估快，但场景仍按估算时长撑开，画面就会"音已念完、画面还在"，相邻场景之间叠成长停顿。修复：Stage 5.1 必须**无条件**触发 Stage 4.2 的"音频回写"分支（不再有阈值条件），按 `final_dur_ms = audio_clip_duration_ms + transition_padding_ms (200–400ms)` 收紧。
2. **TTS 音频本身首尾有静默**：很多 TTS 引擎默认在每段输出首尾各加 100–500ms 的静默。Stage 5.1 必须用 ffmpeg `silenceremove` 裁掉首尾（阈值 -40dBFS、保留 80ms 呼吸感），让"实测音频时长"等于"真在念字的时长"。
3. **校验**：用 Stage 6 自检的"静默量化检查"——`ffmpeg silencedetect=n=-35dB:d=0.4` 扫 final.mp4，单镜 `freeze_tail_ms ≤ 500ms`、相邻镜边界静默 ≤ 800ms、整片静默占比 ≤ 10%。任一项越界 → 缩短 storyboard `duration_sec` 估值或拆 P2 镜头后回到 5.1 重跑。
4. **修复路径**：Stage 5.1（裁静默 + 用 `ffprobe` 回写）→ Stage 4.2（无条件重算 final_dur_ms）→ Stage 4.3（重派生 captions）→ Stage 5.3（按新 timeline 装配）→ Stage 6（量化检查通过）。

**Q: TTS 合成的音色不满意？**

A: Skill 不绑定具体引擎或音色——这一层全权由 Agent 自带的 TTS 工具决定。让 Agent 切换其内部的语音模型 / 风格 / 语速参数后重跑 Stage 5.1（之后必须再跑一次 4.2 + 4.3 + 5.3，因为新音频时长可能变化）。如果 Agent 没有自带 TTS 能力，回退到其可用的本地 / 云端 TTS。

**Q: 怎么读取 TTS 音频的实测时长（替代 Remotion 版的 `getAudioDurationInSeconds`）？**

A: 用 `ffprobe`：

```bash
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 \
  outputs/hyperframes/assets/audio/zh-CN/S03.mp3
```

输出秒（小数），乘 1000 写到 `timeline.<locale>.json.scenes[i].audio_clip_duration_ms`。Node 端也可以用 `music-metadata` 包，效果一致。

---

## 动效与节奏

**Q: 动画 / 文字 / 图表闪烁太快，还没看清就没了？**

A: 这是 Min Readable Time 没落地。根因通常是入场动效太快 + 元素稳定停留时长不够。按以下顺序排查：

1. **打开 storyboard.md 看 `key_elements`**：每条都必须有 `min_stay_ms`，下限值见 `references/visual_design.md` §最小可读时长 §7.1。比如标题 ≥ 2000ms、长正文 ≥ 2500ms、图表末态 ≥ 2500ms、代码行 ≥ 2000ms。
2. **GSAP timeline 中必须有显式占位段**：每个 key element 在 sub-timeline 里必须形如 `tl.from(el, {...entry}); tl.set(el, {}, "+=<min_stay_sec>"); tl.to(el, {...exit});`。少了中间那条 `tl.set` 就会出现"入场刚结束就退场"的闪现。
3. **`typewriter` / `number-tick` 不要受 600ms 上限约束**：这两种动效是"逐字逐数字递增的可读过程"，必须按内容长度自适应——typewriter 每汉字 ≥ 60ms（末字符后再 stay ≥ 1000ms），number-tick 总滚动 `clamp(位数 × 120ms, 600ms, 1500ms)`（滚完 stay ≥ 1500ms）。如果 Agent 按 600ms 一刀切就会出现"数字一闪就没"。
4. **`staggered` 列表子元素间隔 100–220ms**：< 80ms = 一片闪烁，> 250ms = 拖节奏。GSAP 中通过 `gsap.from(elList, { stagger: 0.12, ... })` 实现。
5. **退场不得抢词**：当 narration 还在念到该元素的关键词时，禁止它先 fade-out。Storyboard 用 `key_elements[].bind_caption_id` 绑定到 captions.json 的某条 caption，Stage 5.3 装配时反查该 caption `to_sec + 0.2s` 作为退场起始下限。
6. **校验**：Stage 6 自检的"最小可读时长检查"会用 `npx hyperframes still index.<locale>.html --time <s>` 抽帧验证，从 `entry_end_sec` 到 `exit_start_sec` 的稳定区间需 ≥ 该元素 kind 对应的 min_stay_ms。
7. **修复路径**：Storyboard 调整 `key_elements.min_stay_ms` 与 `motion.entry` 速度 → 重跑 Stage 4.2（如果改了 duration_sec）→ Stage 5.3（重新装配）→ Stage 6 自检通过。

**Q: 视频看起来"很 PPT、很死气"怎么办？**

A: 99% 是动效不够。按以下顺序排查：

1. 打开 storyboard.md，看每一镜是否填了 `motion.entry / idle / emphasis / exit` 四个字段——任一为空说明编排时偷懒，回去补。
2. 用 Stage 6 自检的"动效抽帧检查"找出像素差 < 1% 的镜头（这就是伪静止），它们大概率没有 idle 动效。
3. 对 `duration_sec ≥ 4` 的镜头优先加 idle（背景粒子飘动 / 光晕呼吸 / 箭头流动 / 镜头微推），单价最低、收益最大。
4. 对 narration 的关键词加 emphasis（`gsap.to(el, { scale: 1.08, duration: 0.25 })` + glow 透明度），让"念到哪、画面跟哪一下"。
5. 转场不要全 cut，按 `references/visual_design.md` §转场组合建议交错使用；需要更花哨的转场可 `npx hyperframes add flash-through-white` 或 `add shader-transitions` 接入 Catalog block。

**Q: 加了很多动效，渲染却变卡 / 文件很大？**

A: 优先用 GSAP 的 `transform` + `opacity` 通道（GPU 加速），不要滥用 SVG filter / blur 大区域。背景粒子用 ≤ 60 个、半径 ≤ 4px 的 `<div>` / SVG `<circle>` 即可；`glow-breath` 用 `box-shadow + opacity` 比 SVG filter 便宜 10 倍。**禁用** `width / height / left / top` 类布局动画——HyperFrames 帧捕获时会重排。详细性能预算见 `references/visual_design.md` §性能预算。

---

## 渲染与工程

**Q: HyperFrames 渲染时报 "GSAP timeline not found" / 画面全黑 / 只录到第一帧？**

A: 几乎都是 GSAP 时间线没正确注册到 `window.__timelines["main"]`。检查：

1. 每个 scene HTML 内部 `<script>` 是否把 sub-timeline 注册到 `window.__timelines["S<id>"]`。
2. `index.<locale>.html` 的根 `<script>` 是否在所有 scene `<script>` 之后跑——HyperFrames 默认在 DOMContentLoaded 后查找 `window.__timelines["main"]`，没找到就用空轨道。
3. 根 timeline 与 sub-timeline 是否都用 `gsap.timeline({ paused: true })` 创建——**没有 `paused: true` 会让 GSAP 自己跑动画**，HyperFrames 抢不到帧，捕获到的画面会比预期早几百毫秒。
4. **硬规则：永远不要调用 `tl.play()`**。HyperFrames seek 引擎按 `frame = floor(time * fps)` 在主 timeline 上做 `tl.seek(time)`；play 会与 seek 抢控制权。

**Q: GSAP `gsap is not defined`？**

A: 脚本加载顺序错了。CDN 必须在所有 scene `<script>` 之前：

```html
<head>
  ...
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
</head>
<body>
  <div id="root" ...>
    <!-- scene <script> 都在这里之后 -->
  </div>
</body>
```

如果 scene HTML 是被 `build-i18n.mjs` 内联进来的，模板里 GSAP `<script>` 必须在 `{{#SCENES}}` 段之前出现（默认模板就是这么写的）。

**Q: `data-duration` 与 `data-start` 范围溢出 / 某个 clip 不显示？**

A: HyperFrames 对越界 clip 是**静默跳过**而非报错。常见原因：

- `data-start + data-duration > root.data-duration`（根 composition 的 total_sec），后半段被裁。
- `data-start` 是 NaN（typo / 字符串拼接出问题）。
- `data-duration` 写成毫秒（HyperFrames 单位是**秒**，浮点）。

修复：跑一遍 `npx hyperframes lint index.<locale>.html`，它会列出所有越界 clip。

**Q: `data-track-index` 冲突 / 音频被静音？**

A: 本 Skill 约定的轨道分配：

| `data-track-index` | 用途                                    |
|--------------------|-----------------------------------------|
| `0`                | 视频轨（scene-host / 视频片段）          |
| `2`                | 旁白音轨（每场景一段 TTS）               |
| `3`                | 背景音乐（loop / data-volume="0.08"）    |
| `9`                | 字幕轨（caption clip）                   |

不要把 BGM 写成 `data-track-index="2"`——会盖掉 narration（同一轨同一时段 HyperFrames 取最后一个）。音效（sfx）建议放到 `2 / 3 / 9` 之外的空轨，比如 `4`。

**Q: `npx hyperframes init` / preview / render 卡在 chrome-headless-shell 下载？**

A: 设代理或镜像：

```bash
export PUPPETEER_DOWNLOAD_HOST=https://npmmirror.com/mirrors
export npm_config_proxy=http://127.0.0.1:7890
export npm_config_https_proxy=http://127.0.0.1:7890
npx hyperframes init hyperframes --template blank --no-interactive
```

或先手动安装 Chrome 并在 `hyperframes.config.json` 中设 `chromePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`。

**Q: `FFmpeg not found` / 渲染报 ENOENT？**

A: HyperFrames 渲染管线强依赖 FFmpeg。安装：

```bash
brew install ffmpeg                # macOS
sudo apt install ffmpeg            # Debian/Ubuntu
winget install Gyan.FFmpeg         # Windows
```

装完确认 `ffmpeg -version` 能在 PATH 中跑通。`hyperframes.config.json` 也支持 `ffmpegPath` 字段显式指定路径。

**Q: 字体未加载 / 文字跳动 / 第一帧字号不对？**

A: 渲染时无头 Chrome 还没拉到字体文件就开始截屏。修复：

1. 在 `outputs/hyperframes/styles/fonts.<locale>.css` 用 `@font-face` 显式声明（不要依赖系统字体）。
2. 在 `index.<locale>.html` 头部加预加载：
   ```html
   <link rel="preload" as="font" href="assets/fonts/NotoSansSC-Regular.woff2" type="font/woff2" crossorigin>
   ```
3. 大 CJK 字体（6–10MB）首帧加载延迟明显时，启用 `font-display: block`（强制等字体），而不是 `swap`。

**Q: `build-i18n.mjs` 跑完找不到 scene HTML？**

A: 文件命名不对。约定：`scenes/S<id>_<paradigm>.html`（如 `S03_concept_card.html`）。`build-i18n.mjs` 先按"精确名"找，找不到回退到 `S<id>_*.html` 任意一个 paradigm。Storyboard 中 `paradigm` 字段必须与文件名后缀一致（snake_case：`concept_card` / `code_walk`）。

**Q: 控制台疯狂打印 `[i18n] missing key in <locale>.json: <key>`？**

A: Stage 5.4 i18n 完整性自检漏抓了。说明 scene HTML 的某个 `data-i18n-key="<key>"` 在字典里没有。`build-i18n.mjs` 的 fallback 是把 `key` 字符串本身打到画面上（便于人眼定位），但渲染会出现"S03.subtitle"裸字符串。修复：补 `outputs/i18n/<locale>.json` 中对应 key；非 master locale 还要把 `narration.<locale>.md` 顶部 `review-status` 改回 `pending` 重新评审。

**Q: 渲染时长与预览不一致 / mp4 比 preview 短？**

A: 通常是 GSAP timeline 内部用了 `repeat: -1` 或 `yoyo: true` 这类无限循环——preview 时是真的循环播放，但渲染只截 `total_sec` 内的帧；如果你预期"循环 2 圈"是必须的，应该把 timeline 显式扩到该时长，并把 idle 类循环写成有限 repeat（`repeat: 3`）或者用周期函数（`Math.sin(progress * Math.PI * N)`）实现。HyperFrames 的 `total_sec` 来自根 `data-duration`，不会因为 GSAP 内部"还想转两圈"而延长。

**Q: 要不要做炫酷的 3D / 粒子？**

A: 默认不要。本 Skill 的价值是"讲清楚"，不是"炫技"。优先把 9 类基础范式做精；只有当用户明确要求"科技感震撼开场"时，才允许在 S01 hook 镜中加粒子。复杂效果优先考虑 HyperFrames Catalog block（如 `shader-transitions` / `kinetic-captions`）；自己手写 WebGL / Three.js 在帧捕获时容易掉帧。

---

## Catalog block 接入

**Q: 什么时候用 HyperFrames Catalog block 而不是手写范式？**

A: 当用户明确要"复杂图表 / 数据可视化 / 转场特效 / 字幕动效"且复用频率高时：

- `npx hyperframes add data-chart`：替代手写 chart 范式中的复杂图（如 stacked bar / radar）。
- `npx hyperframes add swiss-grid` / `nyt-graph`：替代手写 architecture / timeline 的高级排版。
- `npx hyperframes add kinetic-captions`：替代字幕轨的逐字打字机效果。
- `npx hyperframes add shader-transitions` / `flash-through-white`：替代 transition_in 的高级转场。

接入方式：storyboard `paradigm_extension` 字段记录 block 名称；`build-i18n.mjs` 在装配时把对应 block 的 HTML 节点（如 `<hf-data-chart>`）注入到 scene-host 内部。

---

## 商业 / 产品视频

**Q: 想做产品介绍 / 新功能官宣视频，跟科普视频流程一样吗？**

A: 大体一样，但有几个关键差异：

1. Stage 0 的风格偏好务必选**商业类主题**（`product-launch / saas-clean / enterprise-blue / brand-vibrant`）；选成 `serious-science` 等教育类主题会显得"像教学视频"，违和感很强。
2. Stage 3 的 narrative_arc 选 `product`（产品介绍弧：场景 hook → Before 痛点 → 一句话价值 → 核心功能 → After 收益 → 信任背书 → CTA）。
3. central_thesis 必须能压缩到 ≤ 12 个汉字——它就是产品的 slogan，太长记不住。
4. 必须有 logo 出场镜（产品定位镜或 CTA 镜，用 `scale-in + glow-burst`）；用户在 Stage 0 提供 logo 资产时，商业主题会自动启用右上角 `120×120px` 安全区。
5. CTA 镜的 narration 必须给出**唯一具体动作**——"了解更多"是无效 CTA，要写"扫码下载 Trae"、"访问 trae.ai 试用"、"联系销售小张" 这种具体到下一步的话。
6. 视频时长建议压到 60–90 秒（最长 ≤ 3 分钟）；商业短视频的注意力曲线比教育视频陡得多。

---

## 多语言与素材接入

**Q: 我不知道这个 Skill 都能做什么 / 不知道有哪些选项可以选？**

A: Stage 0 第一步会强制把"Skill 能力清单"完整告诉你（9 套主题 / 5 种叙事弧 / 9 种视觉范式 / 5 种 locale / 6 类附加素材 / 3 条节奏硬规则 / 2 个降级开关），然后再让你做 7 个具体选择（受众 / 时长 / 主题 / 弧 / 语言 / 素材 / 讲解音轨）。如果 Agent 没有铺这份清单就直接问问题，可以让它"先把能力清单告诉我"。详见 `references/capabilities.md`。

**Q: 多语言版本的工作流程是什么？为什么不能一次出全部语言？**

A: Skill 默认走 **Pass 1 + Pass 2** 两步：

1. **Pass 1**（用户启动 Skill 后自动跑）：仅 master_locale（默认中文）跑完整流程出 mp4；其他所有 target_locale **只**产 `narration.<locale>.md`（纯文本译稿）+ `i18n/<locale>.json`（屏幕文本字典）供你评审。**不**为非 master locale 跑 TTS，**不**渲染 mp4，**不**生成 preview 字幕。
2. **Pass 2**（用户自然语言触发）：你看完中文版 + 评审完译文后，回复"渲染日语版"或"渲染日语和印尼语"或"渲染所有剩余语言"，Skill 才为指定 locale 跑 TTS + 时间轴 + 渲染（即对该 locale 重跑 Stage 4.2 → 5.1 → 4.2 → 4.3 → 5.3 → 6）。

这么做的原因：TTS 与渲染是最贵的步骤；把它压到译文确认后再做，能避免"中文版还没改好就先把 5 种语言全渲染了一遍"的浪费。详见 SKILL.md Stage 7.1。

**Q: 为什么 Pass 1 不顺手出一份"预览字幕"让我评审译文时也能看到时间感？**

A: 因为预览字幕会**误导**评审——它的时间轴是按"中文 timeline × locale 阅读速度系数"近似算的，不等于该 locale 经过 TTS 校准后的真实时间轴。你看到一个貌似正常的字幕，可能在 Pass 2 跑完 TTS 后整体偏移 15%。最干净的做法是：评审译文阶段只看纯 `.md` 文本，不引入伪时间轴。每个 locale 的真实时间轴在 Pass 2 跑 TTS 时才计算。

**Q: 我希望某个 locale 用与 master 不同的音色 / 风格，怎么办？**

A: Stage 0 Q5 里 `voice_per_locale` 字段就是为此设计——每个 locale 一个**自然语言风格描述**，例如 `ja-JP: 自然女声、丁寧体、中速`。Skill 不绑定具体引擎或 voice id，把这条描述作为 prompt 喂给 Agent 自带的 TTS。如果 Pass 1 跑完中文不满意，可以在 Pass 2 之前修改 `outputs/skill_config.json.voice_per_locale[<locale>]` 后再触发。

**Q: 文档原文是英文，但我希望中文为 master，可以吗？**

A: 可以。Stage 1 会自动检测 `source_lang`；如果与 `master_locale` 不一致，会提示"原文语言为 en-US，本次将以 zh-CN 作为 master 撰写概念图与分镜"。`outputs/source.md` 始终保留原文，concept_map / storyboard / narration 全部以 master_locale 撰写。en-US 译稿在 Stage 4.1.b 一并生成。

**Q: 我想加自己的 logo / 图片素材 / 背景音乐 / 字体，能加在哪里？**

A: 在 Stage 0 Q6 声明并提供路径，Skill 会按以下位置注入（详见 `references/capabilities.md` §5）：

- logo（PNG/SVG）：`outputs/hyperframes/assets/logo.{png,svg}`，商业主题自动启用右上角 120×120 安全区
- 用户图片：`outputs/hyperframes/assets/images/`，由 storyboard 的 `props.image_ref` 引用，Stage 5 用原生 `<img src="assets/images/...">` 渲染
- 字体：`outputs/hyperframes/assets/fonts/`，由 `outputs/hyperframes/styles/fonts.<locale>.css` 用 `@font-face` 引用并覆盖默认字体
- 背景音乐：`outputs/hyperframes/assets/bgm/`，全片混入 `<audio class="clip" data-track-index="3" data-volume="0.08">`
- 音效：`outputs/hyperframes/assets/sfx/`，绑定到 storyboard 中的 `emphasis.trigger_keywords`，由对应 scene 的 GSAP timeline 在 emphasis 时刻触发可见性

> **注意**：图片是装饰 / 真实截图 / 隐喻物之用，**不**替代视觉范式（不要"贴一张图就完事"）。

**Q: 不同语言的视频时长差异很大（中文 3 分钟、印尼语 5 分钟），这正常吗？**

A: 正常。zh / en / ja / ko / id 的"自然朗读速度"差异最高可达 1.6×（详见 `references/i18n_guidelines.md` §2 阅读速度系数表）。Skill 不会强行让所有 locale 时长对齐——那会牺牲译文自然度。如果业务上必须对齐（例如 30 秒投放视频），需要在 Stage 4.1.b 让 Agent 按"目标时长 × locale 速度系数"反推每段译文最大字数，然后**精简**译文（不是加快语速，加快语速会导致 TTS 听感不自然）。

**Q: 触发 Pass 2 时如何指定多个 locale？**

A: 自然语言即可，不必记 locale code：

- 单 locale：「渲染日语版」 / 「ja-JP go」
- 多 locale：「渲染日语和印尼语」 / 「render ja-JP, id-ID」
- 全部剩余：「渲染所有剩余语言」 / 「render all」

Agent 会把指令解析成 `target_pass2_locales: string[]`，对每个 locale 独立跑 Stage 5.1 → 4.2 → 4.3 → 5.3 → 6（Pass 2 自检），最后输出一份汇总表（每 locale 时长 / 静默占比 / 溢出 / 状态）。

**Q: 某个 locale 跑 Pass 2 时报"文字溢出"错误？**

A: 这是非 master locale 最常见的失败：英文 / 印尼语字符串通常比中文长 1.4–1.8×，如果 storyboard `screen_text_keys[].max_chars_per_locale` 没设好版面约束，CTA 按钮 / 标题就会破。修复路径：

1. 看是哪条 key 溢出（错误信息会指出，或用 `npx hyperframes still index.<locale>.html --time <s> --output debug/<scene>.png` 抽出关键帧肉眼检查）；
2. 打开 `outputs/i18n/<locale>.json` 把该 key 改写得更短；
3. 重新触发该 locale 的 Pass 2（其他 locale 不需重跑）。

> 不要用减字号兜底——字号是主题统一资产，让一个 i18n 把字号砍掉会破坏品牌一致性。

**Q: HyperFrames preview 看着是好的，render 出来字幕乱码 / 缺字？**

A: 经典坑：preview 走的是本机 Chrome（系统已装的字体可用），render 走的是无头 Chrome（只有 `styles/fonts.<locale>.css` 显式声明的字体可用）。修复：把所有用到的字体都通过 `@font-face` 在 fonts.<locale>.css 中加载，**不要**在 CSS 里写 `font-family: -apple-system, sans-serif` 这种依赖系统的 fallback。
