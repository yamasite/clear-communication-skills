---
name: doc-to-concept-video
description: "将复杂概念文档（URL/Markdown/纯文本/PDF提取文本）转成 3–5 分钟解释类或产品介绍视频。先提炼概念图与叙事弧，再映射到 9 类内置视觉范式，由 Remotion 纯代码渲染 mp4。支持多主题、多语言、默认旁白+字幕、品牌素材接入，以及 narration:false 纯字幕降级。适用于技术 RFC、架构设计、白皮书、功能发布、概念解释等内容的视频化。"
---

# Skill：复杂概念文档转生动解释视频

本 Skill 用于把「复杂概念类文档」（技术原理、架构设计、业务流程、产品白皮书、行业研究报告、内部 SOP 的概念部分等）转化为面向人脑友好、有节奏、有视觉隐喻的解释类视频。它的目标不是"复读文档"，而是把"读者要花 20 分钟才能读懂"的内容，浓缩为"3–5 分钟看完就大致理解"的视频。

本 Skill 解决的核心问题是「画脑子里发生了什么」——用纯代码动画把抽象概念讲清楚。

**核心原则**：

- **概念优先（Concept-First）**：先抽出文档中的"概念 + 关系 + 对比 + 因果 + 时序"，再决定怎么画。永远不要直接把文档段落塞进字幕条。
- **范式驱动（Paradigm-Driven）**：每一个概念/段落必须被映射到一个内置「视觉范式」（见 `references/scene_library.md`），禁止 Agent 自由发挥画一些没有范式参考的复杂图。
- **叙事弧（Narrative Arc）**：必须遵循 hook → 痛点/问题 → 概念定义 → 拆解 → 类比/演示 → 应用/总结 的叙事结构。直白讲解 = 失败。
- **纯代码、确定性**：所有视觉输出由 Remotion 渲染，不录屏、不操作浏览器、无网络副作用、可在 CI 中跑。
- **主题统一**：颜色/字体/动效曲线集中在 `theme.ts`，不要在各场景里硬编码颜色。
- **节奏可控**：每个场景明确 `durationInFrames`，整体时长在 Stage 4 计算后回写到 storyboard，避免"视频太长 / 太挤"。
- **动效优先（Motion-First）**：每一镜必须**至少有一个**正在发生的动效——元素入场、数值递增、流向流动、对比项依次出现、隐喻物运动、镜头微推/微移等。**禁止**"画面 ≥ 1.5 秒完全静止 + 只有旁白在念"的镜头。每镜在 storyboard 中必须填 `motion: { entry, idle, emphasis, exit }` 四字段。详细子条公式与反模式见 `references/timing_rules.md` §3，动效资产清单见 `references/visual_design.md` §动效资产库。
- **默认带讲解音轨与字幕**：每个场景必须写 `narration` 文本，默认走"TTS → 讲解音轨 → 字幕条"三件套。无音轨裸片不是默认形态，**必须**用户在 Stage 0 显式声明 `narration: false` 才允许跳过。
- **字幕与讲解音轨时间轴必须严格一致**：任意一条字幕的 `[from_frame, to_frame]` 必须等于该场景对应讲解音频段在最终成片时间轴上的实际 `[from_frame, to_frame]`，不允许"字幕已显示但语音还没到 / 语音已念完但字幕还在"。实现方式：
  - 字幕**不**单独估时；它直接派生自 `storyboard.scenes[].from_frame / to_frame` 与该场景内的子句切分。
  - Stage 5 的 TTS 合成完成后，必须把每段实测时长回写到 storyboard（或独立的 `timeline.json`），再让 `captions.json` 重新派生一次——**先音轨、后字幕**，两者用同一份时间轴作为单一真值。
  - 长 narration 切多条子 caption 时，按字符比例在该场景 `[from_frame, to_frame]` 区间内切分，首尾对齐到场景边界。
- **紧凑时间轴（Tight Timeline）**：默认按"实测音轨 + 极小过渡 padding"贴靠成片时间轴，禁止用未经 TTS 校准的预估时长去填长场景，禁止"音已念完、画面还死撑"造成长停顿。三条硬约束：① 音频驱动——`final_dur_ms = audio_clip_duration_ms + transition_padding_ms (200–400ms)`；② 静默上限——单镜 `freeze_tail_ms ≤ 500ms`、相邻镜边界 ≤ 800ms、整片占比 ≤ 10%；③ 强制重派生——TTS 完成 → **无条件**重跑 4.2 → 4.3。`narration: false` 时按 storyboard `duration_sec` 直走，`freeze_tail_ms = 0`。完整公式（含 `transition_padding_ms` clamp 区间、`hold_visual_after_audio_ms` 例外）见 `references/timing_rules.md` §1。
- **最小可读时长（Minimum Readable Time）**：动效是为了"看懂"，不是为了"看见就消失"。任何带有可读语义的元素（文字、图表数值、关键节点、术语标签）从入场完成那一刻起必须稳定可读至少一段时间。最小停留下限（从 entry-end 到 exit-start）：标题/金句 ≥ 2.0s；正文短文本 ≥ 1.5s；正文长文本 ≥ 2.5s；图表末态 ≥ 2.5s；代码行 ≥ 2.0s；流程节点 ≥ 1.2s；装饰性元素不受约束。三条配套约束：① 入场不闪现（≤ 8 帧禁止；typewriter 每汉字 ≥ 60ms；number-tick 总滚动 600–1500ms）；② 退场不抢词（绑定到 captions `to_frame + 6 帧` 后才允许退场）；③ staggered 间隔 100–220ms。完整表与 storyboard 字段绑定方式见 `references/timing_rules.md` §2 + `references/visual_design.md` §最小可读时长。
- **每个 locale 独立时间轴（Per-locale Timeline）**：不同语言的 TTS 时长差异极大（同一段中文 8 秒，英文常 11 秒，日语 9 秒，印尼语 14 秒）。任何一个 locale 的 `timeline.<locale>.json` / `captions.<locale>.json` / `final.<locale>.mp4` 都必须**独立**走完 Stage 4.2 → 4.3 → 5.1 → 4.2 → 4.3 五步，禁止用其他 locale 的时间轴近似。中文是 master_locale，最先定稿；其他 locale 的时间轴在 Pass 2 被触发时才生成。
- **视觉源文本与语言无关化（Locale-Neutral Visuals）**：场景代码（`src/scenes/Sxx_*.tsx`）里**禁止**硬编码任何中文 / 英文 / 日韩印尼文案；所有出现在画面上的文字（标题、节点标签、按钮文字、对比项左右两列名、CTA 文案等）必须从 `outputs/i18n/<locale>.json` 读取，由 Stage 5.3 在 Composition props 里注入。换 locale 只换 i18n 字典与音轨，不重画一遍。

**输出范式约束**：

- 视频默认 1920×1080、30fps、mp4（H.264）。
- **默认带讲解音轨**：由 Agent 调用其自身可用的 TTS 工具，把每个场景的 `narration` 合成为 `outputs/remotion/src/assets/audio/<locale>/Sxx.{wav,mp3}`，再由 Remotion 在渲染时混入。Skill 不绑定具体 TTS 引擎或 voice id——优先使用 Agent 自带能力，没有则回退到 Agent 可用的本地 / 云端 TTS。
- **默认带字幕**：字幕作为 Remotion 时间轴元素渲染，源数据为 `outputs/script/captions.<locale>.json`，不输出 srt/ass 外挂字幕（如需上传平台另用一行脚本转 srt 即可）。
- **默认 draft 渲染模式（多语言场景下）**：当用户选了多个 locale 时，Skill 默认只为 master_locale（缺省 zh-CN）跑完整的 TTS + 渲染 → 出 `final.zh-CN.mp4` + 全套 zh-CN 字幕；其他 locale 在 Pass 1 仅产出 `narration.<locale>.md`（按 `## Sxx` 切分的纯译文），供用户人工评审。**不输出**其他 locale 的 captions / srt / 音频 / mp4——这些都在用户确认中文版无误后由 Pass 2 按需触发（详见 Stage 7）。这样把昂贵的 TTS + 渲染压到最后，让翻译质检阶段只面对纯文本。
- **降级开关**：用户在 Stage 0 显式 `narration: false` 时，跳过 TTS、跳过字幕；仍保留 narration.md 文本作为留档。

