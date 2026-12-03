# outputs 目录结构（doc-to-concept-video-hyperframes）

> 本 Skill 默认走 **Pass 1（仅 master_locale 完整渲染）+ Pass 2（其他 locale 按需触发）** 两阶段；下面的目录树同时标注每个产物属于哪一阶段。
> 引擎：HyperFrames（HTML + GSAP）。与 Remotion 版的最大差异在 `outputs/hyperframes/` 子树（HTML 取代 React，build-i18n.mjs 取代 React Composition 装配）。

```text
outputs/
  source.md                     # Stage 1 去噪后的纯概念正文（唯一事实源；保留原文，不翻译）
  skill_config.json             # Stage 0：用户的 7 项决策（受众/时长/主题/弧/locales/素材/讲解）+ source_lang 等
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
    timeline.zh-CN.json         # Pass 1（Stage 4.2 + 5.1 回写）：master_locale 的时间真值（from_sec / to_sec 浮点秒）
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
  hyperframes/                  # Stage 5：可渲染的 HyperFrames 工程（locale-neutral 源码）
    package.json                # 由 `npx hyperframes init` 生成；含 hyperframes / gsap 等依赖
    hyperframes.config.json     # 默认 fps / 输出目录 / Chrome 路径覆盖
    index.template.html         # 主模板（不直接渲染；带 {{...}} 占位符）
    index.zh-CN.html            # Pass 1：master_locale 的根 composition（由 build-i18n.mjs 装配）
    index.<locale>.html         # Pass 2 触发后产
    scripts/
      build-i18n.mjs            # 把 outputs/i18n/<locale>.json + captions.<locale>.json + timeline.<locale>.json 注入主模板
      timeline-builder.mjs      # （可选）单独的根 timeline 拼接逻辑，被 build-i18n.mjs 调用
    scenes/                     # 每个 scene_id 一个 HTML 子合成（locale-neutral，全部用 data-i18n-key）
      S01_concept_card.html     # 文件名约定：S<id>_<paradigm>.html
      S02_compare.html
      S03_concept_card.html
      ...
    paradigms/                  # 9 类范式的可复用 HTML + GSAP 片段（被 scenes 引用为模板）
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
      base.css                  # reset / 全局排版 / clip 安全样式 / .caption 默认样式
      themes/
        serious-science.css     # 主题 = 一组 CSS 变量（--bg / --fg / --accent / --font-sans 等）
        minimal.css
        storytelling.css
        dark-tech.css
        paper-academic.css
        product-launch.css
        saas-clean.css
        enterprise-blue.css
        brand-vibrant.css
      fonts.zh-CN.css           # 每 locale 的字体加载（@font-face 或 @import）
      fonts.en-US.css
      fonts.ja-JP.css
      fonts.ko-KR.css
      fonts.id-ID.css
    assets/
      logo.svg                  # 用户提供
      audio/
        zh-CN/                  # Pass 1 产物
          S01.mp3
          S02.mp3
          ...
        ja-JP/                  # Pass 2 触发后才出现
          S01.mp3
          ...
      images/                   # 用户提供的图片素材（locale-neutral）
      fonts/                    # 用户提供的字体（覆盖 styles/fonts.<locale>.css 默认）
      bgm/                      # 用户提供的背景音乐
      sfx/                      # 用户提供的音效（绑定到 storyboard 的 emphasis.trigger_keywords）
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
- **iteration 入口**：用户的修改请求应优先回到 `storyboard.md`（影响视觉/分镜/动效）或 `narration.<locale>.md` / `i18n/<locale>.json`（仅影响某语言文案），不要直接改 `index.<locale>.html`（会被 `build-i18n.mjs` 覆盖）或 `captions.<locale>.json`（会被 Stage 4.3 重派生覆盖）；`scenes/*.html` 与 `paradigms/*.html` 是模板代码，只在 storyboard 改动时按映射规则同步更新。
- **paradigms / scenes 分离**：前者是范式的可复用实现（HTML + 对应 GSAP timeline 片段），后者是该范式在本视频中的一次具体实例（替换为本视频的 i18n key 与具体数据）。
- **不会出现**：`videos/`、`screenshots/`、`record-video.js`、`tests/` 等目录——本 Skill 不录屏、不操作真实浏览器；HyperFrames 的预览/渲染都通过 `npx hyperframes preview/render` 自动管理无头 Chrome，不需要手写 Playwright 脚本。
- **Per-locale Timeline 单一真值**：`script/timeline.<locale>.json` 是该 locale 讲解音轨与字幕共同遵循的唯一时间源；`index.<locale>.html` 中所有 `data-start / data-duration` 都从它派生（`from_sec / to_sec` → `data-start / data-duration`），禁止任何 clip 独立估时。每个 locale 的 timeline 独立计算，不得用 master_locale 缩放近似。
- **Locale-Neutral Visuals**：`scenes/*.html` 与 `paradigms/*.html` 中**禁止**出现任何中文 / 英文 / 日韩印尼裸文案；所有可见文字必须以 `<span data-i18n-key="<key>"></span>` 占位，由 `scripts/build-i18n.mjs` 在装配时按 `outputs/i18n/<locale>.json` 注入。Stage 5.4 的 i18n 完整性自检会扫描 scenes 与字典做集合差校验。
- **GSAP timeline 注册约定**：每个 scene HTML 内部 `<script>` 注册一个 sub-timeline 到 `window.__timelines["<scene_id>"]`（必须 `{ paused: true }`）；根 `index.<locale>.html` 的 `<script>` 创建根 timeline 并依次 `tl.add(window.__timelines["S01"], <S01.from_sec>)`，最终注册到 `window.__timelines["main"]`。HyperFrames 的 seek 引擎会按 `frame = floor(time * fps)` 在根 timeline 上 seek 帧。
- **降级形态**：
  - `narration: false`（用户在 Stage 0 显式设置）：`audio/` 目录与 `captions.<locale>.json` 都不会产出，`final.<locale>.mp4` 是裸视频；`build-i18n.mjs` 会跳过 NARRATION_AUDIO 与 CAPTIONS 段；`narration.<locale>.md` 仅作为留档不被消费。
  - 单 locale 模式（`target_locales = [master_locale]`）：`i18n/` 目录只有一份字典；`fonts.*.css` 也只生成一份；不出现 `index.<other_locale>.html`；Stage 7.1 Pass 2 流程整个跳过。
