# 节奏与可读性硬规则（详细公式）

本文档是 SKILL.md §核心原则中三条硬规则——**Tight Timeline / Min Readable Time / Motion-First**——的细则与公式实现。Agent 在 Stage 4.2 / 5.1 / 6 自检环节必须打开本文件查证具体阈值。

> 引擎：HyperFrames（HTML + GSAP）。所有时间单位统一为**秒**（小数，3 位精度），由 HyperFrames 渲染器内部按 `frame = floor(time * fps)` 离散化（默认 fps=30）。涉及"帧"的计量已全部换算为秒；旧 30fps 表达如 `90 帧` 改写为 `3.0s`。

---

## 1. Tight Timeline（紧凑时间轴）

默认按"实测音轨 + 极小过渡 padding"贴靠成片时间轴，禁止用未经 TTS 校准的预估时长去填长场景，禁止"音已念完、画面还死撑"造成长停顿。

### 1.1 音频驱动（audio-led）

Stage 5.1 TTS 合成后：

```
final_dur_ms = audio_clip_duration_ms + transition_padding_ms
transition_padding_ms = clamp(audio_clip_duration_ms * 0.05, 200, 400)
                      # 大约音频长度的 5%，下限 200ms 上限 400ms
                      # 给转场动画与呼吸感留位，但绝不超过 500ms 上限
```

Stage 4.2 的 `duration_sec` 仅用作 TTS 之前的"估算骨架"，**不得**作为最终成片时长依据。

### 1.2 静默上限（silence cap）

- 单个场景内 `freeze_tail_ms ≤ 500ms`
- 连续两个场景之间的总静默（前镜尾 silence + 转场 + 后镜首 silence）≤ 800ms
- 整片累计静默时长 ≤ 总时长的 10%

任一项越界 → 视为节奏失败，必须重新分镜或重写 narration（拆短句、合并 P2 镜头）。

### 1.3 强制重派生

Stage 5.1 TTS 完成 → 用 `ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 <file>` 读出实测时长 → 回写 `audio_clip_duration_ms` → **无条件**重跑 Stage 4.2（重算 `final_dur_ms`、`from_sec/to_sec`） → **无条件**重跑 Stage 4.3（重派生 captions）→ Stage 5.3 重跑 `node scripts/build-i18n.mjs --locale=<locale>`，让 `index.<locale>.html` 的 `data-start / data-duration` 与 GSAP 根 timeline 同步刷新。

不再用"实测 vs 估算偏差 > 1.2x 才重算"这种条件分支——条件分支会漏掉"音频比估算短"的常见情形，正是字幕滞后 + 长停顿的根因。

### 1.4 `narration: false` 情形

仍按 storyboard `duration_sec` 直接成时间轴（无音轨），但 `freeze_tail_ms` 必须 = 0（既然没音轨，就别人为加静默）。

### 1.5 完整时长公式

```
# 估算骨架（Stage 4.2 第一次，TTS 之前）：
est_dur_ms[i]   = max(storyboard.duration_sec[i] * 1000, est_narration_ms[i])
final_dur_ms[i] = est_dur_ms[i]
freeze_tail_ms[i] = 0     # estimate-only 阶段恒为 0，禁止人为加静默

# 音频回写（Stage 4.2 第二次，TTS 之后由 Stage 5.1 触发）：
transition_padding_ms[i] = clamp(audio_clip_duration_ms[i] * 0.05, 200, 400)
final_dur_ms[i] = audio_clip_duration_ms[i] + transition_padding_ms[i]
freeze_tail_ms[i] = max(0, final_dur_ms[i] - audio_clip_duration_ms[i])
assert freeze_tail_ms[i] <= 500, "违反 Tight Timeline 静默上限"
```

- **画面 ≥ 音频** 的情形：直接按音频 + padding 收紧；如果业务上需要画面停留更久，允许 storyboard 在该镜显式声明 `hold_visual_after_audio_ms` 字段（≤ 1500ms），Stage 4.2 在第二次回写时把该值并入 `freeze_tail_ms`，但 `freeze_tail_ms` 仍受 800ms 硬上限约束。
- **画面 < 音频** 的情形：按音频 + padding 自然延长画面，不再用 `>1.2x` 阈值——任何差异都重新派生。