## 适用场景

- 把技术博客 / RFC / 设计文档讲清楚（例如：「什么是 Raft」「LLM 的注意力机制是怎么算的」「我们的鉴权链路为什么这样设计」）。
- 把业务/战略文档转化为团队内部 5 分钟讲解视频（例如：「Q3 增长策略」「定价模型重构」）。
- 把白皮书/行业研报压缩为对外的概念短视频。
- 把规章制度/合规手册中"为什么这么规定"那部分概念讲透。
- 把上述视频翻译为多语言版本对外发布（默认支持 zh-CN / en-US / ja-JP / ko-KR / id-ID 五个 locale，可扩展）。

## Skill 能力清单（Stage 0 必须完整告知用户）

> Stage 0 第一步，Agent **必须**打开 `references/capabilities.md` 并把 7 项能力清单原文（或同义改写）一次性铺给用户看，**不允许折叠或省略**。这是用户感知 Skill 价值的入口；用户不知道有什么选项，就无法做出好选择。

7 项能力一句话总览（详细展开见 `references/capabilities.md`）：

1. **9 套主题**：教育类 5（serious-science / minimal / storytelling / dark-tech / paper-academic）+ 商业类 4（product-launch / saas-clean / enterprise-blue / brand-vibrant）。
2. **5 种叙事弧**：explainer / compare / evolution / decision / product。
3. **9 种视觉范式**：flow / architecture / stack / compare / code_walk / metaphor / chart / timeline / concept_card。
4. **多语言**：默认五选 zh-CN / en-US / ja-JP / ko-KR / id-ID（可扩展），走 Pass 1（master_locale 出 mp4 + 全 locale 译稿评审）+ Pass 2（自然语言触发其他 locale 渲染）。
5. **附加素材**：logo / 主色 / 用户图片 / 字体 / 背景音乐 / 音效。
6. **节奏 / 可读性硬规则**（自动生效）：Tight Timeline / Min Readable Time / Motion-First。
7. **降级开关**：`narration: false`（纯字幕版）/ 单 locale 模式。

> Agent 把以上 7 项告知用户后，进入 Stage 0 的 7 个必问（受众 / 时长 / 主题 / 弧 / 语言 / 素材 / 讲解音轨）。

## 输入

- **文档来源**：URL / Markdown / 纯文本 / PDF 提取后的文本。
- **目标受众**：决定语言风格与抽象层级（如：技术面试候选人 / CTO / 销售 / 普通用户）。Agent 必须主动询问，不要默认。
- **时长偏好**：默认目标 3–5 分钟；用户可指定 60s / 90s / 5min / 10min。
- **风格偏好（可选）**：从 9 套内置主题中选——
  - 教育类：严肃科普（serious-science）/ 极简动效（minimal）/ 故事化（storytelling）/ 深色科技风（dark-tech）/ 白底学术风（paper-academic）
  - 商业类：产品发布（product-launch）/ SaaS 简洁（saas-clean）/ 企业蓝（enterprise-blue）/ 品牌活力（brand-vibrant）
  - 详细色板与适用场景见 `references/visual_design.md` §主题选型。
- **语言版本（可选，默认仅 zh-CN）**：从 `zh-CN / en-US / ja-JP / ko-KR / id-ID` 中多选；可指定 `master_locale`（默认中文）。多语言细则见 `references/i18n_guidelines.md`。
- **附加素材（可选）**：Logo / 主色 / 片头片尾文案 / 用户提供的图片 / 字体 / 背景音乐 / 音效。具体接入位置与约束见上文 Skill 能力清单 §5。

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
  - `outputs/remotion/src/assets/audio/<locale>/Sxx.{wav,mp3}`：每个场景一段 TTS 音频（每 locale 单独一个子目录），文件名与 `scene_id` 一致；**仅 master_locale 在 Pass 1 合成**，其他 locale 在 Pass 2 触发时合成。
  - （可选）`outputs/script/narration.<locale>.wav`：按 timeline 拼接的主轨，便于二次配音替换。
- **Remotion 工程**：`outputs/remotion/`（含 `<Audio>` + 字幕条层；`Root.tsx` 注册多个 Composition，每个 locale 一个 `MainVideo.<locale>`）。
- **最终成片**：
  - `outputs/exports/final.<locale>.mp4`：Pass 1 仅出 master_locale；其他 locale 在 Pass 2 触发时出。
  - `outputs/exports/poster.<locale>.png`：同上。
- **可选**：分章节切片 mp4、`outputs/script/captions.<locale>.srt`（上传平台用，由 Pass 1/Pass 2 生成 captions 后一行脚本导出）。

## 内置资源

- **场景骨架**：`assets/templates/remotion-template.jsx` —— 一个可直接复制启动的 Remotion 工程入口。
- **视觉范式库**：`references/scene_library.md` —— 9 类内置范式 + 每类的 props 协议与代码片段。
- **概念图模板**：`assets/templates/concept_map.md`
- **分镜模板**：`assets/templates/storyboard.md`
- **目录结构示例**：`assets/templates/outputs_structure.md`
- **设计指引（按需读取）**：
  - `references/capabilities.md` —— Skill 7 项能力清单完整版（Stage 0 第一步铺给用户）。
  - `references/timing_rules.md` —— Tight Timeline / Min Readable Time / Motion-First 三大硬规则的子条公式与量化检查命令（Stage 4.2 / 5.1 / 6 必读）。
  - `references/faq.md` —— 22 条常见排错问题（按关键词检索：字幕滞后 / 闪烁 / 溢出 / TTS / Pass 2 …）。
  - `references/narrative_arcs.md` —— 5 种内置叙事弧（科普弧 / 对比弧 / 演化弧 / 决策弧 / 产品介绍弧）的拆解。
  - `references/visual_design.md` —— 颜色/字体/留白/动效曲线指引、最小可读时长。
  - `references/i18n_guidelines.md` —— 多语言（zh-CN / en-US / ja-JP / ko-KR / id-ID）的阅读速度系数、字体选型、TTS voice style、翻译风格、字幕换行规则。

> 当 SKILL.md 没有覆盖到某个具体决策（"该用流程图还是分层栈？"）时，Agent 必须打开 `references/scene_library.md` 与 `references/narrative_arcs.md` 阅读相关章节，再做选择。多语言相关决策必须打开 `references/i18n_guidelines.md`；节奏 / 可读性细则必须打开 `references/timing_rules.md`；用户报错时优先查 `references/faq.md`。

## 工具清单

- **必需**
  - Node.js ≥ 18
  - `remotion`、`@remotion/cli`、`@remotion/transitions`、`@remotion/shapes`
  - `react`、`react-dom`
- **讲解音轨（默认）**
  - **TTS**：优先调用 Agent 自带的语音合成工具；本 Skill 不绑定具体引擎或 voice id。Agent 在 Stage 5 直接把每个场景的 `narration` 文本转成 `outputs/remotion/src/assets/audio/Sxx.{wav,mp3}`。
  - 若 Agent 没有自带 TTS 能力，再回退到 Agent 可用的本地命令行工具或云 TTS API；选哪种由 Agent 在运行时判断，本 Skill 不指定。
  - 时长校验：用 `@remotion/media-utils` 的 `getAudioDurationInSeconds`（或等价能力）读取实测时长，回写到 `timeline.json`。
