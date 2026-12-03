# Skill 能力清单（Stage 0 必须完整告知用户）

> 在 Stage 0 第一步，Agent **必须**把下面 7 项一次性铺给用户看，让用户清楚知道"我能选什么"，再开始问问题。不允许跳过、不允许折叠、不允许省略选项——这是用户感知 Skill 价值的入口；用户不知道有什么选项，就无法做出好选择。

---

## 1. 9 套内置主题

详见 `references/visual_design.md` §主题选型。

- **教育类（5）**：`serious-science` / `minimal` / `storytelling` / `dark-tech` / `paper-academic`
- **商业类（4）**：`product-launch` / `saas-clean` / `enterprise-blue` / `brand-vibrant`

> 选型提示：`product` 叙事弧必须搭配商业类主题；教育类主题用在产品官宣会显得"像教学视频"。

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

## 4. 多语言能力（默认五种 locale，可扩展）

- 默认五选：`zh-CN`（默认 master_locale）/ `en-US` / `ja-JP` / `ko-KR` / `id-ID`
- **默认策略**：master_locale 先定稿出 mp4，其他 locale 仅出 narration.md + i18n.json 评审；用户确认后再用自然语言（如「渲染日语版」）触发 Pass 2 的单 / 多 locale TTS + 渲染。
- 多语言细则见 `references/i18n_guidelines.md`。

## 5. 附加素材接入

- **品牌资产**：`logo`（PNG/SVG）、品牌主色、片头/片尾文案。
- **图片素材（用户提供）**：放 `outputs/remotion/src/assets/images/` 下，由 Stage 3 在 storyboard 中引用为 `props.image_ref`，Stage 5 通过 `<Img src={staticFile(...)}/>` 渲染；图片仅作"装饰 / 真实截图 / 隐喻物"之用，**不**替代视觉范式（不要"贴一张图就完事"）。
- **视频片段（用户提供，可选）**：仅允许在 hook / CTA 镜中作为背景使用，时长 ≤ 3 秒。
- **字体文件（用户提供，可选）**：覆盖 Skill 默认字体；放 `outputs/remotion/src/assets/fonts/`。
- **音乐（用户提供，可选）**：背景音乐放 `outputs/remotion/src/assets/bgm/`，由 Stage 5 加 `<Audio volume={0.08}>` 全片混入。
- **音效（用户提供，可选）**：放 `outputs/remotion/src/assets/sfx/`，绑定到具体 `emphasis` 触发关键词，由 Stage 3 在 storyboard 标注。

## 6. 节奏 / 可读性硬规则（自动生效）

> Stage 0 仍需告知用户它们存在并会自动生效；详细公式见 `references/timing_rules.md`。

- **Tight Timeline**：无长停顿、字幕严格对齐音轨。
- **Min Readable Time**：动画不闪现、关键元素稳定可读。
- **Motion-First**：无伪静止画面（每镜至少有一个正在发生的动效）。

## 7. 降级开关

- `narration: false`：纯无音轨字幕版（罕用，但保留）。
- 单 locale 模式：用户只想要一个语言时，整个国际化流程自动短路。

---

> Agent 把以上 7 项告知用户后，进入 Stage 0 的 7 个必问（受众 / 时长 / 主题 / 弧 / 语言 / 素材 / 讲解音轨），让用户作出具体选择。