---

## 2. Min Readable Time（最小可读时长）

动效是为了"看懂"，不是为了"看见就消失"。任何带有可读语义的元素（文字、图表数值、关键节点、术语标签），从入场动画**完成**那一刻起，必须在画面上保持稳定可读至少一段时间，否则观众反应不过来。

### 2.1 元素类最小停留时长（measured from entry-end → exit-start）

| 元素类型 | 最小停留 | 备注 |
|---|---|---|
| 标题 / 金句 / 中心思想 | ≥ 2.0s | |
| 正文短文本（≤ 12 字） | ≥ 1.5s | |
| 正文长文本（> 12 字） | ≥ 2.5s | 建议按 `0.25s × 字数 / 6` 自适应延长 |
| 图表最终态（数字 / 柱状高度稳定后） | ≥ 2.5s | |
| 代码行（code_walk 当前高亮行） | ≥ 2.0s | |
| 时间轴 / 流程图节点（首次出现） | ≥ 1.2s | |
| 装饰性元素（粒子、光晕、底纹） | 不受约束 | |

详细各类元素的最小停留参数见 `references/visual_design.md` §最小可读时长 §7.1。

**HyperFrames 落地（GSAP timeline）**：每个 key element 的 sub-timeline 必须有显式三段结构：

```js
// scenes/Sxx_*.html 内的 <script>
const tl = gsap.timeline({ paused: true });

// (1) 入场
tl.from('.scene .title', { opacity: 0, y: 20, duration: 0.6, ease: 'power2.out' }, 0);

// (2) 占位段：保证最小停留（标题 ≥ 2.0s）
tl.set('.scene .title', {}, '+=2.0');

// (3) 退场
tl.to('.scene .title', { opacity: 0, duration: 0.3, ease: 'power1.in' });

window.__timelines = window.__timelines || {};
window.__timelines["Sxx"] = tl;
```

少了第 (2) 步的 `tl.set` 占位段就会出现"入场刚结束就退场"的闪现。

### 2.2 入场动效不得"闪现"

禁止 ≤ 0.267s（≈ 8 帧 @30fps）的 typewriter / number-tick / fade —— 太快观众看不清第一个字符或第一个数字；最小入场时长见 `references/visual_design.md` §动效资产库。

特殊例外（必须按内容长度自适应）：
- `typewriter`：每汉字 ≥ 60ms，末字符后再 stay ≥ 1000ms。
- `number-tick`：总滚动 `clamp(位数 × 120ms, 600ms, 1500ms)`，滚完 stay ≥ 1500ms。

### 2.3 退场不得抢词

当一镜的 narration 还在念到某个关键元素的关键词时，禁止该元素提前 fade-out / scale-down。退场动画必须发生在"该元素对应 narration 子句已念完后 ≥ 200ms"。

实现：Storyboard 用 `key_elements[].bind_caption_id` 绑定到 captions.json 的某条 caption，Stage 5.3 装配 `index.<locale>.html` 时反查该 caption `to_sec + 0.2s` 作为退场起始下限；scene 的 sub-timeline 在该时刻之前必须保持 `tl.set` 占位。

### 2.4 数据 / 列表 staggered 时

相邻子元素的入场起始间隔 ≥ 100ms 且 ≤ 220ms（太密 = 一片闪烁；太稀 = 拖节奏）。在 GSAP 中通过 `stagger` 参数实现：

```js
tl.from('.scene .item', {
  opacity: 0,
  y: 16,
  duration: 0.4,
  ease: 'power2.out',
  stagger: 0.12,   // 0.12s 间隔；范围 0.10–0.22 之间
}, 0);
```

---

## 3. Motion-First（动效优先）

