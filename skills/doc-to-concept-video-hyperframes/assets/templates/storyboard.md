# 分镜脚本（Storyboard）模板

> Stage 3 产物。每一镜必须挂到一个内置范式（见 references/scene_library.md）。
> 严禁出现 paradigm 字段为空、或 paradigm 不在范式库中的镜头。
> **单语言**：本文件以 `master_locale` 撰写一份；屏幕文本只通过 `screen_text_keys[].key` 引用，不写裸文案。其他 locale 的旁白与屏幕文本字典在 Stage 4.1.b 生成。
> **引擎**：本 storyboard 面向 HyperFrames（HTML + GSAP）渲染；motion 字段中的预设名映射到一组具名 GSAP tween（见 references/visual_design.md §动效资产库）。

## 元信息

- **engine**：`hyperframes`（固定值）
- **central_thesis**：[复制自 concept_map.md，master_locale 版本]
- **目标受众**：
- **目标时长**：[秒]
- **fps**：30
- **resolution**：1920x1080
- **theme**：[serious-science / minimal / storytelling / dark-tech / paper-academic / product-launch / saas-clean / enterprise-blue / brand-vibrant]
  > 教育类前 5 个，商业类后 4 个。详细色板见 references/visual_design.md §主题选型。
- **narrative_arc**：[explainer / compare / evolution / decision / product]
  > 选择依据见 references/narrative_arcs.md。`product` 弧必须搭配商业类主题。
- **narration**：[true（默认）/ false]
- **master_locale**：[必填，本文件 narration / props.text 的撰写语言，如 `zh-CN`]
- **target_locales**：[必填数组，如 `["zh-CN", "en-US", "ja-JP", "ko-KR", "id-ID"]`]
- **voice_per_locale**：[字典，每 locale 一段自然语言风格描述]
  ```json
  {
    "zh-CN": "中性女声、中速、科普口播感",
    "en-US": "Neutral female, conversational, mid-pace",
    "ja-JP": "自然な女性ボイス、です・ます調、中速"
  }
  ```
  > 不绑定具体引擎或 voice id；Agent 在 Stage 5.1 / Pass 2 调用其自带 TTS 时把对应 locale 的描述作为提示词。

## 叙事弧概览

> 按所选 arc 写一段 4–6 行的"剧情纲要"，让人一眼看完知道这视频在讲什么。

```
Hook —— ...
痛点 —— ...
定义 —— ...
拆解 —— ...
类比 —— ...
应用 —— ...
锚点 —— ...
```

## 分镜表

每一镜单独成节。`paradigm` 必须从下列枚举选：
`flow / architecture / stack / compare / code_walk / metaphor / chart / timeline / concept_card`

每一镜必须填 `motion` 字段（动效编排）。预设清单见 `references/visual_design.md` §动效资产库。
**禁止** motion.entry 留空、`duration_sec ≥ 4` 时 motion.idle 留空（除非显式写 `none-with-reason` 并说明理由）。
> motion 预设名直接映射到 GSAP tween：每个预设在 `references/visual_design.md` §动效资产库中给出 `gsap.from / gsap.to / gsap.fromTo` 模板代码，scene HTML 的 `<script>` 段必须严格按此实现，禁止 ad-hoc tween。

每一镜必须填 `key_elements` 字段（关键元素最小可读时长）。最小停留下限见 `references/timing_rules.md` §2 / `references/visual_design.md` §最小可读时长。
**禁止** `key_elements` 留空（即便最简单的 hook 镜也必须把标题列为 key element）。装饰性元素（粒子、光晕、底纹）不进此清单。
> GSAP 落地：每条 key_element 在 scene 的 sub-timeline 里必须有显式 `tl.set(el, {}, "+=<min_stay_ms / 1000>")` 占位段，确保 entry 完成后画面稳定停留至少这么久才允许触发 exit。