- **字幕（默认）**
  - 字幕由 Remotion 字幕条组件直接渲染，源数据为 `outputs/script/captions.json`。
  - 不依赖 srt/ass 外挂；如需上传 B 站 / YouTube 等平台，由 Stage 6 末尾 `captions.json → captions.srt` 一行脚本转换。
- **可选**
  - `@remotion/google-fonts`（更精致的中文/英文字体）
  - `@remotion/layout-utils`（文本排版测量）
  - `@remotion/lottie`（用户提供的 Lottie 资产）

不需要 Playwright、不需要浏览器、不需要 ffmpeg（Remotion CLI 自带）。

## outputs 目录结构（建议）

```text
outputs/
  source.md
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
    tts_errors.<locale>.md  # 任一 locale 的 TTS 失败记录
  remotion/
    package.json
    remotion.config.ts
    src/
      Root.tsx            # 注册多个 Composition：每个目标 locale 一个 MainVideo.<locale>（未触发 Pass 2 的 locale 也注册占位，方便 Pass 2 直接渲染）
      Video.tsx           # 顶层装配（接收 locale prop，按 timeline.<locale>.json 串联场景）
      i18n.ts             # 加载 outputs/i18n/<locale>.json
      theme.ts            # 颜色/字体/曲线（字体按 locale 动态加载，见 references/i18n_guidelines.md）
      scenes/             # 每个场景一个文件，对应一个范式实例；只读 i18n key，不硬编码任何文案
      components/         # 复用组件（Card、Arrow、CodeLine、CaptionBar…）
      assets/
        audio/
          zh-CN/Sxx.mp3   # Pass 1
          ja-JP/Sxx.mp3   # Pass 2 触发后才出现
        images/           # 用户提供的图片素材
        fonts/            # 用户提供的字体（覆盖默认）
        bgm/              # 用户提供的背景音乐
        ...               # 用户提供的 logo / lottie
  exports/
    final.zh-CN.mp4       # Pass 1 默认产
    final.ja-JP.mp4       # Pass 2 触发后产
    poster.zh-CN.png
```

## 多阶段 SOP

### Stage 0：能力告知 + 环境与意图确认