每一镜必须**至少有一个**正在发生的动效——元素入场、数值递增、流向流动、对比项依次出现、隐喻物运动、镜头微推/微移等。**禁止**"画面 ≥ 1.5 秒完全静止 + 只有旁白在念"的镜头；这是观感拉胯的最大元凶。

更严格的 GSAP 表达：**没有任何 200ms+ 区间是 timeline 完全静止 / 无 active tween 状态**。一镜 ≥ 4 秒时，仅靠一次入场 tween 不够——必须同时挂一个循环类 tween（`yoyo` / `repeat` / 周期性 `gsap.utils.mapRange` 取 sin），让 timeline 在中段也有 active tween。

### 3.1 四类动效（每镜必填 motion 字段）

- **入场（entry）**：每镜的核心元素必须有 staggered 入场动画（每元素错开 80–150ms），不要"啪地一下全出来"。
- **持续动效（idle/loop）**：当一镜 ≥ 4 秒时，必须叠加一个轻量循环动效（背景粒子飘动、光晕呼吸、流向箭头流动、分隔线脉冲），让观众潜意识感知"画面是活的"。GSAP 中实现为单独一个 `gsap.to(el, { repeat: -1, yoyo: true, duration: 1.2, ... })`，**注意**：HyperFrames 渲染时 `repeat: -1` 也只截至 `total_sec`，所以无限循环可用，不会"渲染不停"。
- **强调（emphasis）**：narration 念到关键词的瞬间，对应视觉元素必须有一次"强调脉冲"（scale/glow/underline 微动 200–400ms）。在 sub-timeline 上按 `emphasis` 关键词反查 caption 的 `from_sec` 后用 `tl.to(el, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: 'back.out(1.4)' }, <from_sec - scene.from_sec>)` 编排。
- **退场（exit）**：转场到下一镜前 200–400ms，当前镜元素轻微回缩 / 淡出，避免"硬切灼眼"。

详细动效资产清单与曲线参数见 `references/visual_design.md` §动效资产库（必读）。

### 3.2 反模式（自检必查）

- ❌ 一镜 ≥ 1.5 秒画面完全静止（GSAP timeline 该区间无任何 active tween）
- ❌ 整镜只有 fade-in 一个动效就再无运动（必须叠加 idle/loop 或 emphasis）
- ❌ 转场全用 cut（必须按 `references/visual_design.md` §转场组合建议交错使用，必要时 `npx hyperframes add shader-transitions` 引入 Catalog block）

---

## 4. 量化检查命令速查

### 4.1 静默检查（Stage 6 自检）

```bash
ffmpeg -i ../exports/final.<locale>.mp4 -af silencedetect=n=-35dB:d=0.4 -f null - 2>&1
# 输出每段静默的 start/end；统计单镜 freeze_tail_ms / 边界静默 / 整片静默占比
```

### 4.2 TTS 首尾静默裁剪（Stage 5.1 必做）

```bash
ffmpeg -y -i Sxx.raw.wav -af "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse" Sxx.wav
```

阈值 -40dBFS、保留 ≤ 80ms 呼吸感。

### 4.3 TTS 实测时长读取（Stage 5.1 回写 timeline.json）

```bash
ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 \
  outputs/hyperframes/assets/audio/<locale>/Sxx.mp3
```

输出秒（小数），乘 1000 写入 `outputs/script/timeline.<locale>.json.scenes[i].audio_clip_duration_ms`。Node 端等价方案：`music-metadata` 包。

### 4.4 动效抽帧检查（Stage 6 自检）

```bash
# 每镜抽 3 帧（开始 + 中段 + 结尾）做像素 diff
npx hyperframes still index.<locale>.html --time 1.0  --output debug/S03_t1.png
npx hyperframes still index.<locale>.html --time 2.5  --output debug/S03_t2.png
npx hyperframes still index.<locale>.html --time 4.0  --output debug/S03_t3.png
# 用 ImageMagick / pixelmatch 比较像素差
compare -metric AE debug/S03_t1.png debug/S03_t2.png null:
```

任意两帧像素差 < 1% 即视为"伪静止"，对应镜头必须补 idle 动效或 emphasis。