每一镜必须填 `screen_text_keys` 字段（屏幕上所有可见文案的 i18n key 列表，不含旁白与字幕）。**禁止**在 `props` 里直接写裸文案——所有可见文字都必须通过 `screen_text_keys[].key` 引用。约束规范见 `references/i18n_guidelines.md` §6 屏幕文本版面约束。
`kind` 枚举：`title / subtitle / label / button / caption_static / number_unit / brand`。`brand` 类（产品名 / 商标）通常各 locale 共享同一文案。
> HyperFrames 落地：每个 key 对应 scene HTML 中的一个 `<span data-i18n-key="<key>"></span>` 占位元素，由 `scripts/build-i18n.mjs` 在 Stage 5.3 装配 `index.<locale>.html` 时把 `textContent` 替换为 `outputs/i18n/<locale>.json` 中的字符串。

---

### S01 — Hook

- **goal**（一句话）：让观众在 3 秒内意识到"这件事跟我有关 / 反直觉 / 值得继续看"。
- **paradigm**：`concept_card` 或 `metaphor`（推荐）
- **props**：
  ```json
  {
    "title_key": "S01.title",
    "subtitle_key": "S01.subtitle",
    "background": "particles | gradient | image"
  }
  ```
  > 注意：所有"会出现在屏幕上的文案"用 `*_key` 引用 `screen_text_keys` 中的 key，**不要**写裸字符串。
- **narration**（master_locale）：[1 句，≤ 30 字]
- **duration_sec**：3
- **transition_in**：cut
  > 映射到 HyperFrames：`cut` 不加额外 tween；其他取值见 `references/visual_design.md` §转场。
- **motion**：
  ```json
  {
    "entry": "scale-in + staggered",
    "idle": "none-with-reason: hook 仅 3 秒，等同于一次入场动画即可",
    "emphasis": [{ "trigger_keyword": "...", "preset": "glow-burst" }],
    "exit": "fade-out-soft"
  }
  ```
- **key_elements**：
  ```json
  [
    { "id": "S01.title", "kind": "title", "min_stay_ms": 2000, "bind_caption_id": "S01.cap1" }
  ]
  ```
- **screen_text_keys**：
  ```json
  [
    { "key": "S01.title", "master_text": "为什么 Raft 比 Paxos 更被广泛采用？", "kind": "title", "max_chars_per_locale": { "zh-CN": 14, "en-US": 28, "ja-JP": 14, "ko-KR": 18, "id-ID": 30 } },
    { "key": "S01.subtitle", "master_text": "—— 一个 5 分钟看懂的共识算法对比", "kind": "subtitle" }
  ]
  ```
- **来源（concept_map id）**：—

---

### S02 — 痛点 / 共同问题

- **goal**：
- **paradigm**：`compare` 或 `chart`
- **props**：
  ```json
  { ... 根据所选 paradigm 在 scene_library.md 中查 props 协议 }
  ```
- **narration**：
- **caption**：
- **duration_sec**：
- **transition_in**：fade
- **motion**：
  ```json
  {
    "entry": "staggered slide-in",
    "idle": "line-pulse",
    "emphasis": [{ "trigger_keyword": "...", "preset": "flash-highlight" }],
    "exit": "dissolve"
  }
  ```
- **key_elements**：
  ```json
  [
    { "id": "S02.col_left",  "kind": "compare_col", "min_stay_ms": 2000, "bind_caption_id": "S02.cap1" },
    { "id": "S02.col_right", "kind": "compare_col", "min_stay_ms": 2000, "bind_caption_id": "S02.cap2" }
  ]
  ```
- **来源（concept_map id）**：

---

### S03 — 概念定义

- **goal**：让观众第一次明确知道"X 是什么"。
- **paradigm**：`concept_card`
- **props**：
  ```json
  {
    "title_key": "S03.term",
    "definition_key": "S03.definition",
    "highlight_keyword_key": "S03.highlight"
  }
  ```
- **narration**：
- **duration_sec**：5
- **transition_in**：slide-left
- **motion**：
  ```json
  {
    "entry": "fade-up",
    "idle": "glow-breath",
    "emphasis": [
      { "trigger_keyword": "[term]", "preset": "underline-sweep" },
      { "trigger_keyword": "[关键定义短语]", "preset": "scale-pulse" }
    ],
    "exit": "fade-out-soft"
  }
  ```