- **目标**：让用户**完整知道** Skill 的能力边界，再让其作出关键选择；同时确认 Node + Remotion 依赖可用。
- **执行要点**：
  1. **第一步：把"Skill 能力清单"完整告知用户**——Agent 必须打开 `references/capabilities.md` 并把 7 项原文（或同义改写）一次性铺给用户，**不允许折叠或省略**。这是用户感知 Skill 价值的入口；用户不知道有什么选项，就无法做出好选择。
  2. **第二步：环境检查**
     - 检查 Node 版本：`node -v`（≥ 18）。
     - 若 `outputs/remotion/` 不存在，初始化：`npm init -y && npm i remotion @remotion/cli @remotion/transitions @remotion/shapes @remotion/media-utils @remotion/google-fonts react react-dom`。
  3. **第三步：必问用户 7 件事**（缺一不可；多语言相关可一次性提问，不要分多轮）：
     - **Q1 目标受众**：技术 / 业务 / 销售 / C 端用户 / 投资人……决定语言风格与抽象层级。
     - **Q2 视频时长目标**：默认 3–5 分钟；可选 60s / 90s / 5min / 10min。
     - **Q3 主题（theme）**：从 9 套主题中选一套（教育类 5 + 商业类 4）。Agent 主动给出推荐：根据 Q1/Q2 的回答+文档调性建议 1 个首选 + 1 个备选，让用户拍板或换。
     - **Q4 叙事弧（narrative_arc）**：从 5 种弧中选；Agent 同样给出推荐。`product` 弧必须搭配商业类主题，Agent 在用户选择冲突时主动提示。
     - **Q5 语言版本**：
       - `target_locales`：从 `zh-CN / en-US / ja-JP / ko-KR / id-ID` 中多选；**默认仅 `["zh-CN"]`**，但若用户在前面提到"国际化 / 海外发布 / 多语言" 等线索，Agent 主动建议加上其他 locale。
       - `master_locale`：默认 `zh-CN`；若文档原文不是中文且用户不要求改写，建议把 master_locale 设为文档原文语言。
       - 每个 target_locale 的 `voice_per_locale` 描述（自然语言，如 `ja-JP: 自然女声、丁寧体です・ます調、中速`）；Agent 不绑定具体引擎或 voice id，只把这条描述作为提示词喂给自带 TTS。
     - **Q6 附加素材**：是否提供 logo / 主色 / 用户图片 / 字体 / 背景音乐 / 音效？让用户分别上传或确认"无"。素材路径与约束见 `references/capabilities.md` §5。
     - **Q7 讲解音轨与字幕偏好**（默认 `narration: true`）：
       - 是否要讲解音轨？默认要。**不要**单独问"要不要字幕"——字幕是音轨的副产品。
       - 讲解风格（master_locale）：默认中性、中速、科普口播感；可覆盖。
       - **降级开关**：用户明确说"不要任何音轨和字幕"，记录 `narration: false`，跳过 TTS 与字幕层。
  4. **第四步：明确"draft 默认渲染策略"**——Agent 必须向用户确认：
     - 当 `target_locales.length > 1` 时，本次 Pass 1 只渲染 `master_locale` 的完整成片（含 TTS、captions、mp4）；其他 locale **只产 narration.<locale>.md 译文**供评审。
     - 用户对中文版（master_locale）确认无误后，再用一句"渲染日语版" / "渲染日语 + 印尼语"触发 Pass 2，单 / 多 locale 都支持。
     - Agent 必须在 Stage 0 末尾打印这句话给用户："本次将先生成 master_locale 的视频与所有目标语言的译文，等你确认后再用自然语言（如『渲染日语版』）触发其他语言的 TTS 与渲染。"
  5. **第五步：把以上回答整理成 `outputs/skill_config.json`**（结构化记录用户选择，Stage 1–7 全程引用，避免重复询问）：
     ```json
     {
       "audience": "...",
       "duration_target_sec": 240,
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
         "logo": "src/assets/logo.svg",
         "brand_color": "#2563EB",
         "images": ["src/assets/images/screenshot1.png"],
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
     - 若 `source_lang !== master_locale`（典型："英文 RFC，要求中文为 master"）：在 Stage 2 抽实体名/定义时**先在心里翻译再下笔**，concept_map.md 与 storyboard.md 全程以 `master_locale` 撰写；Agent 必须在控制台一次性提示用户："原文语言为 `<source_lang>`，本次将以 `<master_locale>` 作为 master 撰写概念图与分镜，其他语言译稿在 Stage 4.1.b 统一生成。"
     - 若 `source_lang` 与所有 `target_locales` 都不一致：保持 master_locale 撰写，原文不入分镜。
  5. **不**在本阶段做翻译；`source.md` 永远保留原文，避免反复翻译造成语义漂移。

### Stage 2：概念图抽取（核心）

- **目标**：把文档解构为「实体 + 关系 + 优先级」的结构化中间产物。这一步质量直接决定视频质量。
- **输入**：`outputs/source.md`、`outputs/skill_config.json`（用 `master_locale` 决定撰写语言）。
- **输出**：`outputs/concept_map.md`，模板见 `assets/templates/concept_map.md`。**单语言**——只以 `master_locale` 撰写一份；非 master 语言的译文不在此阶段产生。
- **执行要点**：
  1. 抽出**核心实体**（concept）：每个实体一个短名 + 一句 ≤ 30 字的定义。
  2. 抽出**关系**（relation）：包含、组成、依赖、对比、因果、演化、并列、否定。每条关系标注两端实体 + 关系类型 + 一句话说明。
  3. 抽出**对比/分歧**：作者明确对比的两个或多个对象（"A vs B"），标注差异维度。
  4. 抽出**类比候选**：文档里出现的隐喻或可借用的日常事物，记录在 `analogies` 字段。
  5. 给每个实体打**优先级**（P0/P1/P2）：P0 必须出镜，P1 视时长决定，P2 默认裁掉。
  6. 输出**单句中心思想**（central thesis）：一句话写出这篇文档想让读者记住的那一句话。它将成为视频片尾的"记忆锚点"。**用 master_locale 写**；其他 locale 的译文在 Stage 4.1.b 由 Agent 整体翻译时一并生成（central_thesis 是品牌级文案，翻译时务必由人工评审最先确认）。
  7. **i18n 友好性自检**：每个 P0/P1 实体的"短名"是否在 5 种 locale 里都能找到自然、不冗长的对译？若发现某个短名极度依赖中文双关（如"递归 = 套娃"这种隐喻型短名），在 `concept_map.md` 该实体下加 `i18n_note:` 字段，提醒 Stage 4.1.b 翻译时换隐喻而非直译。

> **质量自检**：如果你发现自己抽不出"对比 / 因果 / 演化"，多半意味着读得不够细。回到 source.md 再读一遍，不要急着进 Stage 3。

### Stage 3：叙事弧选择 + 分镜（核心）

- **目标**：把概念图组织成有戏剧性的镜头序列，并给每一镜匹配一个内置视觉范式；同时为每一镜枚举所有"出现在画面上的文字"作为 i18n key，供后续 5 种 locale 的字典生成。
- **输入**：`outputs/concept_map.md`、`outputs/skill_config.json`（受众/时长/主题/弧/locales）。
- **输出**：`outputs/storyboard.md`，模板见 `assets/templates/storyboard.md`。**单语言**——所有自然语言文本字段（`goal / narration / props.text...`）以 `master_locale` 撰写一份；屏幕文本以 i18n key 引用，不写自然语言。
- **执行要点**：
  1. **选叙事弧**（必读 `references/narrative_arcs.md`）：
     - 单一概念深挖 → **科普弧**（hook → 痛点 → 定义 → 拆解 → 类比 → 应用 → 锚点）。
     - 多方案/多产品/多策略对比 → **对比弧**（共同问题 → 各自答案 → 维度对比 → 适用场景 → 推荐）。
     - 历史/版本/技术演进 → **演化弧**（起点 → 困境 → 迭代 → 现状 → 趋势）。
     - 设计/选型决策 → **决策弧**（约束 → 候选 → 权衡 → 选择 → 后果）。
     - 产品功能介绍 / 新功能官宣 / 官网 hero / 投放短片 → **产品介绍弧**（场景 hook → Before 痛点 → 一句话价值 → 核心功能 → After 收益 → 信任背书 → CTA），必须搭配商业类主题（product-launch / saas-clean / enterprise-blue / brand-vibrant）。
  2. **分镜**：把叙事弧的每一节进一步拆成 1–N 个镜头。每一镜必须包含：
     - `scene_id`（S01、S02…）
     - `goal`（这一镜要让观众记住什么，一句话）
     - `paradigm`（必须从 `scene_library.md` 列出的范式中选一个，禁止自由发挥）
     - `props`（喂给该范式的结构化数据，遵守该范式的 props 协议）
     - `narration`（旁白文本，建议每镜 1–3 句、≤ 60 字/句）
     - `duration_sec`（预估，Stage 4 会校对）
     - `transition_in`（fade / slide-left / wipe / cut，与 `references/visual_design.md` 一致）
  3. **范式选择启发式**（必读 `references/scene_library.md`）：
     - 步骤/流水线 → `flow`
     - 系统组件关系 → `architecture`
     - 协议栈/层次 → `stack`
     - A vs B → `compare`
     - 代码或公式逐行解释 → `code_walk`
     - 生活类比 → `metaphor`
     - 数据/比例/时间序列 → `chart`
     - 重大事件按年/版本排列 → `timeline`
     - 单一定义/金句/锚点 → `concept_card`
  4. **节奏校验**：合计 `duration_sec` 与用户目标时长偏差需 ≤ ±10%；超时则降级 P2 实体或合并镜头，欠时则补充类比镜或锚点镜。
  5. **避免反模式**：
     - ❌ 整段文档念稿；
     - ❌ 一镜超过 12 秒；
     - ❌ 同一范式连续 4 镜以上（视觉疲劳）；
     - ❌ 关键术语第一次出现没有视觉强调；
     - ❌ 一镜 ≥ 1.5 秒画面完全静止（违反"动效优先"原则）；
     - ❌ 整镜只有 fade-in 一个动效就再无运动（必须叠加 idle/loop 或 emphasis）。
  6. **动效编排（每镜必填）**：每一镜在 storyboard 中必须填 `motion` 字段，包含：
     - `entry`：核心元素入场方式（fade-up / slide-in / scale-in / typewriter / number-tick / draw-path / staggered），从 `references/visual_design.md` §动效资产库挑选；
     - `idle`：持续动效（仅当 duration_sec ≥ 4 时必填，可选 particle-drift / glow-breath / arrow-flow / line-pulse / camera-drift / none-with-reason）；
     - `emphasis`：narration 关键词触发的强调动效及触发关键词列表；
     - `exit`：与下一镜的衔接动效（fade-out-soft / scale-down / slide-out / dissolve），与 `transition_in` 配合避免硬切。
  7. **关键元素最小可读时长（每镜必填）**：每一镜在 storyboard 中必须填 `key_elements` 数组，列出该镜需要观众"看清并读懂"的关键元素（标题、金句、数字、对比项、代码行、首次出现的术语等），每条包含：
     - `id`：元素稳定标识（如 `S03.title`、`S05.bar.qps`），Stage 5.3 装配时用作动画绑定。
     - `kind`：从 `title / short_text / long_text / chart_value / code_line / node / compare_col / metaphor_subject` 中选一个，决定查 `references/visual_design.md` §最小可读时长 §7.1 的哪一行。
     - `min_stay_ms`：从 §7.1 表中查得的下限值（Agent 计算后填入，便于 Stage 6 自检直接读）。
     - `bind_caption_id`：绑定到 captions.json 中的某条 caption（用于"退场不得抢词"约束，Stage 5.3 装配时反查该 caption `to_frame` 作为退场起始下限）。
     - 装饰性元素（粒子、光晕、底纹）**不**进 `key_elements`，不受 min_stay_ms 约束。
  8. **屏幕文本 i18n key 列表（每镜必填）**：每一镜在 storyboard 中必须填 `screen_text_keys` 数组，列出该镜画面上**所有会被观众看到的自然语言文本**对应的 i18n key（不含旁白与字幕，因为旁白/字幕走 narration.<locale>.md / captions.<locale>.json 单独管理）。每条包含：
     - `key`：稳定标识，命名规范 `S<id>.<role>`，如 `S03.title` / `S03.subtitle` / `S05.compare.left.label` / `S05.compare.right.label` / `S07.cta.button` / `S08.timeline.node3.year` / `S09.flow.step2.name`。同一文案在多镜复用时允许跨镜共享 key（如 `brand.product_name`）。
     - `master_text`：master_locale 下的实际文案（≤ 24 个汉字 / ≤ 36 个英文字符）；用作 Stage 4.1.b 翻译输入。
     - `kind`：`title / subtitle / label / button / caption_static / number_unit / brand` 之一，决定字号、最大行数、TTS 是否需要重音（`brand` 类不被 TTS 念出，仅画面上展示）。
     - `max_chars_per_locale`（可选）：若该位置有版面硬约束（如按钮宽度限制英文 ≤ 12 字符），在此声明，Stage 4.1.b 翻译时必须遵守。
     - **强制**：场景代码（`src/scenes/Sxx_*.tsx`）的所有可见文案必须只通过 `props.i18n[key]` 读取；storyboard `props` 字段中的文本 props 改为 `text_key`（指向本数组中的 key）而非裸文本。这是 Locale-Neutral Visuals 原则的强制落地点。
  9. **跨 locale 时长浮动预期**：第 4 步的 ±10% 节奏校验只针对 master_locale 估算骨架；TTS 之后会按 master_locale **实测音频**再校准一次（Stage 5.1 → 4.2 回写）。其他 locale 由于阅读速度差异（en 比 zh 慢约 1.4×、id 慢约 1.6×、ja 略快、ko 略慢），最终成片时长可能在 master ±20% 区间内浮动；这是预期行为，不是错误。Storyboard `duration_sec` 不需要为其他 locale 单独估算。

### Stage 4：旁白、屏幕文本字典、时间轴与字幕（核心）

- **目标**：把分镜里的 narration 与 `screen_text_keys` 整合为完整旁白脚本与屏幕文本字典；为 master_locale 构建"讲解音轨 + 字幕"共用的单一时间真值，并在此基础上派生 master_locale 字幕。**非 master_locale 的 timeline / captions 不在 Pass 1 生成**——它们将由 Pass 2（Stage 7）触发时再生成。
- **输出**（按 Pass 区分）：
  - **Pass 1 必出**：
    - `outputs/script/narration.<locale>.md`：每一个 `target_locale` 一份纯文本旁白；master_locale 是 Stage 4.1.a 的产出，其他 locale 是 4.1.b 翻译产出。
    - `outputs/i18n/<locale>.json`：每一个 `target_locale` 一份屏幕文本字典；master_locale 是 4.1.a 的产出，其他 locale 是 4.1.b 翻译产出。
    - `outputs/script/timeline.<master_locale>.json`：仅 master_locale。Stage 4.2 估算骨架版本（`audio_clip_duration_ms = null`），Stage 5.1 完成后回写为实测版本。
    - `outputs/script/captions.<master_locale>.json`：仅 master_locale，由 timeline.<master_locale>.json 派生（Stage 4.3）。
  - **Pass 1 不出**（推迟到 Pass 2）：
    - `timeline.<other_locale>.json`、`captions.<other_locale>.json`、`captions.<other_locale>.srt`、TTS 音频、`final.<other_locale>.mp4`。
- **执行要点**：

  **4.1.a 抽取 master_locale 旁白与屏幕文本字典**（narration: true 时必做）
  - **旁白 `narration.<master_locale>.md`**：按 `scene_id` 排版，每段以 `## Sxx` 开头，下面是纯文本（**不含 Markdown 列表/强调**，TTS 友好）。把每段预估朗读时长（按 master_locale 的"阅读速度系数"，详见 `references/i18n_guidelines.md` 阅读速度表）记录到内部表，供 4.2 使用。
  - **屏幕文本字典 `i18n/<master_locale>.json`**：把 storyboard 里所有 `screen_text_keys[].master_text` 抽出来，按 key 写成扁平 JSON：
    ```json
    {
      "S03.title": "为什么需要 Raft？",
      "S05.compare.left.label": "Paxos",
      "S05.compare.right.label": "Raft",
      "S07.cta.button": "立即试用"
    }
    ```
  - **审查**：master_locale 字典写完后逐 key 检查长度是否超过 `max_chars_per_locale` 限制；超长则要么改 storyboard 文案、要么放宽版面。

  **4.1.b 翻译至其他 target_locales**（仅当 `target_locales.length > 1` 时执行）
  - **必读**：`references/i18n_guidelines.md` §翻译风格指南 + §字幕换行规则。
  - **逐 locale 产出**：对每个 `locale ∈ target_locales \ {master_locale}`，生成两份产物：
    - `outputs/script/narration.<locale>.md`：把 master 版的旁白逐场景翻译，保持 `## Sxx` 排版与场景边界一致。要求：
      - 译稿口语化，符合该 locale 的口播节奏（详见 i18n_guidelines.md voice style）；
      - 不照搬中文长句结构；遇到中文 4 字格 / 隐喻典故，按 `concept_map.md.i18n_note` 提示换说法；
      - 句子数可与 master 不同，但**每场景的句子边界必须在场景边界内闭合**（即译文里 `## Sxx` 段落对应的句子总和要能被 TTS 念在该场景的时间预算内）；
      - 文件顶部加 `<!-- review-status: pending -->` 注释，留待用户人工评审，确认后改为 `confirmed`。
    - `outputs/i18n/<locale>.json`：把 master 字典逐 key 翻译。要求：
      - 严格遵守 `screen_text_keys[].max_chars_per_locale` 长度限制；超长必须改写更短的等价表达，**不允许**靠减字号兜底（字号是主题统一资产，不能让 i18n 突破）。
      - `kind: "brand"` 类（产品名 / 商标）通常保留原文不译，除非用户在 Stage 0 显式声明品牌的某语言名称。
      - JSON key 严格与 master 字典一致，不允许加 / 删 key——保证 Stage 5.3 装配时所有 locale 共享同一个 prop schema。
  - **Pass 1 默认评审窗口**：本步产物完成后，Agent 必须明确告诉用户："已生成以下文件供评审：`narration.<locale>.md` ×N + `i18n/<locale>.json` ×N。请逐文件 review；确认无误后回复『渲染日语版』或『渲染日语 + 印尼语』触发 Pass 2。"
  - **不允许在 Pass 1 为非 master_locale 输出 preview srt / preview captions**——这会与最终经 TTS 校准的字幕错位，反而误导评审。评审只看纯 .md 译文。

  **4.1.c `narration: false` 情形**
  - 跳过整个 4.1.a 旁白部分；仍需生成 `i18n/<master_locale>.json`（屏幕文本必须有）；其他 locale 在 Pass 2 触发时再翻译。

  **4.2 计算 master_locale 时间轴 `timeline.<master_locale>.json`（两轮：估算骨架 → 音频回写）**

  本阶段会被跑**两次**，**仅针对 master_locale**：
  - **第一次（estimate-only，TTS 之前）**：仅用文本估算朗读时长（按 master_locale 的"阅读速度系数"，从 `references/i18n_guidelines.md` 阅读速度表查得）做骨架，写入 `timeline.<master_locale>.json`，留 `audio_clip_duration_ms = null`。**禁止**用这一轮的时间轴去渲染或派生最终 captions。
  - **第二次（audio-led，TTS 之后由 Stage 5.1 触发）**：用实测 `audio_clip_duration_ms` 重算每个场景的 `final_dur_ms`，详见下文公式。这一轮是唯一被下游（5.3 装配 + 4.3 派生 captions）信任的版本。

  **时长公式（必须严格按此实现）**：

  ```
  # 估算骨架（第一次）：
  est_dur_ms[i]   = max(storyboard.duration_sec[i] * 1000, est_narration_ms[i])
  final_dur_ms[i] = est_dur_ms[i]
  freeze_tail_ms[i] = 0     # estimate-only 阶段恒为 0，禁止人为加静默

  # 音频回写（第二次，narration: true 时）：
  transition_padding_ms[i] = clamp(audio_clip_duration_ms[i] * 0.05, 200, 400)
                            # 大约音频长度的 5%，下限 200ms 上限 400ms
  final_dur_ms[i] = audio_clip_duration_ms[i] + transition_padding_ms[i]
  freeze_tail_ms[i] = max(0, final_dur_ms[i] - audio_clip_duration_ms[i])
                    # 这一段就是"音频结束后画面继续保持"的尾巴；硬上限 500ms
  assert freeze_tail_ms[i] <= 500, "违反 Tight Timeline 静默上限，请缩短画面或重写 narration"
  ```

  - **画面 ≥ 音频** 的情形：直接按音频 + padding 收紧；如果业务上需要画面停留更久，允许 storyboard 在该镜显式声明 `hold_visual_after_audio_ms` 字段（≤ 1500ms），Stage 4.2 在第二次回写时把该值并入 `freeze_tail_ms`，但 `freeze_tail_ms` 仍受 800ms 硬上限约束。
  - **画面 < 音频** 的情形：按音频 + padding 自然延长画面，不再用 `>1.2x` 阈值——任何差异都重新派生。
  - 累加各镜 `final_dur_ms`，生成每场景的 `from_frame / to_frame`（fps=30，向上取整避免 1 帧误差）。
  - 写入 `outputs/script/timeline.<master_locale>.json`，结构：
    ```json
    {
      "schema_version": 2,
      "fps": 30,
      "locale": "zh-CN",
      "total_frames": 5400,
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
          "from_frame": 0,
          "to_frame": 90,
          "narration": "...",
          "audio_clip": "src/assets/audio/zh-CN/S01.mp3",
          "audio_clip_duration_ms": null,
          "transition_padding_ms": null,
          "freeze_tail_ms": 0,
          "hold_visual_after_audio_ms": 0
        }
      ]
    }
    ```
  - `audio_clip_duration_ms / transition_padding_ms / freeze_tail_ms` 在 Stage 5.1 触发的"第二次"运行中回写真实值。
  - **Per-locale Timeline 原则**：本步骤仅生成 master_locale 的 timeline；其他 locale 的 timeline 在 Pass 2 触发时**独立**再跑一次 4.2（用各自的阅读速度系数 + 各自的实测音频时长），不得用 master_locale timeline 近似缩放。

  **4.3 派生 master_locale 字幕 `captions.<master_locale>.json`**（**严格从 timeline 派生，不独立估时**）
  - 每个场景至少一条 caption；`from_frame / to_frame / text` 必须直接拷贝自 `timeline.<master_locale>.json.scenes[]` 的同名字段，**禁止**重新估算朗读时长。
  - 对超过该 locale 的"单行字符上限"（zh-CN 22 汉字 / en-US 36 词 / ja-JP 18 文字 / ko-KR 24 음절 / id-ID 40 词，详见 `references/i18n_guidelines.md` §字幕换行规则）的 narration：在该场景 `[from_frame, to_frame]` 区间内按句号 / 逗号切成多条子 caption。切分规则：
    - 子 caption 数量 = 自然分句数；
    - 每个子 caption 的时长 = 场景总时长 ×（该子句字符数 / 场景总字符数）；
    - 首条子 caption 的 `from_frame` 必须等于场景的 `from_frame`，末条子 caption 的 `to_frame` 必须等于场景的 `to_frame`，中间无缝衔接。
  - 写入 `outputs/script/captions.<master_locale>.json`，结构：
    ```json
    {
      "fps": 30,
      "locale": "zh-CN",
      "items": [
        { "scene_id": "S01", "from_frame": 0, "to_frame": 60, "text": "..." },
        { "scene_id": "S01", "from_frame": 60, "to_frame": 90, "text": "..." }
      ]
    }
    ```
  - **关键约束**：Stage 5.1 TTS 合成完成、回写 `audio_clip_duration_ms` 后，必须**重新跑一次 4.2 + 4.3** 让 timeline 与 captions 跟随实测音频时长更新。
  - 字幕换行规则按 locale 区分（详见 `references/i18n_guidelines.md` §字幕换行规则）：
    - zh-CN：≤ 22 汉字 / 行，超过按语义切两行；
    - en-US：≤ 36 字符 / 行，按词边界切；
    - ja-JP：≤ 18 文字 / 行，禁止在助词与名词之间断行；
    - ko-KR：≤ 24 음절 / 行，按词节边界（띄어쓰기）切；
    - id-ID：≤ 40 字符 / 行，按词边界切，避免介词单独成行。
  - 中文 narration 注意书面语 → 口语化改写（避免"该方案"、"如下所示"、"综上所述"）；其他 locale 的口语化要求详见 `references/i18n_guidelines.md` voice style。

