# 常见问题（FAQ）

> 排错知识库。Agent 在主路径上不需要读这一份；只在用户报问题时按关键词检索。
> 关键词索引：字幕滞后 / 闪烁 / 溢出 / TTS / 动效 / PPT / 渲染 / 多语言 / Pass 2 / 字体 / 商业视频 / 文档过长

---

## 文档与范式选择

**Q: 文档很长（几万字）怎么办？**

A: 不要试图全讲。Stage 2 给实体打优先级时，强制限制 P0 ≤ 7 个、P1 ≤ 8 个，其余下放到"延伸阅读"卡。视频解释的是"骨架 + 灵魂"，细节让观众回去读原文。

**Q: 用户给的文档很抽象，找不到合适范式怎么办？**

A: 先尝试"类比"——读 `references/scene_library.md` 的 `metaphor` 范式。如果一个抽象概念能映射到日常事物（流水管道 / 城市交通 / 邮局 / 工厂流水线），就用 `metaphor` 镜头讲清楚再回到 `architecture`/`flow` 范式。

**Q: 怎么验证一个镜头的"信息密度合适"？**

A: 启发式：一镜只让观众记住一件事。如果一镜的 `goal` 写出了"…和…"或"…，并且…"，几乎肯定该拆成两镜。

---

## 讲解音轨与字幕

**Q: 想要带配音，但 Skill 没接 TTS？**

A: 默认就带——Stage 5.1 会调用 Agent 自带的 TTS 工具，把 `narration.md` 里每个场景的文本合成为 `outputs/remotion/src/assets/audio/<locale>/Sxx.{wav,mp3}`，并由 `<Audio>` 在场景组件中混入。Skill 不绑定具体引擎或 voice id，由 Agent 决定用哪种 TTS（自带能力 / 本地 CLI / 云端 API）。如果用户明确不要语音，在 Stage 0 设 `narration: false`，Stage 5.1 会跳过 TTS 与字幕层。

**Q: 字幕和讲解语音对不上（错开 1-2 秒）？**

A: 90% 是因为没遵守"先音轨、后字幕"。检查：

1. `outputs/script/timeline.<locale>.json` 的 `audio_clip_duration_ms` 是否在 Stage 5.1 被回写——没回写意味着用了 Stage 4.2 的预估时长，遇到长 narration 会偏。
2. `captions.<locale>.json` 是否在 5.1 之后**重新派生**过——如果还是 4.3 第一次产出的版本，时间窗对应的是估算时长，不是实测音频。
3. Remotion `<Audio>` 与 `<CaptionBar>` 的 `<Sequence from to>` 是否都直接读 `timeline.json` / `captions.json`——任何一方自己估时间就会失同步。

按 Stage 4.2 → 4.3 → 5.1 → 4.2 → 4.3（回写后重派生）→ 5.3 的顺序重跑即可修复。

**Q: 字幕略慢于语音 + 语音之间有长停顿（场景边界死气）？**

A: 这是 Tight Timeline 没落地。根因有两个，必须同时修：

1. **场景时长还停留在估算骨架**：旧版逻辑是"音频实测 vs 估算偏差 > 1.2x 才重算"，这个条件分支会漏掉"音频比估算短"的常见情形——TTS 念得比预估快，但场景仍按估算时长撑开，画面就会"音已念完、画面还在"，相邻场景之间叠成长停顿。修复：Stage 5.1 必须**无条件**触发 Stage 4.2 的"音频回写"分支（不再有阈值条件），按 `final_dur_ms = audio_clip_duration_ms + transition_padding_ms (200–400ms)` 收紧。
2. **TTS 音频本身首尾有静默**：很多 TTS 引擎默认在每段输出首尾各加 100–500ms 的静默。Stage 5.1 必须用 ffmpeg `silenceremove` 裁掉首尾（阈值 -40dBFS、保留 80ms 呼吸感），让"实测音频时长"等于"真在念字的时长"。
3. **校验**：用 Stage 6 自检的"静默量化检查"——`ffmpeg silencedetect=n=-35dB:d=0.4` 扫 final.mp4，单镜 `freeze_tail_ms ≤ 500ms`、相邻镜边界静默 ≤ 800ms、整片静默占比 ≤ 10%。任一项越界 → 缩短 storyboard `duration_sec` 估值或拆 P2 镜头后回到 5.1 重跑。
4. **修复路径**：Stage 5.1（裁静默 + 回写）→ Stage 4.2（无条件重算 final_dur_ms）→ Stage 4.3（重派生 captions）→ Stage 5.3（按新 timeline 装配）→ Stage 6（量化检查通过）。

