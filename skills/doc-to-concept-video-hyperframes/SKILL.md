---
name: doc-to-concept-video-hyperframes
description: "把复杂概念文档转成 3–5 分钟解释/产品介绍视频：先抽取概念图与叙事弧，再映射到内置视觉范式，用 HeyGen HyperFrames（HTML+GSAP）渲染 mp4。支持多语言、TTS+字幕、品牌素材接入，适合技术 RFC、产品白皮书、概念解释和功能发布视频。"
---

# Skill：复杂概念文档转生动解释视频（HyperFrames 版）

本 Skill 用于把「复杂概念类文档」（技术原理、架构设计、业务流程、产品白皮书、行业研究报告、内部 SOP 的概念部分等）转化为面向人脑友好、有节奏、有视觉隐喻的解释类视频。它的目标不是"复读文档"，而是把"读者要花 20 分钟才能读懂"的内容，浓缩为"3–5 分钟看完就大致理解"的视频。

本 Skill 解决的核心问题是「画脑子里发生了什么」——用纯 HTML + CSS + GSAP 把抽象概念讲清楚，再由 HeyGen 开源的 [HyperFrames](https://hyperframes.heygen.com/) 框架以无头 Chrome 帧捕获 + FFmpeg 编码的方式渲染为确定性 mp4。

> 本 Skill 是 [`doc-to-concept-video`](../doc-to-concept-video/SKILL.md)（Remotion 版）的 **HyperFrames 移植版**。除了底层渲染框架的差异（HTML/GSAP vs React/Remotion），叙事 / 多语言 / 节奏硬规则与 Pass 1/2 工作流完全一致。如果你需要 React/JSX 工作流，请使用 Remotion 版本；如果你希望 Agent 直接产出 HTML（更接近 LLM 的母语），优先使用本版本。

**核心原则**：

- **概念优先（Concept-First）**：先抽出文档中的"概念 + 关系 + 对比 + 因果 + 时序"，再决定怎么画。永远不要直接把文档段落塞进字幕条。
- **范式驱动（Paradigm-Driven）**：每一个概念/段落必须被映射到一个内置「视觉范式」（见 `references/scene_library.md`），禁止 Agent 自由发挥画一些没有范式参考的复杂图。
- **叙事弧（Narrative Arc）**：必须遵循 hook → 痛点/问题 → 概念定义 → 拆解 → 类比/演示 → 应用/总结 的叙事结构。直白讲解 = 失败。
- **HTML 是真值（HTML-as-source-of-truth）**：所有视觉输出由 `outputs/hyperframes/index.html` + `scenes/Sxx.html` 子合成 + GSAP 时间线驱动；浏览器即可预览，**禁止**录屏、操作真实浏览器、依赖网络副作用。
- **确定性渲染（Deterministic）**：HyperFrames 用 `frame = floor(time * fps)` 在无头 Chrome 中按帧 seek + 截图 + FFmpeg 编码，相同输入 → 相同输出，可在 CI 中跑。
- **主题统一（Theme via CSS Variables）**：颜色 / 字体 / 动效曲线集中在 `outputs/hyperframes/styles/theme.css`（CSS 自定义属性 `--bg / --fg / --accent / --font-sans / --ease-enter ...`）；不要在场景 HTML 里硬编码颜色或字号。
- **Layout Before Animation**：每一镜先用纯 HTML+CSS 写出"hero frame"（最完整可见状态），再用 `gsap.from()` 描述"如何进入"、`gsap.to()` 描述"如何退出"。**禁止**用 `gsap.from()` 把元素动到一个心算出的"最终位置"——容易出现版面溢出与未闭合的层叠（详见 `references/visual_design.md` §Layout Before Animation）。
- **节奏可控（Tight Timeline）**：每个场景明确 `data-duration`（秒），整体时长在 Stage 4 计算后回写到 storyboard 与 `index.html` 根 `data-duration`。
- **动效优先（Motion-First）**：每一镜必须**至少有一个**正在发生的 GSAP 动效——元素入场、数值递增、流向流动、对比项依次出现、隐喻物运动、镜头微推/微移等。**禁止**"画面 ≥ 1.5 秒完全静止 + 只有旁白在念"的镜头。每镜在 storyboard 中必须填 `motion: { entry, idle, emphasis, exit }` 四字段，每个字段映射到一个具名 GSAP tween（详细子条公式与反模式见 `references/timing_rules.md` §3，动效资产清单见 `references/visual_design.md` §动效资产库）。
- **默认带讲解音轨与字幕**：每个场景必须写 `narration` 文本，默认走"TTS → 讲解音轨 → 字幕条"三件套。无音轨裸片不是默认形态，**必须**用户在 Stage 0 显式声明 `narration: false` 才允许跳过。
- **字幕与讲解音轨时间轴必须严格一致**：任意一条字幕的 `[from_sec, to_sec]` 必须等于该场景对应讲解音频段在最终成片时间轴上的实际 `[from_sec, to_sec]`，不允许"字幕已显示但语音还没到 / 语音已念完但字幕还在"。实现方式：
  - 字幕**不**单独估时；它直接派生自 `storyboard.scenes[].from_sec / to_sec` 与该场景内的子句切分。
  - Stage 5 的 TTS 合成完成后，必须把每段实测时长回写到 `outputs/script/timeline.<locale>.json`，再让 `captions.<locale>.json` 重新派生一次——**先音轨、后字幕**，两者用同一份时间轴作为单一真值。
  - 长 narration 切多条子 caption 时，按字符比例在该场景 `[from_sec, to_sec]` 区间内切分，首尾对齐到场景边界。
  - HyperFrames 中字幕通过两种方式之一实现（任选其一，全片统一）：
    - **A. clip 模式**（推荐）：`<div class="caption clip" data-start="..." data-duration="..." data-track-index="9">`，由 HyperFrames 的 clip 可见性引擎自动按时间显示/隐藏；
    - **B. GSAP timeline 模式**：把每条 caption 注册为根 timeline 上的 `gsap.set` + `gsap.to` 段，仅适合需要逐字打字效果的场景。
- **紧凑时间轴（Tight Timeline）**：默认按"实测音轨 + 极小过渡 padding"贴靠成片时间轴。三条硬约束：① 音频驱动——`final_dur_ms = audio_clip_duration_ms + transition_padding_ms (200–400ms)`；② 静默上限——单镜 `freeze_tail_ms ≤ 500ms`、相邻镜边界 ≤ 800ms、整片占比 ≤ 10%；③ 强制重派生——TTS 完成 → **无条件**重跑 4.2 → 4.3 → 5.3（重写 index.html 的 `data-duration` 与子合成的 `data-start/data-duration`）。`narration: false` 时按 storyboard `duration_sec` 直走，`freeze_tail_ms = 0`。完整公式见 `references/timing_rules.md` §1。
- **最小可读时长（Minimum Readable Time）**：动效是为了"看懂"，不是为了"看见就消失"。任何带有可读语义的元素（文字、图表数值、关键节点、术语标签）从入场完成那一刻起必须稳定可读至少一段时间。最小停留下限：标题/金句 ≥ 2.0s；正文短文本 ≥ 1.5s；正文长文本 ≥ 2.5s；图表末态 ≥ 2.5s；代码行 ≥ 2.0s；流程节点 ≥ 1.2s；装饰性元素不受约束。GSAP 落地：` tl.from(el, { ...entry })` 之后必须有显式 `tl.set(el, {}, "+=<min_stay_ms / 1000>")` 占位，再接 `tl.to(el, { ...exit })`。完整表与 storyboard 字段绑定方式见 `references/timing_rules.md` §2。
- **每个 locale 独立时间轴（Per-locale Timeline）**：不同语言 TTS 时长差异极大（同一段中文 8 秒，英文常 11 秒，日语 9 秒，印尼语 14 秒）。任何一个 locale 的 `timeline.<locale>.json` / `captions.<locale>.json` / `final.<locale>.mp4` 都必须**独立**走完 Stage 4.2 → 4.3 → 5.1 → 4.2 → 4.3 → 5.3 六步，禁止用其他 locale 的时间轴近似。中文是 master_locale，最先定稿；其他 locale 的时间轴在 Pass 2 被触发时才生成。每 locale 在 `outputs/hyperframes/` 下独立维护一个 `index.<locale>.html` 入口（共享 `scenes/` 与 `styles/`）。
- **视觉源文本与语言无关化（Locale-Neutral Visuals）**：场景 HTML（`scenes/Sxx_*.html`）里**禁止**硬编码任何中文 / 英文 / 日韩印尼文案；所有出现在画面上的文字（标题、节点标签、按钮文字、对比项左右两列名、CTA 文案等）必须以 `data-i18n-key="<key>"` 标记，由构建脚本（`scripts/build-i18n.mjs`）在装配 `index.<locale>.html` 时把内容替换为 `outputs/i18n/<locale>.json` 中的对应字符串。换 locale 只换 i18n 字典 + 音轨 + 字体加载，不重画一遍。

**输出范式约束**：

- 视频默认 1920×1080、30fps、mp4（H.264）。HyperFrames 通过根元素 `data-width / data-height` 声明分辨率，通过 `--fps 30` CLI 参数声明帧率（也可在 `hyperframes.config.json` 中设默认值）。
- **默认带讲解音轨**：由 Agent 调用其自身可用的 TTS 工具，把每个场景的 `narration` 合成为 `outputs/hyperframes/assets/audio/<locale>/Sxx.{wav,mp3}`，再以 `<audio class="clip" data-start="..." data-duration="..." data-track-index="2" src="...">` 形式挂到根 composition。Skill 不绑定具体 TTS 引擎或 voice id——优先使用 Agent 自带能力，没有则回退到 Agent 可用的本地 / 云端 TTS。
- **默认带字幕**：字幕通过 `<div class="caption clip" data-start data-duration data-track-index="9">` 渲染为 HyperFrames clip 时间轴元素，源数据为 `outputs/script/captions.<locale>.json`，由 `scripts/build-i18n.mjs` 在 Stage 5.3 装配 `index.<locale>.html` 时注入；不输出 srt/ass 外挂字幕（如需上传平台另用一行脚本转 srt 即可）。
- **默认 draft 渲染模式（多语言场景下）**：当用户选了多个 locale 时，Skill 默认只为 master_locale（缺省 zh-CN）跑完整的 TTS + 渲染 → 出 `final.zh-CN.mp4` + 全套 zh-CN 字幕；其他 locale 在 Pass 1 仅产出 `narration.<locale>.md`（按 `## Sxx` 切分的纯译文）+ `i18n/<locale>.json`，供用户人工评审。**不输出**其他 locale 的 captions / srt / 音频 / mp4 / `index.<locale>.html`——这些都在用户确认中文版无误后由 Pass 2 按需触发（详见 Stage 7）。这样把昂贵的 TTS + 渲染压到最后，让翻译质检阶段只面对纯文本。
- **降级开关**：用户在 Stage 0 显式 `narration: false` 时，跳过 TTS、跳过字幕；仍保留 narration.md 文本作为留档。

## 适用场景

- 把技术博客 / RFC / 设计文档讲清楚（例如：「什么是 Raft」「LLM 的注意力机制是怎么算的」「我们的鉴权链路为什么这样设计」）。
- 把业务/战略文档转化为团队内部 5 分钟讲解视频（例如：「Q3 增长策略」「定价模型重构」）。
- 把白皮书/行业研报压缩为对外的概念短视频。
- 把规章制度/合规手册中"为什么这么规定"那部分概念讲透。
- 把上述视频翻译为多语言版本对外发布（默认支持 zh-CN / en-US / ja-JP / ko-KR / id-ID 五个 locale，可扩展）。
- **特别适合**：希望由 AI Agent 直接编写 HTML / CSS / GSAP（而非 React JSX）的工作流；希望复用 HyperFrames Catalog 现成 block（swiss-grid / nyt-graph / data-chart / shader-transitions / kinetic-captions 等）的项目。

## Skill 能力清单（Stage 0 必须完整告知用户）

> Stage 0 第一步，Agent **必须**打开 `references/capabilities.md` 并把 7 项能力清单原文（或同义改写）一次性铺给用户看，**不允许折叠或省略**。这是用户感知 Skill 价值的入口；用户不知道有什么选项，就无法做出好选择。

7 项能力一句话总览（详细展开见 `references/capabilities.md`）：

1. **9 套主题**：教育类 5（serious-science / minimal / storytelling / dark-tech / paper-academic）+ 商业类 4（product-launch / saas-clean / enterprise-blue / brand-vibrant）。每套主题映射为一组 CSS 变量（`outputs/hyperframes/styles/themes/<theme>.css`）。
2. **5 种叙事弧**：explainer / compare / evolution / decision / product。
3. **9 种视觉范式**：flow / architecture / stack / compare / code_walk / metaphor / chart / timeline / concept_card。每种范式提供一份可复制的 HTML 片段 + 配套 GSAP timeline 片段（见 `references/scene_library.md`）。
4. **多语言**：默认五选 zh-CN / en-US / ja-JP / ko-KR / id-ID（可扩展），走 Pass 1（master_locale 出 mp4 + 全 locale 译稿评审）+ Pass 2（自然语言触发其他 locale 渲染）。
5. **附加素材**：logo / 主色 / 用户图片 / 字体 / 背景音乐 / 音效。
6. **节奏 / 可读性硬规则**（自动生效）：Tight Timeline / Min Readable Time / Motion-First。
7. **降级开关**：`narration: false`（纯字幕版）/ 单 locale 模式。

> Agent 把以上 7 项告知用户后，进入 Stage 0 的 7 个必问（受众 / 时长 / 主题 / 弧 / 语言 / 素材 / 讲解音轨）。

## 输入

- **文档来源**：URL / Markdown / 纯文本 / PDF 提取后的文本。
- **目标受众**：决定语言风格与抽象层级（如：技术面试候选人 / CTO / 销售 / 普通用户）。Agent 必须主动询问，不要默认。
- **时长偏好**：默认目标 3–5 分钟；用户可指定 60s / 90s / 5min / 10min。
- **风格偏好（可选）**：从 9 套内置主题中选；详细色板与适用场景见 `references/visual_design.md` §主题选型。
- **语言版本（可选，默认仅 zh-CN）**：从 `zh-CN / en-US / ja-JP / ko-KR / id-ID` 中多选；可指定 `master_locale`（默认中文）。多语言细则见 `references/i18n_guidelines.md`。
- **附加素材（可选）**：Logo / 主色 / 片头片尾文案 / 用户提供的图片 / 字体 / 背景音乐 / 音效。

## 输出

- **概念图**：`outputs/concept_map.md`（Stage 2 产物，结构化的实体/关系/优先级；单语言，以 master_locale 写）。
- **叙事大纲与分镜脚本**：`outputs/storyboard.md`（Stage 3 产物，含每一镜的范式选择与时长；单语言，以 master_locale 写；屏幕文本仅以 i18n key 引用）。
- **屏幕文本字典（i18n）**：`outputs/i18n/<locale>.json`（每个 target_locale 一份；Pass 1 全部生成，给用户在评审译文时一并审查）。
- **旁白与字幕（按 locale 分文件）**：
  - `outputs/script/narration.<locale>.md`（每个 target_locale 一份；Pass 1 全部生成，给用户人工评审）
  - `outputs/script/timeline.<locale>.json`（讲解音轨 + 字幕共用的单一时间真值，含每个场景实测 `audio_clip_duration_ms`；**仅 master_locale 在 Pass 1 生成**，其他 locale 在 Pass 2 触发时生成）
  - `outputs/script/captions.<locale>.json`（由对应 timeline 派生；与 timeline 同步生成，**仅 master_locale 在 Pass 1 生成**，其他 locale 在 Pass 2 触发时生成）
  - 重要：Pass 1 **不**为非 master_locale 的语言生成 timeline / captions / srt——只有 narration.md 用于评审。
- **讲解音轨产物**：
  - `outputs/hyperframes/assets/audio/<locale>/Sxx.{wav,mp3}`：每个场景一段 TTS 音频（每 locale 单独一个子目录），文件名与 `scene_id` 一致；**仅 master_locale 在 Pass 1 合成**，其他 locale 在 Pass 2 触发时合成。
  - （可选）`outputs/script/narration.<locale>.wav`：按 timeline 拼接的主轨，便于二次配音替换。
- **HyperFrames 工程**：`outputs/hyperframes/`（每个 locale 一个 `index.<locale>.html` 入口，共享 `scenes/Sxx_*.html` 子合成 + `styles/` + `assets/`，详见 §outputs 目录结构）。
- **最终成片**：
  - `outputs/exports/final.<locale>.mp4`：Pass 1 仅出 master_locale；其他 locale 在 Pass 2 触发时出。
  - `outputs/exports/poster.<locale>.png`：同上。
- **可选**：分章节切片 mp4、`outputs/script/captions.<locale>.srt`（上传平台用，由 Pass 1/Pass 2 生成 captions 后一行脚本导出）。

## 内置资源

- **HyperFrames 工程骨架**：`assets/templates/hyperframes-template.html` —— 一个可直接复制启动的 HyperFrames composition 入口（含三轨示例：视频 / 旁白音频 / 字幕 clip）。
- **构建脚本骨架**：`assets/templates/build-i18n.mjs` —— 把 `outputs/i18n/<locale>.json` 注入 HTML 模板生成 `index.<locale>.html` 的最小脚本。
- **视觉范式库**：`references/scene_library.md` —— 9 类内置范式 + 每类的 props 协议、HTML 片段、GSAP timeline 片段。
- **概念图模板**：`assets/templates/concept_map.md`
- **分镜模板**：`assets/templates/storyboard.md`
- **目录结构示例**：`assets/templates/outputs_structure.md`
- **设计指引（按需读取）**：
  - `references/capabilities.md` —— Skill 7 项能力清单完整版（Stage 0 第一步铺给用户）。
  - `references/timing_rules.md` —— Tight Timeline / Min Readable Time / Motion-First 三大硬规则的子条公式与量化检查命令（Stage 4.2 / 5.1 / 6 必读）。
  - `references/faq.md` —— 常见排错问题（按关键词检索：字幕滞后 / 闪烁 / 溢出 / TTS / Pass 2 / Layout / GSAP seek …）。
  - `references/narrative_arcs.md` —— 5 种内置叙事弧的拆解。
  - `references/visual_design.md` —— 颜色/字体/留白/动效曲线指引、最小可读时长、Layout Before Animation。
  - `references/i18n_guidelines.md` —— 多语言（zh-CN / en-US / ja-JP / ko-KR / id-ID）的阅读速度系数、字体选型、TTS voice style、翻译风格、字幕换行规则。

> 当 SKILL.md 没有覆盖到某个具体决策（"该用流程图还是分层栈？"）时，Agent 必须打开 `references/scene_library.md` 与 `references/narrative_arcs.md` 阅读相关章节，再做选择。多语言相关决策必须打开 `references/i18n_guidelines.md`；节奏 / 可读性细则必须打开 `references/timing_rules.md`；用户报错时优先查 `references/faq.md`。

## 工具清单

- **必需**
  - **Node.js ≥ 22**（HyperFrames 官方要求；低于 22 不支持）
  - **FFmpeg**（HyperFrames 渲染管线需要）
  - **Chrome / Chromium**（HyperFrames 用无头 Chrome 做帧捕获；若系统已装 Chrome 则可用，否则 HyperFrames 会自动下载 chrome-headless-shell）
  - `hyperframes` CLI（`npx hyperframes init / preview / render`）
  - `gsap`（通过 CDN `<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js">` 引入；推荐固定到 `gsap@3.12+`）
- **HyperFrames Skills（强烈推荐）**
  - 在用户工作目录下运行 `npx skills add heygen-com/hyperframes`，让 Agent 学到 HyperFrames 的 compose-video / hyperframes-cli 等子 skill。本 Skill 是其上层"概念视频专用"工作流，与 HyperFrames 官方 skill 不冲突。
- **讲解音轨（默认）**
  - **TTS**：优先调用 Agent 自带的语音合成工具；本 Skill 不绑定具体引擎或 voice id。Agent 在 Stage 5 直接把每个场景的 `narration` 文本转成 `outputs/hyperframes/assets/audio/<locale>/Sxx.{wav,mp3}`。
  - 若 Agent 没有自带 TTS 能力，再回退到 Agent 可用的本地命令行工具或云 TTS API。
  - 时长校验：用 ffprobe 或 Node `music-metadata` 包读取实测时长，回写到 `timeline.<locale>.json`。
- **字幕（默认）**
  - 字幕作为 HyperFrames clip 元素直接渲染，源数据为 `outputs/script/captions.<locale>.json`。
  - 不依赖 srt/ass 外挂；如需上传 B 站 / YouTube 等平台，由 Stage 6 末尾 `captions.<locale>.json → captions.<locale>.srt` 一行脚本转换。
- **可选**
  - HyperFrames Catalog block：`npx hyperframes add data-chart` / `npx hyperframes add flash-through-white` 等，用于复用现成的图表 / 转场 / 社交 overlay。本 Skill 的 9 类范式默认自实现，但允许在 storyboard `paradigm_extension` 字段引用 Catalog block。
  - GSAP 付费插件（DrawSVG / MorphSVG）：仅当用户明确授权时使用；默认仅依赖 GSAP core + 免费插件。

不需要 Remotion、不需要 React、不需要 Playwright、不需要录屏。

## outputs 目录结构（建议）

```text
outputs/
  source.md
  skill_config.json
  concept_map.md          # Stage 2：概念/关系/优先级（单语言，master_locale）
  storyboard.md           # Stage 3：叙事弧 + 分镜（单语言，master_locale；屏幕文本只引用 i18n key）
  i18n/                   # Pass 1：所有 target_locale 的屏幕文本字典（标题、节点标签、CTA 等）
    zh-CN.json
    en-US.json
    ja-JP.json
    ko-KR.json
    id-ID.json
  script/
    narration.zh-CN.md    # Pass 1：master_locale 的旁白
    narration.en-US.md    # Pass 1：译文，仅供评审；不出 captions/audio
    narration.ja-JP.md
    narration.ko-KR.md
    narration.id-ID.md
    timeline.zh-CN.json   # Pass 1：master_locale 的时间真值（已 TTS 校准）
    captions.zh-CN.json   # Pass 1：master_locale 的字幕（终版）
    captions.zh-CN.srt    # Pass 1（可选）：上传平台用
    # —— 以下文件仅在 Pass 2 被触发的 locale 才产生 ——
    timeline.ja-JP.json
    captions.ja-JP.json
    captions.ja-JP.srt
    tts_errors.<locale>.md
  hyperframes/
    package.json
    hyperframes.config.json     # 默认 fps / 输出目录 / Chrome 路径覆盖
    index.zh-CN.html            # Pass 1：master_locale 的根 composition（由 build-i18n.mjs 装配）
    index.<locale>.html         # Pass 2 触发后产
    scripts/
      build-i18n.mjs            # 把 outputs/i18n/<locale>.json + captions.<locale>.json 注入 HTML 模板
      timeline-builder.mjs      # 根据 timeline.<locale>.json 生成根 timeline GSAP 片段
    scenes/                     # 每个 scene_id 一个 HTML 子合成（locale-neutral，全部用 data-i18n-key）
      S01_Hook.html
      S02_Pain.html
      S03_Define.html
      ...
    paradigms/                  # 9 类范式的可复用 HTML + GSAP 片段
      flow.html
      architecture.html
      stack.html
      compare.html
      code-walk.html
      metaphor.html
      chart.html
      timeline.html
      concept-card.html
    styles/
      base.css                  # reset / 全局排版 / clip 安全样式
      theme.css                 # 默认主题入口（@import 一个 themes/<theme>.css）
      themes/
        serious-science.css
        minimal.css
        storytelling.css
        dark-tech.css
        paper-academic.css
        product-launch.css
        saas-clean.css
        enterprise-blue.css
        brand-vibrant.css
      fonts.<locale>.css        # 每 locale 的字体加载（@font-face / @import）
    assets/
      logo.svg
      audio/
        zh-CN/Sxx.mp3           # Pass 1
        ja-JP/Sxx.mp3           # Pass 2 触发后才出现
      images/
      fonts/
      bgm/
      sfx/
  exports/
    final.zh-CN.mp4
    final.ja-JP.mp4             # Pass 2 触发后产
    poster.zh-CN.png
```

## 多阶段 SOP

### Stage 0：能力告知 + 环境与意图确认

- **目标**：让用户**完整知道** Skill 的能力边界，再让其作出关键选择；同时确认 Node + HyperFrames + FFmpeg 依赖可用。
- **执行要点**：
  1. **第一步：把"Skill 能力清单"完整告知用户**——Agent 必须打开 `references/capabilities.md` 并把 7 项原文（或同义改写）一次性铺给用户，**不允许折叠或省略**。
  2. **第二步：环境检查**
     - 检查 Node 版本：`node -v`（**必须 ≥ 22**；< 22 直接报错并提示用户升级，不要尝试用 nvm 静默切换）。
     - 检查 FFmpeg：`ffmpeg -version`；缺失则提示 `brew install ffmpeg` / `apt install ffmpeg` / `winget install ...`。
     - 若 `outputs/hyperframes/` 不存在，初始化：
       ```bash
       cd outputs && npx hyperframes init hyperframes --template blank --no-interactive
       cd hyperframes && npm i  # hyperframes init 会自动写好 package.json，npm i 拉依赖
       ```
       同时给用户跑一次 `npx skills add heygen-com/hyperframes`（推荐，但非必须；此 skill 帮助 Agent 学到框架本身的最佳实践）。
  3. **第三步：必问用户 7 件事**（缺一不可；多语言相关可一次性提问，不要分多轮）：
     - **Q1 目标受众**：技术 / 业务 / 销售 / C 端用户 / 投资人……决定语言风格与抽象层级。
     - **Q2 视频时长目标**：默认 3–5 分钟；可选 60s / 90s / 5min / 10min。
     - **Q3 主题（theme）**：从 9 套主题中选一套（教育类 5 + 商业类 4）。Agent 主动给出推荐：根据 Q1/Q2 的回答+文档调性建议 1 个首选 + 1 个备选，让用户拍板或换。
     - **Q4 叙事弧（narrative_arc）**：从 5 种弧中选；Agent 同样给出推荐。`product` 弧必须搭配商业类主题，Agent 在用户选择冲突时主动提示。
     - **Q5 语言版本**：
       - `target_locales`：从 `zh-CN / en-US / ja-JP / ko-KR / id-ID` 中多选；**默认仅 `["zh-CN"]`**，但若用户在前面提到"国际化 / 海外发布 / 多语言" 等线索，Agent 主动建议加上其他 locale。
       - `master_locale`：默认 `zh-CN`；若文档原文不是中文且用户不要求改写，建议把 master_locale 设为文档原文语言。
       - 每个 target_locale 的 `voice_per_locale` 描述（自然语言，如 `ja-JP: 自然女声、丁寧体です・ます調、中速`）；Agent 不绑定具体引擎或 voice id，只把这条描述作为提示词喂给自带 TTS。
     - **Q6 附加素材**：是否提供 logo / 主色 / 用户图片 / 字体 / 背景音乐 / 音效？让用户分别上传或确认"无"。
     - **Q7 讲解音轨与字幕偏好**（默认 `narration: true`）：
       - 是否要讲解音轨？默认要。**不要**单独问"要不要字幕"——字幕是音轨的副产品。
       - 讲解风格（master_locale）：默认中性、中速、科普口播感；可覆盖。
       - **降级开关**：用户明确说"不要任何音轨和字幕"，记录 `narration: false`，跳过 TTS 与字幕层。
  4. **第四步：明确"draft 默认渲染策略"**——Agent 必须向用户确认：
     - 当 `target_locales.length > 1` 时，本次 Pass 1 只渲染 `master_locale` 的完整成片（含 TTS、captions、mp4）；其他 locale **只产 narration.<locale>.md 译文 + i18n/<locale>.json**供评审。
     - 用户对中文版（master_locale）确认无误后，再用一句"渲染日语版" / "渲染日语 + 印尼语"触发 Pass 2，单 / 多 locale 都支持。
     - Agent 必须在 Stage 0 末尾打印这句话给用户："本次将先生成 master_locale 的视频与所有目标语言的译文，等你确认后再用自然语言（如『渲染日语版』）触发其他语言的 TTS 与渲染。"
  5. **第五步：把以上回答整理成 `outputs/skill_config.json`**（结构化记录用户选择）：
     ```json
     {
       "engine": "hyperframes",
       "engine_version": "^0.6.0",
       "audience": "...",
       "duration_target_sec": 240,
       "fps": 30,
       "resolution": { "width": 1920, "height": 1080 },
       "theme": "saas-clean",
       "narrative_arc": "explainer",
       "target_locales": ["zh-CN", "en-US", "ja-JP"],
       "master_locale": "zh-CN",
       "voice_per_locale": {
         "zh-CN": "中性女声、中速、科普口播感",
         "en-US": "Neutral female voice, conversational, mid-pace",
         "ja-JP": "自然な女性ボイス、です・ます調、中速"
       },
       "narration": true,
       "render_mode": "draft",
       "assets": {
         "logo": "assets/logo.svg",
         "brand_color": "#2563EB",
         "images": ["assets/images/screenshot1.png"],
         "fonts": [],
         "bgm": null,
         "sfx": []
       }
     }
     ```

### Stage 1：文档摄入与去噪 + 原文语言检测

- **目标**：把 URL / Markdown / 纯文本统一为单一 markdown 字符串，剔除与"概念解释"无关的部分，并明确"原文语言"与 `master_locale` 是否一致。
- **执行要点**：
  1. URL 输入：通过文本/网页读取能力提取正文，丢弃导航、推荐、评论。
  2. **明确切除**：版权页、参考文献、修订记录、常规免责声明、与本视频主题无关的章节。
  3. 把切割后的"纯概念正文"另存为 `outputs/source.md`，作为下游所有阶段的唯一事实源。
  4. **原文语言检测**：识别 `outputs/source.md` 的主导语言（`source_lang`，BCP-47 形如 `zh-CN / en-US / ja-JP / ko-KR / id-ID`），写入 `outputs/skill_config.json.source_lang`。
     - 若 `source_lang === master_locale`：Stage 2/3 直接用原文语言写概念图与分镜。
     - 若 `source_lang !== master_locale`：在 Stage 2 抽实体名/定义时**先在心里翻译再下笔**，concept_map.md 与 storyboard.md 全程以 `master_locale` 撰写。
     - 若 `source_lang` 与所有 `target_locales` 都不一致：保持 master_locale 撰写，原文不入分镜。
  5. **不**在本阶段做翻译；`source.md` 永远保留原文，避免反复翻译造成语义漂移。

### Stage 2：概念图抽取（核心）

- **目标**：把文档解构为「实体 + 关系 + 优先级」的结构化中间产物。这一步质量直接决定视频质量。
- **输入**：`outputs/source.md`、`outputs/skill_config.json`（用 `master_locale` 决定撰写语言）。
- **输出**：`outputs/concept_map.md`，模板见 `assets/templates/concept_map.md`。**单语言**——只以 `master_locale` 撰写一份。
- **执行要点**：
  1. 抽出**核心实体**（concept）：每个实体一个短名 + 一句 ≤ 30 字的定义。
  2. 抽出**关系**（relation）：包含、组成、依赖、对比、因果、演化、并列、否定。
  3. 抽出**对比/分歧**：作者明确对比的两个或多个对象（"A vs B"），标注差异维度。
  4. 抽出**类比候选**：文档里出现的隐喻或可借用的日常事物。
  5. 给每个实体打**优先级**（P0/P1/P2）：P0 必须出镜，P1 视时长决定，P2 默认裁掉。
  6. 输出**单句中心思想**（central thesis）：用 master_locale 写。
  7. **i18n 友好性自检**：每个 P0/P1 实体的"短名"是否在 5 种 locale 里都能找到自然、不冗长的对译？

> **质量自检**：如果你发现自己抽不出"对比 / 因果 / 演化"，多半意味着读得不够细。回到 source.md 再读一遍。

### Stage 3：叙事弧选择 + 分镜（核心）

- **目标**：把概念图组织成有戏剧性的镜头序列，并给每一镜匹配一个内置视觉范式；同时为每一镜枚举所有"出现在画面上的文字"作为 i18n key。
- **输入**：`outputs/concept_map.md`、`outputs/skill_config.json`。
- **输出**：`outputs/storyboard.md`，模板见 `assets/templates/storyboard.md`。**单语言**——所有自然语言文本字段以 `master_locale` 撰写一份；屏幕文本以 i18n key 引用，不写自然语言。
- **执行要点**：
  1. **选叙事弧**（必读 `references/narrative_arcs.md`）：单一概念深挖 → `explainer`；多方案对比 → `compare`；版本演进 → `evolution`；选型决策 → `decision`；产品介绍 → `product`（必须搭配商业类主题）。
  2. **分镜**：把叙事弧的每一节进一步拆成 1–N 个镜头。每一镜必须包含：
     - `scene_id`（S01、S02…）
     - `goal`（一句话）
     - `paradigm`（必须从 `scene_library.md` 列出的范式中选）
     - `props`（喂给该范式的结构化数据）
     - `narration`（旁白文本）
     - `duration_sec`（预估，Stage 4 会校对）
     - `transition_in`（fade / slide-left / wipe / cut，与 `references/visual_design.md` 一致；HyperFrames 中实现为根 timeline 的 `gsap.fromTo` 段或 Catalog `shader-transitions` block）
  3. **范式选择启发式**（必读 `references/scene_library.md`）：步骤/流水线 → `flow`；系统组件关系 → `architecture`；协议栈/层次 → `stack`；A vs B → `compare`；代码 → `code_walk`；生活类比 → `metaphor`；数据 → `chart`；按版本演进 → `timeline`；金句/锚点 → `concept_card`。
  4. **节奏校验**：合计 `duration_sec` 与用户目标时长偏差需 ≤ ±10%。
  5. **避免反模式**：整段念稿、单镜 ≥ 12s、同范式 ≥ 4 镜连用、关键术语首次无视觉强调、画面 ≥ 1.5s 完全静止、整镜只有 fade-in 一个动效。
  6. **动效编排（每镜必填）**：每一镜在 storyboard 中必须填 `motion` 字段（`entry / idle / emphasis / exit`），从 `references/visual_design.md` §动效资产库挑选——每条都对应一个具名 GSAP tween 模板（如 `entry: fade-up` 对应 `tl.from(el, { y: 40, opacity: 0, duration: 0.6, ease: "power2.out" })`）。
  7. **关键元素最小可读时长（每镜必填）**：`key_elements[]`，每条含 `id / kind / min_stay_ms / bind_caption_id`。
  8. **屏幕文本 i18n key 列表（每镜必填）**：`screen_text_keys[]`，每条含 `key / master_text / kind / max_chars_per_locale`。
     - **强制**：场景 HTML（`scenes/Sxx_*.html`）的所有可见文本必须以 `data-i18n-key="<key>"` 标记的占位元素呈现；storyboard `props` 字段中的文本 props 改为 `text_key` 而非裸文本。这是 Locale-Neutral Visuals 原则的强制落地点。
  9. **跨 locale 时长浮动预期**：±10% 节奏校验只针对 master_locale；其他 locale 由于阅读速度差异（en 比 zh 慢约 1.4×、id 慢约 1.6×、ja 略快、ko 略慢），最终成片时长可能在 master ±20% 区间内浮动。

### Stage 4：旁白、屏幕文本字典、时间轴与字幕（核心）

- **目标**：把分镜里的 narration 与 `screen_text_keys` 整合为完整旁白脚本与屏幕文本字典；为 master_locale 构建"讲解音轨 + 字幕"共用的单一时间真值。**非 master_locale 的 timeline / captions 不在 Pass 1 生成**。
- **输出**（按 Pass 区分）：
  - **Pass 1 必出**：所有 `narration.<locale>.md` + 所有 `i18n/<locale>.json` + 仅 master_locale 的 `timeline.<master_locale>.json`、`captions.<master_locale>.json`。
  - **Pass 1 不出**：非 master 的 timeline / captions / 音频 / mp4。
- **执行要点**：

  **4.1.a 抽取 master_locale 旁白与屏幕文本字典**（narration: true 时必做）
  - **旁白 `narration.<master_locale>.md`**：按 `scene_id` 排版，每段以 `## Sxx` 开头，下面是纯文本（**不含 Markdown 列表/强调**，TTS 友好）。
  - **屏幕文本字典 `i18n/<master_locale>.json`**：把 storyboard 里所有 `screen_text_keys[].master_text` 抽出，扁平 JSON。
  - **审查**：master_locale 字典写完后逐 key 检查长度是否超过 `max_chars_per_locale` 限制；超长则改 storyboard 文案或放宽版面。

  **4.1.b 翻译至其他 target_locales**（仅当 `target_locales.length > 1` 时执行）
  - **必读**：`references/i18n_guidelines.md`。
  - **逐 locale 产出**：`narration.<locale>.md` + `i18n/<locale>.json`。
  - **强制**：JSON key 严格与 master 字典一致；遵守 `max_chars_per_locale` 长度限制；`kind: "brand"` 类通常保留原文不译。
  - **Pass 1 默认评审窗口**：本步产物完成后，Agent 必须明确告诉用户"已生成以下文件供评审：`narration.<locale>.md` ×N + `i18n/<locale>.json` ×N。请逐文件 review；确认无误后回复『渲染日语版』或『渲染日语 + 印尼语』触发 Pass 2。"
  - **不允许在 Pass 1 为非 master_locale 输出 preview srt / preview captions**。

  **4.1.c `narration: false` 情形**
  - 跳过整个 4.1.a 旁白部分；仍需生成 `i18n/<master_locale>.json`；其他 locale 在 Pass 2 触发时再翻译。

  **4.2 计算 master_locale 时间轴 `timeline.<master_locale>.json`（两轮：估算骨架 → 音频回写）**

  本阶段会被跑**两次**，**仅针对 master_locale**：
  - **第一次（estimate-only，TTS 之前）**：仅用文本估算朗读时长（按阅读速度系数）做骨架，写入 `timeline.<master_locale>.json`，留 `audio_clip_duration_ms = null`。
  - **第二次（audio-led，TTS 之后由 Stage 5.1 触发）**：用实测 `audio_clip_duration_ms` 重算每个场景的 `final_dur_ms`。

  **时长公式（必须严格按此实现）**：

  ```
  # 估算骨架（第一次）：
  est_dur_ms[i]   = max(storyboard.duration_sec[i] * 1000, est_narration_ms[i])
  final_dur_ms[i] = est_dur_ms[i]
  freeze_tail_ms[i] = 0

  # 音频回写（第二次，narration: true 时）：
  transition_padding_ms[i] = clamp(audio_clip_duration_ms[i] * 0.05, 200, 400)
  final_dur_ms[i] = audio_clip_duration_ms[i] + transition_padding_ms[i]
  freeze_tail_ms[i] = max(0, final_dur_ms[i] - audio_clip_duration_ms[i])
  assert freeze_tail_ms[i] <= 500, "违反 Tight Timeline 静默上限"
  ```

  - 累加各镜 `final_dur_ms`，生成每场景的 `from_sec / to_sec`（保留 3 位小数；fps 由 `skill_config.json.fps` 决定，默认 30）。
  - **HyperFrames 与帧 vs 秒**：HyperFrames 的 `data-start / data-duration` 属性接受秒（小数）作为基本单位，渲染器内部按 `frame = floor(time * fps)` 离散化。所以 timeline.json 用 `from_sec / to_sec`（秒，浮点），不再像 Remotion 版那样用整数帧。
  - 写入 `outputs/script/timeline.<master_locale>.json`，结构：
    ```json
    {
      "schema_version": 2,
      "engine": "hyperframes",
      "fps": 30,
      "locale": "zh-CN",
      "total_sec": 180.000,
      "tight_timeline": {
        "transition_padding_ms_default": 300,
        "freeze_tail_ms_max": 500,
        "inter_scene_silence_ms_max": 800,
        "total_silence_ratio_max": 0.10
      },
      "scenes": [
        {
          "scene_id": "S01",
          "paradigm": "concept_card",
          "from_sec": 0.000,
          "to_sec": 3.000,
          "narration": "...",
          "audio_clip": "assets/audio/zh-CN/S01.mp3",
          "audio_clip_duration_ms": null,
          "transition_padding_ms": null,
          "freeze_tail_ms": 0,
          "hold_visual_after_audio_ms": 0
        }
      ]
    }
    ```

  **4.3 派生 master_locale 字幕 `captions.<master_locale>.json`**（**严格从 timeline 派生，不独立估时**）
  - 每个场景至少一条 caption；`from_sec / to_sec / text` 必须直接拷贝自 `timeline.<master_locale>.json.scenes[]` 的同名字段。
  - 对超过该 locale 的"单行字符上限"的 narration，在该场景区间内按句号 / 逗号切成多条子 caption。
  - 写入 `outputs/script/captions.<master_locale>.json`，结构：
    ```json
    {
      "fps": 30,
      "engine": "hyperframes",
      "locale": "zh-CN",
      "items": [
        { "scene_id": "S01", "from_sec": 0.000, "to_sec": 2.000, "text": "..." },
        { "scene_id": "S01", "from_sec": 2.000, "to_sec": 3.000, "text": "..." }
      ]
    }
    ```
  - **关键约束**：Stage 5.1 TTS 合成完成、回写 `audio_clip_duration_ms` 后，必须**重新跑一次 4.2 + 4.3**。

### Stage 5：HyperFrames 工程生成（核心）

- **目标**：把 `storyboard.md` + `timeline.<locale>.json` + `i18n/<locale>.json` 物化为可渲染的 HyperFrames composition；先合成 master_locale 的讲解音轨，再装配视频/音频/字幕三轨。其他 locale 的 TTS + 装配走 Stage 7 的 Pass 2 流程。
- **本 Stage 仅处理 master_locale**（Pass 1）；其他 locale 在 Stage 7 Pass 2 触发时复用 5.1 → 4.2 → 4.3 → 5.3 流程，5.2 工程骨架只装配一次（多 locale 共用同一份 `scenes/*.html` + `paradigms/*.html` + `styles/`，仅 i18n 字典 / 字体 / 音频 / 字幕不同）。
- **执行要点**：

  **5.1 master_locale TTS 合成讲解音轨 + 强制时间轴回写**（narration: true 时必做，先于场景装配）
  - **默认调用 Agent 自带的 TTS 工具**：把 `narration.<master_locale>.md` 中每个场景的文本作为输入，落盘到 `outputs/hyperframes/assets/audio/<master_locale>/Sxx.{wav,mp3}`，文件名与 `scene_id` 一致。
  - **不要**在 Skill 这一层硬编码引擎、voice id 或命令行参数。
  - **TTS 参数取向（防长停顿）**：默认追加"语速正常偏快、句间停顿自然且紧凑、不要过度断句"。
  - **音频后处理（必做）**：用 ffmpeg silenceremove 裁掉每段音频首尾静默（阈值 -40dBFS、保留 ≤ 80ms 呼吸感）。
    ```bash
    ffmpeg -y -i Sxx.raw.wav -af "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse" Sxx.wav
    ```
  - **强制回写时间轴 + 重派生 captions（无条件）**：
    1. 用 `ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 Sxx.mp3` 读取实测时长（毫秒），写入 `timeline.<master_locale>.json.scenes[i].audio_clip_duration_ms`。
    2. **无条件**重跑 Stage 4.2 的"音频回写"分支。
    3. **无条件**重跑 Stage 4.3。
    4. 校验静默上限：任意 `freeze_tail_ms[i] > 500ms` 或 `Σ freeze_tail_ms > 0.1 * total_sec * 1000` → 报错并指引重写 narration 或缩短 storyboard 估时。
  - 失败回退：单段 TTS 失败时记录在 `outputs/script/tts_errors.<master_locale>.md`，并把该场景降级为静音字幕（`audio_clip = null`，`audio_clip_duration_ms = est_narration_ms[i]`，`freeze_tail_ms = 0`，但 caption 仍渲染）。

  **5.2 复制工程骨架并实例化场景（locale-neutral）**
  - 复制 `assets/templates/hyperframes-template.html` 为 `outputs/hyperframes/index.template.html`（带占位符的"主模板"，不直接渲染）。
  - 复制 `assets/templates/build-i18n.mjs` 为 `outputs/hyperframes/scripts/build-i18n.mjs`。
  - 在 `outputs/hyperframes/scenes/` 下为 storyboard 的每个 scene 生成 `Sxx_<paradigm>.html`：调用 `references/scene_library.md` 中对应范式的 HTML+GSAP 片段，套上**根容器** `<div class="scene" id="<scene_id>">…</div>`。
  - **Locale-Neutral Visuals 落地**：所有可见文本节点必须以 `data-i18n-key="<key>"` 标记空 span / div，构建脚本会把 `textContent` 替换为 i18n 字典对应字符串。**禁止**在 scene HTML 里硬编码任何中 / 英 / 日 / 韩 / 印尼字面量字符串（除调试 console / 数学符号 / SI 单位外）。
  - **GSAP 时间线注册约定**：每个 scene HTML 内部用 `<script>...</script>` 注册一个**子 timeline**：
    ```html
    <script>
      (function () {
        const scope = document.querySelector('#S03');
        const tl = gsap.timeline({ paused: true });
        tl.from(scope.querySelector('[data-role="title"]'),
                { opacity: 0, y: 40, duration: 0.6, ease: "power2.out" });
        // ... 更多 entry / idle / emphasis / exit
        window.__timelines = window.__timelines || {};
        window.__timelines["S03"] = tl;  // 用 scene_id 作为 key
      })();
    </script>
    ```
    根 composition 的 timeline 会按 scene 的 `from_sec` 把每个子 timeline 拼接到主轴。
  - **动效字典**：`motion.entry / idle / emphasis / exit` 的具名预设到 GSAP tween 的映射，集中在 `references/visual_design.md` §动效资产库——例如 `entry: fade-up` ↔ `gsap.from(el, { y: 40, opacity: 0, duration: 0.6, ease: "power2.out" })`，scene 代码不允许用预设名以外的 ad-hoc tween。

  **5.3 装配 master_locale 的根 composition `index.<locale>.html`**
  - 由 `scripts/build-i18n.mjs` 接收 `--locale=<locale>` 参数自动生成；其逻辑：
    1. 读 `outputs/script/timeline.<locale>.json` 确定每个 scene 的 `from_sec / to_sec` 与 `total_sec`。
    2. 读 `outputs/i18n/<locale>.json` 与 `outputs/script/captions.<locale>.json`。
    3. 从 `index.template.html` 拷贝模板，替换：
       - 根 `<div data-composition-id="main" data-width="1920" data-height="1080" data-duration="<total_sec>">`；
       - 为每个 scene 生成 `<div class="clip scene-host" data-start="<from_sec>" data-duration="<dur_sec>" data-track-index="0" data-include="scenes/Sxx_<paradigm>.html">`；
       - 为每个 scene 生成 `<audio class="clip" data-start data-duration data-track-index="2" src="assets/audio/<locale>/Sxx.mp3" data-volume="1.0">`；
       - 为每条 caption 生成 `<div class="caption clip" data-start data-duration data-track-index="9" data-i18n-key="...">` 占位（`data-i18n-key` 用 `caption.<scene_id>.<idx>` 派生 key 直接 inject 文本到 HTML 中，无需 i18n 字典——captions 已是 locale 特有产物）；
       - 注入 i18n 字典：扫描所有 `data-i18n-key="<key>"` 节点，把 `textContent` 替换为 `i18n[<key>]`；
       - 注入字体加载：`<link rel="stylesheet" href="styles/fonts.<locale>.css">`；
       - 注入主题：`<link rel="stylesheet" href="styles/themes/<theme>.css">`。
    4. 在根 `<script>` 中拼接根 timeline：依次 `tl.add(window.__timelines["S01"], <S01.from_sec>)` ... 并将根 timeline 注册到 `window.__timelines["main"]`。
    5. 写入 `outputs/hyperframes/index.<locale>.html`。
  - **Per-locale Timeline 原则**：本步骤仅生成 master_locale 的 `index.<master_locale>.html`；其他 locale 的根 HTML 在 Pass 2 触发时再独立生成。

  **5.4 校验**（仅校验 master_locale composition）
  - `cd outputs/hyperframes && npx hyperframes lint index.<master_locale>.html` 应能通过；任何报错必须修复后再进入 Stage 6。HyperFrames lint 会检查：clip 时间是否落在 composition 范围内、`data-track-index` 是否冲突、必需 attribute 是否齐全。
  - `npx hyperframes preview index.<master_locale>.html`（启动本地预览服务器，可在浏览器中实时查看；通过则关闭）。
  - **i18n 完整性自检**：扫描 `scenes/*.html`，匹配所有 `data-i18n-key="<key>"` 节点，与 `i18n/<master_locale>.json` 的 key 集做集合差——双向无遗漏方算通过。

### Stage 6：渲染与交付（Pass 1：仅 master_locale）

- **目标**：渲染 master_locale 的 mp4（含讲解音轨与字幕）+ 封面图，整理 Pass 1 交付清单，并明确"接下来用户该如何触发 Pass 2"。
- **执行要点**：
  1. 渲染：
     ```bash
     cd outputs/hyperframes && npx hyperframes render index.<master_locale>.html \
       --output ../exports/final.<master_locale>.mp4 --fps 30
     ```
  2. 抽封面：
     ```bash
     npx hyperframes still index.<master_locale>.html \
       --output ../exports/poster.<master_locale>.png --time 2.0
     ```
     （HyperFrames `still` 接受 `--time <sec>` 或 `--frame <n>`，二选一即可）
  3. **Pass 1 自检清单（仅 master_locale 成片相关）**：
     - [ ] 时长与目标偏差 ≤ ±10%
     - [ ] 文字无溢出（preview 时浏览器 DevTools 检查 `scrollHeight > clientHeight`；超长按 Stage 4 规则换行）
     - [ ] 颜色对比度 ≥ 4.5:1
     - [ ] 关键术语首次出现都有 `concept_card` 或高亮强调
     - [ ] 没有"念稿"镜头（连续 ≥ 8 秒静态文字）
     - [ ] **动效抽帧检查**：`npx hyperframes still ... --time <s>` 抽 3 帧（开始 + 中段 + 结尾）做像素 diff，任意两帧像素差 < 1% 即视为"伪静止"
     - [ ] 每个 `duration_sec ≥ 4` 的镜头都能在中段帧观察到 idle 动效
     - [ ] 每个 `emphasis.trigger_keywords` 触发时刻能看到 scale/glow/underline 微动
     - [ ] **抽帧检查音画同步**：开头 / 中间任意 / 结尾三个时间点，画面、字幕、讲解语音三者一致；字幕与同一时刻语音内容**逐字对应**
     - [ ] **静默量化检查（Tight Timeline）**：单镜 `freeze_tail_ms ≤ 500ms`；相邻镜边界静默 ≤ 800ms；整片静默占比 ≤ 10%（用 ffmpeg `silencedetect=n=-35dB:d=0.4` 扫描）
     - [ ] **字幕滞后量化检查**：随机抽 3 个 caption 片段做 STT 反查，偏移 > 200ms 即失败
     - [ ] **最小可读时长检查（Min Readable Time）**：抽查 storyboard `key_elements`，确认其在成片中的"入场完成 → 退场开始"区间满足 min_stay_ms 硬规则
     - [ ] 字幕不遮挡关键 UI（默认贴底 + 安全边距 80px）
     - [ ] 讲解音量峰值不爆表（默认归一化到 -3dBFS）
  4. **i18n 译文交付清单（必出，独立于成片自检）**：
     - [ ] `outputs/i18n/<locale>.json` 对每个 `target_locale` 都存在，且 key 集与 master 完全一致
     - [ ] `outputs/script/narration.<locale>.md` 对每个 `target_locale` 都存在，每段 `## Sxx` 与 storyboard 场景一一对应
     - [ ] 所有非 master 译文文件顶部 `<!-- review-status: pending -->` 标记完整
     - [ ] **不应**出现非 master 的 `timeline.<locale>.json` / `captions.<locale>.json` / `audio/<locale>/` / `final.<locale>.mp4` / `index.<locale>.html`
  5. **可选：导出 master_locale SRT**：把 `captions.<master_locale>.json` 用一行脚本转 `outputs/script/captions.<master_locale>.srt`。
  6. 输出本次落盘的所有文件路径清单给用户，并**主动打印 Pass 2 触发说明**（原样照抄）：
     > 已完成 Pass 1：master_locale (`<master_locale>`) 的成片与所有 target_locale 的译文已生成。请逐文件评审 `outputs/script/narration.<locale>.md` 与 `outputs/i18n/<locale>.json`。确认无误后回复任一形式触发 Pass 2：
     > - 单 locale：「渲染日语版」「render ja-JP」「ja-JP go」
     > - 多 locale：「渲染日语和印尼语」「render ja-JP, id-ID」
     > - 全部：「渲染所有剩余语言」「render all」

### Stage 7：Pass 2 单 / 多 locale 渲染 + 迭代

> Stage 7 包含两条独立路径：**Pass 2（其他 locale 渲染）** 与 **storyboard 迭代**。两者可以叠加。

#### 7.1 Pass 2：其他 locale 的 TTS + 时间轴 + 渲染（按用户自然语言触发）

- **目标**：用户对 master_locale 成片 + 各语言译文评审无误后，按用户自然语言指令把指定 locale 的视频渲染出来。
- **触发方式**：用户在对话中说出包含语言名 / locale code 的指令。Agent 必须解析出 `target_pass2_locales: string[]`，并验证每个 locale 都在 `skill_config.json.target_locales` 中且 ≠ master_locale。
- **执行步骤（对每个 `locale ∈ target_pass2_locales` 并发或串行执行）**：
  1. **校验译文 review 状态**：检查 `outputs/script/narration.<locale>.md` 与 `outputs/i18n/<locale>.json` 顶部是否已被用户改为 `confirmed`。
  2. **跑 Stage 4.2（仅本 locale，估算骨架版）**：用本 locale 的阅读速度系数估算 `est_narration_ms[i]`，写入 `outputs/script/timeline.<locale>.json`。
  3. **跑 Stage 5.1（仅本 locale）**：调用 Agent 自带 TTS，落盘到 `outputs/hyperframes/assets/audio/<locale>/Sxx.{wav,mp3}`；ffmpeg silenceremove；ffprobe 读时长回写。
  4. **跑 Stage 4.2（音频回写）**：按公式重算，校验静默上限。
  5. **跑 Stage 4.3（仅本 locale）**：派生 `captions.<locale>.json`，按本 locale 的字幕换行规则切子 caption。
  6. **跑 Stage 5.3（仅本 locale 装配）**：运行 `node scripts/build-i18n.mjs --locale=<locale>` 生成 `outputs/hyperframes/index.<locale>.html`——共用同一份 `scenes/*.html` 与 `paradigms/*.html`。
  7. **渲染**：
     ```bash
     npx hyperframes render index.<locale>.html --output ../exports/final.<locale>.mp4 --fps 30
     ```
  8. **抽封面**：`npx hyperframes still index.<locale>.html --output ../exports/poster.<locale>.png --time 2.0`。
  9. **Pass 2 自检（每 locale 独立跑一次）**：与 Stage 6 §3 自检清单相同，但全部针对当前 `<locale>` 的 final mp4；尤其关注：
     - [ ] 字幕滞后量化检查（用本 locale 的 STT 能力反查）
     - [ ] 静默量化检查
     - [ ] **文字溢出检查**（**这一项在非 master locale 极易翻车**：英文 / 印尼语字符串通常比中文长 1.4–1.8×）。HyperFrames 中检查方式：用 `npx hyperframes still index.<locale>.html --time <s>` 抽出几个 hero frame，肉眼或 OCR 比对是否截断；或在 preview 阶段开 DevTools 检查 `scrollWidth > clientWidth`。
  10. **可选：导出 SRT**。
  11. **失败处理**：任一步失败时记录到 `outputs/script/tts_errors.<locale>.md`，跳过该 locale 不阻塞其他 locale 的并发执行。
- **多 locale 触发的并发上限**：默认串行；用户明确说"并行"且 Agent 自带 TTS 支持并发时可放开，但 HyperFrames render 仍建议串行（headless Chrome + FFmpeg 单进程已吃满 CPU）。
- **结果汇总**：所有 locale 跑完后，输出一份 markdown 表给用户。

#### 7.2 storyboard 迭代

用户看完成片后如果要求修改文案 / 分镜 / 动效：
- **优先修改 storyboard.md**，然后回到 Stage 4 → 5 → 6 重跑（master_locale）；如果改动影响到 `screen_text_keys` 的 master_text，必须同步更新 `i18n/<master_locale>.json`，并把所有非 master locale 的 `i18n/<locale>.json` 顶部 `review-status` 标记重置为 `pending`。
- **不要直接改 `index.<locale>.html`**——它是 `build-i18n.mjs` 的产物，会被覆盖；要改根 composition 请改 `index.template.html`。
- **不要直接改 `scenes/*.html` 而绕过 storyboard**，否则下次迭代会失同步。
- **不要直接改 captions.<master_locale>.json**——它是 timeline 的派生物，重跑 4.3 就会被覆盖。

## 常见问题（FAQ 速查）

> 完整 FAQ 见 `references/faq.md`。这里只保留 4 条最高频问题。

**Q: 字幕和讲解语音对不上 / 字幕略慢于语音 + 场景边界长停顿（Tight Timeline 失效）？**
A: 90% 是因为没遵守"先音轨、后字幕"，或者 TTS 音频首尾有未裁的静默。修复路径：Stage 5.1（`ffmpeg silenceremove` 裁首尾静默 → 用 `ffprobe` 回写 `audio_clip_duration_ms`）→ **无条件**重跑 Stage 4.2 → **无条件**重跑 Stage 4.3 → Stage 5.3（重跑 `build-i18n.mjs`）→ Stage 6（`ffmpeg silencedetect=n=-35dB:d=0.4` 量化检查）。

**Q: 动画 / 文字 / 图表闪烁太快，还没看清就没了（Min Readable Time 失效）？**
A: 通常是 GSAP timeline 没显式 `tl.set` 或 `tl.to(..., "+=<dur>")` 占位最小停留。三步排查：① storyboard 每个 `key_elements[].min_stay_ms` 是否符合下限；② `typewriter` / `number-tick` 必须按内容长度自适应；③ `staggered` 子元素间隔 100–220ms。详见 `references/timing_rules.md` §2。

**Q: 视频看起来"很 PPT、很死气"（Motion-First 失效）？**
A: 99% 是动效不够。打开 storyboard.md 检查每一镜的 `motion.entry / idle / emphasis / exit`——任一为空说明编排时偷懒。优先级修复：① 对 `duration_sec ≥ 4` 的镜头补 idle（粒子飘动 / 光晕呼吸 / 箭头流动 / 镜头微推）；② 对 narration 关键词加 emphasis；③ 转场不要全 cut。校验：Stage 6 自检的"动效抽帧检查"。

**Q: HyperFrames 渲染时报 "GSAP timeline not found" / 画面全黑？**
A: 几乎都是 GSAP 时间线没正确注册到 `window.__timelines["main"]`。检查：① 每个 scene 的 `<script>` 是否把 sub-timeline 注册到 `window.__timelines["S<id>"]`；② `index.<locale>.html` 的根 `<script>` 是否在所有 scene `<script>` 之后跑（HyperFrames 默认会等 `window.__timelines["main"]` 就绪后才开始 seek）；③ GSAP timeline 必须用 `{ paused: true }` 创建——没有 paused 会让 HyperFrames 抢不到帧。详细排错见 `references/faq.md` §HyperFrames 渲染。

> **遇到其他症状**（TTS 音色 / 文字溢出 / 多语言时长差异 / Pass 2 触发 / 文档过长 / Layout 溢出 / chrome-headless-shell 下载失败 / Catalog block 接入 …）请打开 `references/faq.md` 按关键词检索。