### Stage 5：Remotion 工程生成（核心）

- **目标**：把 `storyboard.md` + `timeline.<locale>.json` + `i18n/<locale>.json` 物化为可渲染的 Remotion 工程；先合成 master_locale 的讲解音轨，再装配视频/音频/字幕三层。其他 locale 的 TTS + 装配走 Stage 7 的 Pass 2 流程。
- **本 Stage 仅处理 master_locale**（Pass 1）；其他 locale 在 Stage 7 Pass 2 触发时复用 5.1 → 4.2 → 4.3 → 5.3 流程，5.2 工程骨架只装配一次（多 locale 共用同一份 React 代码 + theme + scenes，仅 i18n 字典与音频不同）。
- **执行要点**：

  **5.1 master_locale TTS 合成讲解音轨 + 强制时间轴回写**（narration: true 时必做，先于场景装配）
  - **默认调用 Agent 自带的 TTS 工具**：把 `narration.<master_locale>.md` 中每个场景的文本作为输入，落盘到 `outputs/remotion/src/assets/audio/<master_locale>/Sxx.{wav,mp3}`，文件名与 `scene_id` 一致。
  - **不要**在 Skill 这一层硬编码引擎、voice id 或命令行参数；Agent 用什么底层 TTS 由其自身决定。把 `skill_config.json.voice_per_locale[<master_locale>]` 描述作为 prompt 喂给 TTS。
  - **TTS 参数取向（防长停顿）**：传给 TTS 的 voice style 描述里，默认追加"语速正常偏快、句间停顿自然且紧凑、不要过度断句"。
  - **音频后处理（必做）**：用 ffmpeg silenceremove 裁掉每段音频首尾静默（阈值 -40dBFS、保留 ≤ 80ms 呼吸感）。命令模板：
    ```bash
    ffmpeg -y -i Sxx.raw.wav -af "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse" Sxx.wav
    ```
  - **强制回写时间轴 + 重派生 captions（无条件）**：
    1. 逐个用 `@remotion/media-utils` 的 `getAudioDurationInSeconds` 读取实测时长，写入 `timeline.<master_locale>.json.scenes[i].audio_clip_duration_ms`。
    2. **无条件**重跑 Stage 4.2 的"音频回写"分支：按 `final_dur_ms = audio_clip_duration_ms + transition_padding_ms` 重算每场景时长、`from_frame/to_frame`、`total_frames`、`freeze_tail_ms`。
    3. **无条件**重跑 Stage 4.3：用更新后的 timeline 重新派生 `captions.<master_locale>.json`，旧版本直接覆盖。
    4. 校验静默上限：任意 `freeze_tail_ms[i] > 500ms` 或 `Σ freeze_tail_ms > 0.1 * total_frames / fps * 1000` → 报错并指引重写 narration 或缩短 storyboard 估时。
  - 失败回退：单段 TTS 失败时记录在 `outputs/script/tts_errors.<master_locale>.md`，并把该场景降级为静音字幕（`audio_clip = null`，`audio_clip_duration_ms = est_narration_ms[i]`，`freeze_tail_ms = 0`，但 caption 仍渲染）。

  **5.2 复制工程骨架并实例化场景（locale-neutral）**
  - 复制 `assets/templates/remotion-template.jsx` 为 `outputs/remotion/src/Video.tsx` 起点。
  - **`src/i18n.ts`**（必须存在）：
    ```ts
    import zhCN from '../../i18n/zh-CN.json';
    // 其他 locale 在 Pass 2 触发时再 import；占位 lazy import 也可
    export const i18n = { 'zh-CN': zhCN } as Record<string, Record<string, string>>;
    export function t(locale: string, key: string): string {
      return i18n[locale]?.[key] ?? key;
    }
    ```
  - **`src/scenes/Sxx_*.tsx`**：每个场景一个文件，调用 `references/scene_library.md` 中对应范式的 React 组件，传入 storyboard `props`。**所有可见文案必须**通过 `props.t(key)` 或 `props.i18n[key]` 读取，**禁止**硬编码任何中文/英文/日韩印尼文案——这是 Locale-Neutral Visuals 原则的实现层落地。Agent 在生成场景代码时若发现自己写出了字面量字符串（除调试 console / 数学符号 / SI 单位外），必须立即改写为 i18n key 引用。
  - 场景组件签名统一为 `function Sxx({ t, locale, ... }) { return <CompareCard left={t('S05.compare.left.label')} right={t('S05.compare.right.label')} /> }`。

  **5.3 顶层装配（master_locale Composition）**
  - `src/Video.tsx` 接收 `locale` prop，按 `timeline.<locale>.json` + `i18n/<locale>.json` + `audio/<locale>/Sxx.mp3` 串联场景。`<TransitionSeries.Sequence durationInFrames>` 必须等于 `timeline.<locale>.json.scenes[].to_frame - from_frame`，**禁止**直接读 storyboard 的 `duration_sec * fps`。
  - 音频层：每个场景挂一个 `<Audio src={staticFile(`audio/${locale}/Sxx.mp3`)} />`，外层 `<Sequence from to>` 严格等于 `timeline.<locale>.json.scenes[].from_frame / to_frame`。
  - 字幕层：渲染 `<CaptionBar>` 复用组件，源数据来自 `outputs/script/captions.<locale>.json`；每条 caption 的 `<Sequence from to>` 直接读 caption 字段。
  - `src/theme.ts` 集中颜色/字体/`spring` 参数；**字体按 locale 动态加载**：master_locale 是 zh-CN 时默认加载思源黑体 / Noto Sans CJK SC，en-US 时默认 Inter，ja-JP 时默认 Noto Sans JP，ko-KR 时默认 Pretendard / Noto Sans KR，id-ID 时默认 Inter（详见 `references/i18n_guidelines.md` §字体选型）。任何场景文件不得硬编码颜色或字体。
  - **`src/Root.tsx` 注册**：为**每个 `target_locale`** 注册一个 `<Composition id="MainVideo.<locale>" component={Video} defaultProps={{ locale: '<locale>' }}>` —— 即使该 locale 还没在 Pass 1 跑过 TTS（其 timeline / audio 暂未生成），也保留占位注册，方便 Pass 2 触发时直接 `npx remotion render MainVideo.<locale>` 而不需要重生成工程。`durationInFrames` 取该 locale 已有的 timeline.total_frames；尚未生成时暂用 master_locale 的 total_frames 作占位（Pass 2 触发后会被该 locale 自己的 timeline 覆盖）。

  **5.4 校验**（仅校验 master_locale Composition）
  - `npx remotion compositions` 应能列出 `MainVideo.<master_locale>` 与所有占位 `MainVideo.<other_locale>`；任何报错必须修复后再进入 Stage 6。
  - 抽 1 帧预览（`npx remotion still MainVideo.<master_locale> /tmp/preview.png --frame=...`）确认音频已被 Remotion 识别。
  - **i18n 完整性自检**：扫描 `src/scenes/*.tsx`，匹配所有 `t('Sxx....')` 调用，与 `i18n/<master_locale>.json` 的 key 集做对集合差——双向无遗漏方算通过。这一步是发现"硬编码漏网之鱼 + 字典缺 key"的最后机会。