**Q: TTS 合成的音色不满意？**

A: Skill 不绑定具体引擎或音色——这一层全权由 Agent 自带的 TTS 工具决定。让 Agent 切换其内部的语音模型 / 风格 / 语速参数后重跑 Stage 5.1（之后必须再跑一次 4.2 + 4.3 + 5.3，因为新音频时长可能变化）。如果 Agent 没有自带 TTS 能力，回退到其可用的本地 / 云端 TTS。

---

## 动效与节奏

**Q: 动画 / 文字 / 图表闪烁太快，还没看清就没了？**

A: 这是 Min Readable Time 没落地。根因通常是入场动效太快 + 元素稳定停留时长不够。按以下顺序排查：

1. **打开 storyboard.md 看 `key_elements`**：每条都必须有 `min_stay_ms`，下限值见 `references/visual_design.md` §最小可读时长 §7.1。比如标题 ≥ 2000ms、长正文 ≥ 2500ms、图表末态 ≥ 2500ms、代码行 ≥ 2000ms。
2. **`typewriter` / `number-tick` 不要受 600ms 上限约束**：这两种动效是"逐字逐数字递增的可读过程"，必须按内容长度自适应——typewriter 每汉字 ≥ 60ms（末字符后再 stay ≥ 1000ms），number-tick 总滚动 `clamp(位数 × 120ms, 600ms, 1500ms)`（滚完 stay ≥ 1500ms）。如果 Agent 按 600ms 一刀切就会出现"数字一闪就没"。
3. **`staggered` 列表子元素间隔 100–220ms**：< 80ms = 一片闪烁，> 250ms = 拖节奏。
4. **退场不得抢词**：当 narration 还在念到该元素的关键词时，禁止它先 fade-out。Storyboard 用 `key_elements[].bind_caption_id` 绑定到 captions.json 的某条 caption，Stage 5.3 装配时反查该 caption `to_frame + 6 帧` 作为退场起始下限。
5. **校验**：Stage 6 自检的"最小可读时长检查"会抽帧验证，从 `entry_end_frame` 到 `exit_start_frame` 的稳定区间需 ≥ 该元素 kind 对应的 min_stay_ms。
6. **修复路径**：Storyboard 调整 `key_elements.min_stay_ms` 与 `motion.entry` 速度 → 重跑 Stage 4.2（如果改了 duration_sec）→ Stage 5.3（重新装配）→ Stage 6 自检通过。

**Q: 视频看起来"很 PPT、很死气"怎么办？**

A: 99% 是动效不够。按以下顺序排查：

1. 打开 storyboard.md，看每一镜是否填了 `motion.entry / idle / emphasis / exit` 四个字段——任一为空说明编排时偷懒，回去补。
2. 用 Stage 6 自检的"动效抽帧检查"找出像素差 < 1% 的镜头（这就是伪静止），它们大概率没有 idle 动效。
3. 对 `duration_sec ≥ 4` 的镜头优先加 idle（背景粒子飘动 / 光晕呼吸 / 箭头流动 / 镜头微推），单价最低、收益最大。
4. 对 narration 的关键词加 emphasis（scale 1.0 → 1.08，glow 透明度 0 → 0.6 → 0），让"念到哪、画面跟哪一下"。
5. 转场不要全 cut，按 `references/visual_design.md` §动效资产库的"转场组合"建议交错使用。

**Q: 加了很多动效，渲染却变卡 / 文件很大？**

A: 优先用 Remotion 原生 `interpolate` + `spring` + `transform` 组合（GPU 加速），不要滥用 SVG filter / blur 大区域。背景粒子用 ≤ 60 个、半径 ≤ 4px 的 `<Circle>` 即可；`glow-breath` 用 `box-shadow + opacity` 比 SVG filter 便宜 10 倍。详细性能预算见 `references/visual_design.md` §性能预算。