- **key_elements**：
  ```json
  [
    { "id": "S03.term",       "kind": "title",      "min_stay_ms": 2000, "bind_caption_id": "S03.cap1" },
    { "id": "S03.definition", "kind": "long_text",  "min_stay_ms": 2500, "bind_caption_id": "S03.cap2" }
  ]
  ```
- **来源**：C01

---

### S04...Sxx — 拆解 / 类比 / 演示 / 对比 ...

> 继续按 narrative_arc 推进。每镜遵守同样字段，**含 `motion`**。

---

### Sxx — 锚点 / 总结

- **goal**：把 central_thesis 印进观众脑子里。
- **paradigm**：`concept_card`
- **props**：
  ```json
  {
    "title_key": "Sxx.thesis",
    "credit_key": "Sxx.credit"
  }
  ```
- **duration_sec**：4
- **transition_in**：fade
- **motion**：
  ```json
  {
    "entry": "fade-up",
    "idle": "particle-drift",
    "emphasis": [],
    "exit": "fade-out-soft"
  }
  ```
- **key_elements**：
  ```json
  [
    { "id": "Sxx.thesis", "kind": "title", "min_stay_ms": 3000, "bind_caption_id": "Sxx.cap1" }
  ]
  ```

---

## 节奏校验（Stage 3 末尾必填）

- **合计时长**：sum(duration_sec) = ___ 秒
- **目标偏差**：(合计 - 目标) / 目标 = ___ %（必须 ≤ ±10%）
- **范式分布**：每种 paradigm 出现次数（避免某一种连续 ≥ 4 次）
- **平均单镜时长**：___ 秒（建议 3–10 秒，长于 12 秒考虑拆分）

## 反模式自检

- [ ] 没有任何镜头的 narration 是直接复制原文段落
- [ ] 没有任何镜头超过 12 秒
- [ ] 没有同一范式连续 ≥ 4 镜
- [ ] 关键术语首次出现都用了 concept_card / 高亮强调
- [ ] 至少有 1 个 metaphor 镜（没有的话主动加，否则视频会枯燥）
- [ ] 每镜 narration 都是 TTS 友好的纯文本（无 Markdown 列表 / 强调标记 / 代码块）
- [ ] narration 单镜 ≤ 60 字（中文）或 ≤ 30 词（英文），超过的拆成两镜或两句
- [ ] 每镜 `motion.entry / idle / emphasis / exit` 四字段齐全（idle 在 duration_sec ≥ 4 时不得为 none）
- [ ] 每镜 `key_elements` 非空，且每条都填了 `id / kind / min_stay_ms / bind_caption_id`
- [ ] **Tight Timeline 预检**：单镜 `duration_sec * 1000 - est_narration_ms` 的差值 ≤ 800ms（差距太大 → TTS 后会出现长 freeze_tail，建议拆镜或合并）
- [ ] **Min Readable Time 预检**：每个 `key_element` 的 `min_stay_ms + 入场预设的 entry_ms 下限 + 200ms（退场缓冲）≤ duration_sec * 1000`，否则要么放大该镜 duration_sec、要么换更短的入场预设、要么把元素 kind 降级到更宽松的一档
- [ ] **HyperFrames 预检**：每镜 motion 的 4 个预设名都能在 `references/visual_design.md` §动效资产库的 GSAP 预设字典中查到；找不到则要么改用就近预设，要么向字典追加新预设并补全 tween 模板。

## narration 写作约束（Stage 4.1 抽取 narration.md 与 5.1 TTS 合成的前提）

- 单镜 narration ≤ 60 字（中文）或 ≤ 30 词（英文）；超过必拆。
- 第二人称、口语化（"我们""你看"），避免书面语（"该方案""综上所述""如下所示"）。
- 不要写 Markdown 标记、emoji、代码块——TTS 不会念，只会变成语音里的怪音节。
- 同一镜内的 narration 与 caption 文本**必须完全一致**（Stage 4.3 派生 caption 时直接拷贝 narration）。
- 字幕跟 TTS 音轨严格对齐由 Stage 4.2 + 4.3 + 5.1 流程保证；分镜阶段只需保证 narration 文本本身正确即可。