### Stage 6：渲染与交付（Pass 1：仅 master_locale）

- **目标**：渲染 master_locale 的 mp4（含讲解音轨与字幕）+ 封面图，整理 Pass 1 交付清单，并明确"接下来用户该如何触发 Pass 2"。
- **执行要点**：
  1. 渲染：`npx remotion render MainVideo.<master_locale> outputs/exports/final.<master_locale>.mp4`。
  2. 抽封面：`npx remotion still MainVideo.<master_locale> outputs/exports/poster.<master_locale>.png --frame=60`。
  3. **Pass 1 自检清单（仅 master_locale 成片相关）**：
     - [ ] 时长与目标偏差 ≤ ±10%
     - [ ] 文字无溢出（用 `@remotion/layout-utils` 测量；超长按 Stage 4 规则换行）
     - [ ] 颜色对比度 ≥ 4.5:1
     - [ ] 关键术语首次出现都有 `concept_card` 或高亮强调
     - [ ] 没有"念稿"镜头（连续 ≥ 8 秒静态文字）
     - [ ] **动效抽帧检查**：每镜抽 3 帧（开始 + 中段 + 结尾）做像素 diff，任意两帧像素差 < 1% 即视为"伪静止"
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
     - [ ] `outputs/script/narration.<locale>.md` 对每个 `target_locale` 都存在，每段 `## Sxx` 与 storyboard 场景一一对应（数量相同、顺序相同）
     - [ ] 所有非 master 译文文件顶部 `<!-- review-status: pending -->` 标记完整，等待用户人工评审
     - [ ] **不应**出现非 master 的 `timeline.<locale>.json` / `captions.<locale>.json` / `audio/<locale>/` / `final.<locale>.mp4`——若出现说明误把 Pass 2 跑了，必须删除并修正流程
  5. **可选：导出 master_locale SRT**：把 `captions.<master_locale>.json` 用一行脚本转 `outputs/script/captions.<master_locale>.srt`。
  6. 输出本次落盘的所有文件路径清单给用户，并**主动打印 Pass 2 触发说明**（原样照抄）：
     > 已完成 Pass 1：master_locale (`<master_locale>`) 的成片与所有 target_locale 的译文已生成。请逐文件评审 `outputs/script/narration.<locale>.md` 与 `outputs/i18n/<locale>.json`。确认无误后回复任一形式触发 Pass 2：
     > - 单 locale：「渲染日语版」「render ja-JP」「ja-JP go」
     > - 多 locale：「渲染日语和印尼语」「render ja-JP, id-ID」
     > - 全部：「渲染所有剩余语言」「render all」