---

## 渲染与工程

**Q: Remotion 渲染卡住或字体加载失败？**

A: 优先用 `@remotion/google-fonts` 显式加载字体，不要依赖系统字体；图片资源放 `src/assets/` 通过 `staticFile` 不行就改源码 `import`。

**Q: 要不要做炫酷的 3D / 粒子？**

A: 默认不要。本 Skill 的价值是"讲清楚"，不是"炫技"。优先把 9 类基础范式做精；只有当用户明确要求"科技感震撼开场"时，才允许在 S01 hook 镜中加粒子。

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
2. **Pass 2**（用户自然语言触发）：你看完中文版 + 评审完译文后，回复"渲染日语版"或"渲染日语和印尼语"或"渲染所有剩余语言"，Skill 才为指定 locale 跑 TTS + 时间轴 + 渲染。

这么做的原因：TTS 与渲染是最贵的步骤；把它压到译文确认后再做，能避免"中文版还没改好就先把 5 种语言全渲染了一遍"的浪费。详见 SKILL.md Stage 7.1。

**Q: 为什么 Pass 1 不顺手出一份"预览字幕"让我评审译文时也能看到时间感？**

A: 因为预览字幕会**误导**评审——它的时间轴是按"中文 timeline × locale 阅读速度系数"近似算的，不等于该 locale 经过 TTS 校准后的真实时间轴。你看到一个貌似正常的字幕，可能在 Pass 2 跑完 TTS 后整体偏移 15%。最干净的做法是：评审译文阶段只看纯 `.md` 文本，不引入伪时间轴。每个 locale 的真实时间轴在 Pass 2 跑 TTS 时才计算。

**Q: 我希望某个 locale 用与 master 不同的音色 / 风格，怎么办？**

A: Stage 0 Q5 里 `voice_per_locale` 字段就是为此设计——每个 locale 一个**自然语言风格描述**，例如 `ja-JP: 自然女声、丁寧体、中速`。Skill 不绑定具体引擎或 voice id，把这条描述作为 prompt 喂给 Agent 自带的 TTS。如果 Pass 1 跑完中文不满意，可以在 Pass 2 之前修改 `outputs/skill_config.json.voice_per_locale[<locale>]` 后再触发。

**Q: 文档原文是英文，但我希望中文为 master，可以吗？**

A: 可以。Stage 1 会自动检测 `source_lang`；如果与 `master_locale` 不一致，会提示"原文语言为 en-US，本次将以 zh-CN 作为 master 撰写概念图与分镜"。`outputs/source.md` 始终保留原文，concept_map / storyboard / narration 全部以 master_locale 撰写。en-US 译稿在 Stage 4.1.b 一并生成。

**Q: 我想加自己的 logo / 图片素材 / 背景音乐 / 字体，能加在哪里？**

A: 在 Stage 0 Q6 声明并提供路径，Skill 会按以下位置注入（详见 `references/capabilities.md` §5）：

- logo（PNG/SVG）：`outputs/remotion/src/assets/logo.{png,svg}`，商业主题自动启用右上角 120×120 安全区
- 用户图片：`outputs/remotion/src/assets/images/`，由 storyboard 的 `props.image_ref` 引用，Stage 5 用 `<Img src={staticFile(...)}>` 渲染
- 字体：`outputs/remotion/src/assets/fonts/`，覆盖 `theme.ts` 默认字体
- 背景音乐：`outputs/remotion/src/assets/bgm/`，全片混入 `<Audio volume={0.08}>`
- 音效：`outputs/remotion/src/assets/sfx/`，绑定到 storyboard 中的 `emphasis.trigger_keywords`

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

1. 看是哪条 key 溢出（错误信息会指出）；
2. 打开 `outputs/i18n/<locale>.json` 把该 key 改写得更短；
3. 重新触发该 locale 的 Pass 2（其他 locale 不需重跑）。

> 不要用减字号兜底——字号是主题统一资产，让一个 i18n 把字号砍掉会破坏品牌一致性。
