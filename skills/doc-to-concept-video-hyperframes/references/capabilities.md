# Skill 能力清单（Stage 0 必须完整告知用户）

> 在 Stage 0 第一步，Agent **必须**把下面 7 项一次性铺给用户看，让用户清楚知道"我能选什么"，再开始问问题。不允许跳过、不允许折叠、不允许省略选项——这是用户感知 Skill 价值的入口；用户不知道有什么选项，就无法做出好选择。

> 引擎：`hyperframes`（HTML + GSAP，由 HeyGen 开源；用无头 Chrome 帧捕获 + FFmpeg 编码）。本 Skill 不依赖 Remotion / React / Playwright；Agent 直接产出 HTML + CSS + GSAP。

---

## 1. 9 套内置主题

详见 `references/visual_design.md` §主题选型。

- **教育类（5）**：`serious-science` / `minimal` / `storytelling` / `dark-tech` / `paper-academic`
- **商业类（4）**：`product-launch` / `saas-clean` / `enterprise-blue` / `brand-vibrant`

> 选型提示：`product` 叙事弧必须搭配商业类主题；教育类主题用在产品官宣会显得"像教学视频"。
> 主题在 HyperFrames 中以一组 CSS 变量呈现（`outputs/hyperframes/styles/themes/<theme>.css`），切换主题不改任何 HTML / JS。

## 2. 5 种叙事弧

详见 `references/narrative_arcs.md`。

- `explainer`（科普弧）：hook → 痛点 → 定义 → 拆解 → 类比 → 应用 → 锚点
- `compare`（对比弧）：共同问题 → 各自答案 → 维度对比 → 适用场景 → 推荐
- `evolution`（演化弧）：起点 → 困境 → 迭代 → 现状 → 趋势
- `decision`（决策弧）：约束 → 候选 → 权衡 → 选择 → 后果
- `product`（产品介绍弧）：场景 hook → Before 痛点 → 一句话价值 → 核心功能 → After 收益 → 信任背书 → CTA

## 3. 9 种视觉范式

详见 `references/scene_library.md`。每镜必须从中选一个，禁止自由发挥。

`flow` / `architecture` / `stack` / `compare` / `code_walk` / `metaphor` / `chart` / `timeline` / `concept_card`

每个范式提供一份可复制的 HTML 结构 + 对应 GSAP timeline `<script>` 片段；也允许通过 `npx hyperframes add <block>` 引入 HyperFrames Catalog 中的现成 block（如 `data-chart` / `swiss-grid` / `nyt-graph` / `kinetic-captions` / `shader-transitions` / `flash-through-white`）作为某一镜的 paradigm_extension。

## 4. 多语言能力（默认五种 locale，可扩展）

- 默认五选：`zh-CN`（默认 master_locale）/ `en-US` / `ja-JP` / `ko-KR` / `id-ID`
- **默认策略**：master_locale 先定稿出 mp4，其他 locale 仅出 narration.md + i18n.json 评审；用户确认后再用自然语言（如「渲染日语版」）触发 Pass 2 的单 / 多 locale TTS + 渲染。
- 多语言细则见 `references/i18n_guidelines.md`。
- 落地：每个 locale 一个独立的 `outputs/hyperframes/index.<locale>.html`，由 `scripts/build-i18n.mjs` 装配（共享同一份 `scenes/*.html` + `paradigms/*.html` + `styles/`）。

## 5. 附加素材接入

- **品牌资产**：`logo`（PNG/SVG）、品牌主色、片头/片尾文案。
- **图片素材（用户提供）**：放 `outputs/hyperframes/assets/images/` 下，由 Stage 3 在 storyboard 中引用为 `props.image_ref`，Stage 5 通过原生 `<img src="assets/images/...">` 渲染；图片仅作"装饰 / 真实截图 / 隐喻物"之用，**不**替代视觉范式（不要"贴一张图就完事"）。
- **视频片段（用户提供，可选）**：仅允许在 hook / CTA 镜中作为背景使用，时长 ≤ 3 秒；以 `<video class="clip" data-start data-duration data-track-index="0" src="assets/videos/...">` 形式挂入。
- **字体文件（用户提供，可选）**：覆盖 Skill 默认字体；放 `outputs/hyperframes/assets/fonts/`，并在 `outputs/hyperframes/styles/fonts.<locale>.css` 中以 `@font-face` 引用。
- **音乐（用户提供，可选）**：背景音乐放 `outputs/hyperframes/assets/bgm/`，由 Stage 5 加 `<audio class="clip" data-start="0" data-duration="<total_sec>" data-track-index="3" data-volume="0.08" src="assets/bgm/...">` 全片混入。
- **音效（用户提供，可选）**：放 `outputs/hyperframes/assets/sfx/`，绑定到具体 `emphasis` 触发关键词，由 Stage 3 在 storyboard 标注；以 `<audio class="clip" data-track-index="2 或 3 之外的空轨">` 形式挂入并由对应 scene 的 GSAP timeline 触发可见性。

## 6. 节奏 / 可读性硬规则（自动生效）

> Stage 0 仍需告知用户它们存在并会自动生效；详细公式见 `references/timing_rules.md`。

- **Tight Timeline**：无长停顿、字幕严格对齐音轨。
- **Min Readable Time**：动画不闪现、关键元素稳定可读（GSAP timeline 中以 `tl.set(el, {}, "+=<min_stay_sec>")` 占位段落实）。
- **Motion-First**：无伪静止画面（每镜至少有一个正在发生的 GSAP tween 或循环动效）。

## 7. 降级开关

- `narration: false`：纯无音轨字幕版（罕用，但保留）。
- 单 locale 模式：用户只想要一个语言时，整个国际化流程自动短路。

---

## 外部能力（依赖工具）

- **Node.js ≥ 22**（HyperFrames 官方要求）
- **FFmpeg**（HyperFrames 渲染管线 + 音频后处理；同时用于 TTS 时长读取）
- **Chrome / Chromium**（HyperFrames 用无头 Chrome 做帧捕获；缺失会自动下载 chrome-headless-shell）
- `npx hyperframes`（lint / preview / render / still / init / add）
- **TTS**：调用 Agent 自带的语音合成工具；不绑定具体引擎或 voice id。
- **音频时长读取**：用 `ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 <file>` 取得 TTS 实测秒数（替代旧版 `getAudioDurationInSeconds`）；写入 `outputs/script/timeline.<locale>.json` 的 `audio_clip_duration_ms`。
- **GSAP**：通过 CDN `<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>` 引入；推荐固定到 `gsap@3.12+`。

---

> Agent 把以上 7 项告知用户后，进入 Stage 0 的 7 个必问（受众 / 时长 / 主题 / 弧 / 语言 / 素材 / 讲解音轨），让用户作出具体选择。