### Stage 7：Pass 2 单 / 多 locale 渲染 + 迭代

> Stage 7 包含两条独立路径：**Pass 2（其他 locale 渲染）** 与 **storyboard 迭代**。两者可以叠加（先迭代 master 后再触发 Pass 2）。

#### 7.1 Pass 2：其他 locale 的 TTS + 时间轴 + 渲染（按用户自然语言触发）

- **目标**：用户对 master_locale 成片 + 各语言译文评审无误后，按用户自然语言指令把指定 locale 的视频渲染出来；支持单 locale 和多 locale 批量。
- **触发方式**：用户在对话中说出包含语言名 / locale code 的指令（zh-CN 同义词："中文/简中"，en-US："英文/English"，ja-JP："日文/日语/Japanese"，ko-KR："韩文/韩语/Korean"，id-ID："印尼语/Indonesian"）。Agent 必须解析出 `target_pass2_locales: string[]`，并验证每个 locale 都在 `skill_config.json.target_locales` 中且 ≠ master_locale；不在则报错让用户重述。
- **执行步骤（对每个 `locale ∈ target_pass2_locales` 并发或串行执行，不互相阻塞）**：
  1. **校验译文 review 状态**：检查 `outputs/script/narration.<locale>.md` 与 `outputs/i18n/<locale>.json` 顶部是否已被用户改为 `confirmed`；若仍为 `pending`，Agent 必须主动询问"`<locale>` 译文还未确认，是否仍要继续？"——除非用户明确回答"继续"否则不得执行。
  2. **跑 Stage 4.2（仅本 locale，估算骨架版）**：用本 locale 的阅读速度系数（`references/i18n_guidelines.md` 阅读速度表）和本 locale 的 `narration.<locale>.md` 文本字数估算 `est_narration_ms[i]`，写入新建的 `outputs/script/timeline.<locale>.json`（`audio_clip_duration_ms = null`）。
  3. **跑 Stage 5.1（仅本 locale）**：用 `skill_config.json.voice_per_locale[<locale>]` 描述调用 Agent 自带 TTS，落盘到 `outputs/remotion/src/assets/audio/<locale>/Sxx.{wav,mp3}`；ffmpeg silenceremove 裁首尾静默；用 `getAudioDurationInSeconds` 读取实测时长回写 `timeline.<locale>.json.scenes[i].audio_clip_duration_ms`。
  4. **跑 Stage 4.2（音频回写）**：按 `final_dur_ms = audio_clip_duration_ms + transition_padding_ms` 重算 timeline.<locale>.json，校验 freeze_tail_ms 静默上限。
  5. **跑 Stage 4.3（仅本 locale）**：派生 `captions.<locale>.json`，按本 locale 的字幕换行规则切子 caption。
  6. **跑 Stage 5.3（仅本 locale 的 Composition 重 hydrate）**：`Root.tsx` 的 `MainVideo.<locale>` Composition 已在 Pass 1 注册，本步只需更新其 `durationInFrames` = 本 locale 的 `total_frames`（实测后值），不再生成新的 React 文件——共用同一份场景代码。
  7. **渲染**：`npx remotion render MainVideo.<locale> outputs/exports/final.<locale>.mp4`。
  8. **抽封面**：`npx remotion still MainVideo.<locale> outputs/exports/poster.<locale>.png --frame=60`。
  9. **Pass 2 自检（每 locale 独立跑一次）**：与 Stage 6 §3 自检清单相同，但全部针对当前 `<locale>` 的 final mp4；尤其关注：
     - [ ] 字幕滞后量化检查（用本 locale 的 STT 能力反查；若 Agent 没有该 locale STT，可降级为听感抽样验证）
     - [ ] 静默量化检查（不同语言的句间停顿天然不同，仍以 SKILL.md 硬上限为准）
     - [ ] 文字溢出检查（**这一项在非 master locale 极易翻车**：英文 / 印尼语字符串通常比中文长 1.4–1.8×，若 storyboard 的 `screen_text_keys[].max_chars_per_locale` 没设好，会造成排版破裂。出现溢出 → 回到 Stage 4.1.b 改写更短的译文 → 重跑本 locale Pass 2）。
  10. **可选：导出 SRT**：`captions.<locale>.json → captions.<locale>.srt`。
  11. **失败处理**：任一步失败时记录到 `outputs/script/tts_errors.<locale>.md`，跳过该 locale 不阻塞其他 locale 的并发执行；失败 locale 在结果汇总中标红，由用户决定是否重试。
