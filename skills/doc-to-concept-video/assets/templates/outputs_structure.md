# outputs 目录结构（doc-to-concept-video）

> 本 Skill 默认走 **Pass 1（仅 master_locale 完整渲染）+ Pass 2（其他 locale 按需触发）** 两阶段；下面的目录树同时标注每个产物属于哪一阶段。

```text
outputs/
  source.md                     # Stage 1 去噪后的纯概念正文（唯一事实源；保留原文，不翻译）
  skill_config.json             # Stage 0：用户的 7 项决策（受众/时长/主题/弧/locales/素材/讲解）+ source_lang 等，全程引用
  concept_map.md                # Stage 2：实体 / 关系 / 对比 / 类比 / 优先级（单语言，master_locale）
  storyboard.md                 # Stage 3：叙事弧 + 分镜（单语言，master_locale；屏幕文本仅引用 i18n key）
  i18n/                         # Pass 1：所有 target_locale 的屏幕文本字典（不含旁白与字幕）
    zh-CN.json
    en-US.json
    ja-JP.json
    ko-KR.json
    id-ID.json
  script/
    narration.zh-CN.md          # Pass 1（Stage 4.1.a）：master_locale 的旁白
    narration.en-US.md          # Pass 1（Stage 4.1.b）：译文，仅供评审；不出 captions/audio
    narration.ja-JP.md          # 同上
    narration.ko-KR.md          # 同上
    narration.id-ID.md          # 同上
    timeline.zh-CN.json         # Pass 1（Stage 4.2 + 5.1 回写）：master_locale 的时间真值
    captions.zh-CN.json         # Pass 1（Stage 4.3）：master_locale 字幕
    captions.zh-CN.srt          # Pass 1（可选）：上传平台用
    # —— 以下文件仅在 Pass 2 被触发的 locale 才产生 ——
    timeline.ja-JP.json         # Pass 2（Stage 7.1）：日语版的时间真值
    captions.ja-JP.json         # Pass 2：日语字幕
    captions.ja-JP.srt          # Pass 2（可选）
    timeline.id-ID.json         # Pass 2 触发后产
    captions.id-ID.json
    captions.id-ID.srt
    tts_errors.zh-CN.md         # 可选：Pass 1 master_locale TTS 失败的场景清单
    tts_errors.<locale>.md      # 可选：Pass 2 失败时生成
  remotion/                     # Stage 5：可渲染的 Remotion 工程（locale-neutral 代码）
    package.json
    remotion.config.ts
    tsconfig.json
    src/
      index.ts                  # registerRoot
      Root.tsx                  # 注册多个 Composition：每个 target_locale 一个 MainVideo.<locale>
      Video.tsx                 # 顶层装配，接收 locale prop；按 timeline.<locale>.json 串联场景
      theme.ts                  # 颜色 / 字体（按 locale 动态加载）/ 动效曲线
      i18n.ts                   # import outputs/i18n/<locale>.json，提供 t(locale, key)
      scenes/
        S01_Hook.tsx            # 场景代码 100% locale-neutral：所有可见文案通过 t(key) 读取
        S02_Pain.tsx
        S03_Define.tsx
        ...                     # 每个 scene_id 一个文件
      components/               # 复用：Card / Arrow / CodeLine / Badge / CaptionBar ...
      paradigms/                # 9 类范式的实现（locale-neutral）
        Flow.tsx
        Architecture.tsx
        Stack.tsx
        Compare.tsx
        CodeWalk.tsx
        Metaphor.tsx
        Chart.tsx
        Timeline.tsx
        ConceptCard.tsx
      assets/
        logo.svg                # 用户提供
        audio/
          zh-CN/                # Pass 1 产物
            S01.mp3
            S02.mp3
            ...
          ja-JP/                # Pass 2 触发后才出现
            S01.mp3
            ...
          id-ID/                # Pass 2 触发后才出现
            ...
        images/                 # 用户提供的图片素材（locale-neutral）
        fonts/                  # 用户提供的字体（覆盖 theme.ts 默认）
        bgm/                    # 用户提供的背景音乐
        sfx/                    # 用户提供的音效（绑定到 storyboard 的 emphasis.trigger_keywords）
  exports/
    final.zh-CN.mp4             # Pass 1：master_locale 终片
    poster.zh-CN.png            # Pass 1
    final.ja-JP.mp4             # Pass 2 触发后产
    poster.ja-JP.png            # Pass 2
    final.id-ID.mp4             # Pass 2 触发后产
    poster.id-ID.png            # Pass 2
    chapters/                   # 可选：分章节切片
      <locale>/
        S01.mp4
        ...
```

## 说明

- **唯一事实源**：`source.md`（去噪原文）/ `concept_map.md`（实体）/ `storyboard.md`（分镜）三件套是单语言的，永远以 `master_locale` 撰写；其他 locale 的内容只活在 `i18n/<locale>.json` 与 `script/narration.<locale>.md` 中。
- **iteration 入口**：用户的修改请求应优先回到 `storyboard.md`（影响视觉/分镜/动效）或 `narration.<locale>.md` / `i18n/<locale>.json`（仅影响某语言文案），不要直接改 Remotion 代码或 captions.json（前者会失同步，后者会被 Stage 4.3 重派生覆盖）。
- **paradigms / scenes 分离**：前者是范式的可复用实现，后者是该范式在本视频中的一次具体实例。
- **不会出现**：`videos/`、`screenshots/`、`record-video.js`、`tests/` 等目录——本 Skill 不录屏、不操作浏览器。
- **Per-locale Timeline 单一真值**：`script/timeline.<locale>.json` 是该 locale 讲解音轨与字幕共同遵循的唯一时间源；`Video.tsx`、`<Audio>`、`<CaptionBar>` 三层都从它取 `from_frame / to_frame`，禁止任何一层独立估时。每个 locale 的 timeline 独立计算，不得用 master_locale 缩放近似。
- **Locale-Neutral Visuals**：`src/scenes/*.tsx` 与 `src/paradigms/*.tsx` 中**禁止**出现任何中文 / 英文 / 日韩印尼裸文案；所有可见文字必须通过 `t(locale, key)` 读取 `outputs/i18n/<locale>.json`。Stage 5.4 的 i18n 完整性自检会扫描场景代码与字典做集合差校验。
- **降级形态**：
  - `narration: false`（用户在 Stage 0 显式设置）：`audio/` 目录与 `captions.<locale>.json` 都不会产出，`final.<locale>.mp4` 是裸视频；此时 `narration.<locale>.md` 仅作为留档不被消费。
  - 单 locale 模式（`target_locales = [master_locale]`）：`i18n/` 目录只有一份字典；不出现 `MainVideo.<other_locale>` Composition；Stage 7.1 Pass 2 流程整个跳过。
