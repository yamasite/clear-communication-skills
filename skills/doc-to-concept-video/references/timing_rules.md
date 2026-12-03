# 节奏与可读性硬规则（详细公式）

本文档是 SKILL.md §核心原则中三条硬规则——**Tight Timeline / Min Readable Time / Motion-First**——的细则与公式实现。Agent 在 Stage 4.2 / 5.1 / 6 自检环节必须打开本文件查证具体阈值。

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

Stage 5.1 TTS 完成 → 回写 `audio_clip_duration_ms` → **无条件**重跑 Stage 4.2（重算 `final_dur_ms`、`from_frame/to_frame`） → **无条件**重跑 Stage 4.3（重派生 captions）。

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

### 2.2 入场动效不得"闪现"

禁止 ≤ 8 帧（≈ 267ms）的 typewriter / number-tick / fade —— 太快观众看不清第一个字符或第一个数字；最小入场时长见 `references/visual_design.md` §动效资产库。

特殊例外（必须按内容长度自适应）：
- `typewriter`：每汉字 ≥ 60ms，末字符后再 stay ≥ 1000ms。
- `number-tick`：总滚动 `clamp(位数 × 120ms, 600ms, 1500ms)`，滚完 stay ≥ 1500ms。

### 2.3 退场不得抢词

当一镜的 narration 还在念到某个关键元素的关键词时，禁止该元素提前 fade-out / scale-down。退场动画必须发生在"该元素对应 narration 子句已念完后 ≥ 200ms"。

实现：Storyboard 用 `key_elements[].bind_caption_id` 绑定到 captions.json 的某条 caption，Stage 5.3 装配时反查该 caption `to_frame + 6 帧` 作为退场起始下限。

### 2.4 数据 / 列表 staggered 时

相邻子元素的入场起始间隔 ≥ 100ms 且 ≤ 220ms（太密 = 一片闪烁；太稀 = 拖节奏）。

---

## 3. Motion-First（动效优先）

每一镜必须**至少有一个**正在发生的动效——元素入场、数值递增、流向流动、对比项依次出现、隐喻物运动、镜头微推/微移等。**禁止**"画面 ≥ 1.5 秒完全静止 + 只有旁白在念"的镜头；这是观感拉胯的最大元凶。

### 3.1 四类动效（每镜必填 motion 字段）

- **入场（entry）**：每镜的核心元素必须有 staggered 入场动画（每元素错开 80–150ms），不要"啪地一下全出来"。
- **持续动效（idle/loop）**：当一镜 ≥ 4 秒时，必须叠加一个轻量循环动效（背景粒子飘动、光晕呼吸、流向箭头流动、分隔线脉冲），让观众潜意识感知"画面是活的"。
- **强调（emphasis）**：narration 念到关键词的瞬间，对应视觉元素必须有一次"强调脉冲"（scale/glow/underline 微动 200–400ms）。
- **退场（exit）**：转场到下一镜前 200–400ms，当前镜元素轻微回缩 / 淡出，避免"硬切灼眼"。

详细动效资产清单与曲线参数见 `references/visual_design.md` §动效资产库（必读）。

### 3.2 反模式（自检必查）

- ❌ 一镜 ≥ 1.5 秒画面完全静止
- ❌ 整镜只有 fade-in 一个动效就再无运动（必须叠加 idle/loop 或 emphasis）
- ❌ 转场全用 cut（必须按 `references/visual_design.md` §动效资产库的"转场组合"建议交错使用）

---

## 4. 量化检查命令速查

### 4.1 静默检查（Stage 6 自检）

```bash
ffmpeg -i final.<locale>.mp4 -af silencedetect=n=-35dB:d=0.4 -f null - 2>&1
# 输出每段静默的 start/end；统计单镜 freeze_tail_ms / 边界静默 / 整片静默占比
```

### 4.2 TTS 首尾静默裁剪（Stage 5.1 必做）

```bash
ffmpeg -y -i Sxx.raw.wav -af "silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-40dB:detection=peak,areverse" Sxx.wav
```

阈值 -40dBFS、保留 ≤ 80ms 呼吸感。

### 4.3 动效抽帧检查（Stage 6 自检）

每镜抽 3 帧（开始 + 中段 + 结尾）做像素 diff，任意两帧像素差 < 1% 即视为"伪静止"，对应镜头必须补 idle 动效或 emphasis。