- **多 locale 触发的并发上限**：默认串行（避免 TTS 配额抖动）；用户明确说"并行"且 Agent 自带 TTS 支持并发时可放开，但 ffmpeg / Remotion render 仍建议串行（render 单进程已吃满 CPU）。
- **结果汇总**：所有 locale 跑完后，输出一份 markdown 表给用户：
  | locale | final mp4 | 时长 | 静默占比 | 字幕滞后 | 溢出 | 状态 |
  |---|---|---|---|---|---|---|
  | ja-JP | final.ja-JP.mp4 | 4:12 | 7.8% | 0/3 | 无 | ✅ |
  | id-ID | final.id-ID.mp4 | 5:48 | 9.4% | 1/3 | S07.cta.button 溢出 | ⚠️ 需修文案 |

#### 7.2 storyboard 迭代

用户看完成片后如果要求修改文案 / 分镜 / 动效：
- **优先修改 storyboard.md**，然后回到 Stage 4 → 5 → 6 重跑（master_locale）；如果改动影响到 `screen_text_keys` 的 master_text，必须同步更新 `i18n/<master_locale>.json`，并把所有非 master locale 的 `i18n/<locale>.json` 顶部 `review-status` 标记重置为 `pending`，提示用户"由于 master 文案变更，以下 locale 需要重审译文：…"。
- **不要直接改 Remotion 代码而绕过 storyboard**，否则下次迭代会失同步。
- **不要直接改 captions.<master_locale>.json**——它是 timeline 的派生物，重跑 4.3 就会被覆盖；要改字幕请改 narration 或 storyboard。

## 常见问题（FAQ 速查）

> 完整 22 条 FAQ 见 `references/faq.md`（按关键词检索：字幕滞后 / 闪烁 / 溢出 / TTS / 动效 / PPT / 多语言 / Pass 2 / 字体 …）。这里只保留 3 条最高频问题——分别对应三大硬规则的失效现象，遇到这三种症状不必跳转，直接按下面修。

**Q: 字幕和讲解语音对不上 / 字幕略慢于语音 + 场景边界长停顿（Tight Timeline 失效）？**
A: 90% 是因为没遵守"先音轨、后字幕"，或者 TTS 音频首尾有未裁的静默。修复路径（按顺序跑一遍即可）：Stage 5.1（`ffmpeg silenceremove` 裁首尾静默 → 用 `getAudioDurationInSeconds` 回写 `timeline.<locale>.json.audio_clip_duration_ms`）→ **无条件**重跑 Stage 4.2（按 `final_dur_ms = audio_clip_duration_ms + transition_padding_ms (200–400ms)` 重算）→ **无条件**重跑 Stage 4.3（重派生 captions）→ Stage 5.3（按新 timeline 装配）→ Stage 6（用 `ffmpeg silencedetect=n=-35dB:d=0.4` 量化检查：单镜 ≤ 500ms、相邻镜 ≤ 800ms、整片 ≤ 10%）。详细根因分析与公式见 `references/faq.md` 与 `references/timing_rules.md` §1。

**Q: 动画 / 文字 / 图表闪烁太快，还没看清就没了（Min Readable Time 失效）？**
A: 通常是入场动效太快 + 元素稳定停留时长不够。三步排查：① 检查 storyboard 每个 `key_elements[].min_stay_ms` 是否符合下限（标题 ≥ 2000ms / 长正文 ≥ 2500ms / 图表末态 ≥ 2500ms / 代码行 ≥ 2000ms）；② `typewriter` / `number-tick` 必须按内容长度自适应（不能一刀切 600ms）：typewriter 每汉字 ≥ 60ms + 末字符 stay ≥ 1000ms，number-tick 总滚动 600–1500ms + 滚完 stay ≥ 1500ms；③ `staggered` 子元素间隔 100–220ms（< 80ms = 闪烁，> 250ms = 拖节奏）。详见 `references/faq.md` 与 `references/timing_rules.md` §2。

**Q: 视频看起来"很 PPT、很死气"（Motion-First 失效）？**
A: 99% 是动效不够。打开 storyboard.md 检查每一镜的 `motion.entry / idle / emphasis / exit` 四字段——任一为空说明编排时偷懒。优先级修复：① 对 `duration_sec ≥ 4` 的镜头补 idle（粒子飘动 / 光晕呼吸 / 箭头流动 / 镜头微推），单价最低、收益最大；② 对 narration 关键词加 emphasis（scale 1.0 → 1.08，glow 透明度 0 → 0.6 → 0）；③ 转场不要全 cut。校验：Stage 6 自检的"动效抽帧检查"——每镜抽 3 帧，任意两帧像素差 < 1% 即视为伪静止。其他动效相关问题（性能 / 渲染卡 / 文件大）见 `references/faq.md`。

> **遇到其他症状**（TTS 音色 / 文字溢出 / 多语言时长差异 / Pass 2 触发 / 文档过长 …）请打开 `references/faq.md` 按关键词检索；不在这一份速查里赘述。

