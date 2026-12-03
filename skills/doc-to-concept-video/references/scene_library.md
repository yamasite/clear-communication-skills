# 视觉范式库（Scene Library）

> 这是本 Skill 最重要的参考文件之一。每一个分镜必须从这 9 类范式中挑选一个；
> 范式提供了固定的 props 协议与 Remotion 实现骨架，Agent 只负责"喂数据"。
>
> 阅读约定：
> - **目的**：这一类范式为什么存在、解决什么沟通问题。
> - **何时用 / 不要用**：判断启发式。
> - **props 协议**：storyboard 中 `props` 字段必须遵守的 JSON 结构。
> - **实现骨架**：可直接放进 `outputs/remotion/src/paradigms/<Name>.tsx` 的 React + Remotion 代码。

所有范式默认使用 `theme.ts` 暴露的 `colors / fonts / springs`，请勿在范式内硬编码颜色。

## i18n 约定（所有范式必读）

为遵守 SKILL.md 的 **Locale-Neutral Visuals** 原则，本文件以下所有"props 协议"示例中：

- 所有**会显示在画面上的自然语言文本**字段（标题、节点 label、对比项、CTA 按钮文案、图表 annotation、时间线 t/label/note 等）一律改名为 `*_key`，值是 `outputs/i18n/<locale>.json` 中的字典 key（命名规范 `S<id>.<role>`，详见 SKILL.md Stage 3 §8）。
- 范式 React 组件统一约定从 props 接收一个 `t: (key: string) => string` 函数（由 Stage 5.3 在装配 Composition 时通过 `i18n.ts` 注入）；组件内部用 `t(prop.title_key)` 取实际文案。
- **场景代码（`scenes/Sxx_*.tsx`）禁止出现任何中文 / 英文 / 日 / 韩 / 印尼裸字面量字符串**（除调试 console / 数学符号 / SI 单位外）。Stage 5.4 的 i18n 完整性自检会扫描违例。
- 数值类字段（`value`、`x`、`y`、`from_frame`、`highlight_index`、`winner_index` 等）保持原样，不需要 i18n。
- `chart_type / direction / paradigm / language / scene_kind / style` 等枚举值保持原样。
- `code_walk.lines` 是代码字面量，**不**走 i18n（代码本身就是与语言无关的源码）；只有 `note_key` 走 i18n。
- `metaphor.illustration_path` 等资源路径不走 i18n（同一插画可跨 locale 复用）。

## 目录

- [视觉范式库（Scene Library）](#视觉范式库scene-library)
  - [i18n 约定（所有范式必读）](#i18n-约定所有范式必读)
  - [目录](#目录)
  - [1. flow — 流程动画](#1-flow--流程动画)
  - [2. architecture — 系统架构图](#2-architecture--系统架构图)
  - [3. stack — 分层栈](#3-stack--分层栈)
  - [4. compare — 对比表](#4-compare--对比表)
  - [5. code\_walk — 代码逐行高亮](#5-code_walk--代码逐行高亮)
  - [6. metaphor — 隐喻 / 类比动画](#6-metaphor--隐喻--类比动画)
  - [7. chart — 数据可视化](#7-chart--数据可视化)
  - [8. timeline — 时间线 / 演化](#8-timeline--时间线--演化)
  - [9. concept\_card — 概念卡 / 金句](#9-concept_card--概念卡--金句)
  - [范式选择决策树（Agent 在 Stage 3 使用）](#范式选择决策树agent-在-stage-3-使用)
  - [反模式](#反模式)

---

## 1. flow — 流程动画

**目的**：表达"步骤 / 流水线 / 数据流"。让观众看到事物随时间从左到右（或自上而下）地流动。

**何时用**：请求处理流程、ETL、用户旅程、状态机的线性主路径。
**不要用**：组件之间是双向交互的（用 `architecture`）；步骤数 ≥ 8（应当拆成多镜）。

**props 协议**：

```json
{
  "title_key": "S03.title",
  "direction": "horizontal | vertical",
  "nodes": [
    { "id": "n1", "label_key": "S03.flow.n1", "icon": "user" },
    { "id": "n2", "label_key": "S03.flow.n2", "icon": "shield" },
    { "id": "n3", "label_key": "S03.flow.n3", "icon": "server" }
  ],
  "highlight_index": 1
}
```

> 对应 `i18n/zh-CN.json` 片段（master_locale 示例）：
> ```json
> { "S03.title": "请求处理流程", "S03.flow.n1": "客户端", "S03.flow.n2": "网关", "S03.flow.n3": "服务" }
> ```

**实现骨架**：

```tsx
import { AbsoluteFill, useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';
import { theme } from '../theme';

type Node = { id: string; label_key: string; icon?: string };
export type FlowProps = {
  title_key: string;
  direction?: 'horizontal' | 'vertical';
  nodes: Node[];
  highlight_index?: number;
  t: (key: string) => string;
};

export const Flow: React.FC<FlowProps> = ({ title_key, direction = 'horizontal', nodes, highlight_index, t }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: theme.colors.bg, padding: 80, fontFamily: theme.fonts.sans }}>
      <h1 style={{ color: theme.colors.fg, fontSize: 56 }}>{t(title_key)}</h1>
      <div style={{
        display: 'flex',
        flexDirection: direction === 'horizontal' ? 'row' : 'column',
        gap: 48,
        alignItems: 'center',
        marginTop: 80,
      }}>
        {nodes.map((n, i) => {
          const appear = spring({ frame: frame - i * 8, fps, config: { damping: 14 } });
          const isHL = highlight_index === i;
          return (
            <React.Fragment key={n.id}>
              <div style={{
                opacity: appear,
                transform: `scale(${appear})`,
                padding: '32px 40px',
                borderRadius: 24,
                background: isHL ? theme.colors.accent : theme.colors.surface,
                color: isHL ? theme.colors.bg : theme.colors.fg,
                fontSize: 36,
                boxShadow: theme.shadows.md,
              }}>{t(n.label_key)}</div>
              {i < nodes.length - 1 && (
                <Arrow progress={interpolate(frame - i * 8 - 6, [0, 24], [0, 1], { extrapolateRight: 'clamp' })} direction={direction} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Arrow: React.FC<{ progress: number; direction: 'horizontal' | 'vertical' }> = ({ progress, direction }) => (
  <div style={{
    width: direction === 'horizontal' ? `${progress * 120}px` : 4,
    height: direction === 'horizontal' ? 4 : `${progress * 120}px`,
    background: theme.colors.muted,
    transition: 'all 0.2s',
  }} />
);
```

---

## 2. architecture — 系统架构图

**目的**：表达"组件 + 双向/多向交互 + 边界"。

**何时用**：微服务关系、模块协作、客户端 / 服务端 / 第三方三方关系。
**不要用**：单方向流动（用 `flow`）；分层堆叠（用 `stack`）。

**props 协议**：

```json
{
  "title_key": "S04.title",
  "groups": [
    { "id": "client", "label_key": "S04.arch.client", "x": 0.1, "y": 0.5, "items_keys": ["S04.arch.client.web", "S04.arch.client.app"] },
    { "id": "edge",   "label_key": "S04.arch.edge",   "x": 0.5, "y": 0.5, "items_keys": ["S04.arch.edge.gw", "S04.arch.edge.auth"] },
    { "id": "core",   "label_key": "S04.arch.core",   "x": 0.9, "y": 0.5, "items_keys": ["S04.arch.core.a", "S04.arch.core.b"] }
  ],
  "edges": [
    { "from": "client", "to": "edge", "label_key": "S04.arch.edge1.label" },
    { "from": "edge",   "to": "core", "label_key": "S04.arch.edge2.label" },
    { "from": "core",   "to": "edge", "label_key": "S04.arch.edge3.label", "style": "dashed" }
  ],
  "highlight_edge_index": 1
}
```

**实现骨架（要点）**：

- 用归一化坐标（0–1）放置 `groups`，每组渲染一个圆角卡片，卡片标题与 items 都通过 `t(label_key)` / `t(items_keys[i])` 取文案。
- 用 `<svg>` 画 `edges`：实线 / 虚线，从源中心延伸到目标中心，带 `marker-end` 箭头；`label_key` 渲染在边的中点。
- 用 `interpolate` 让每条 edge 沿 `stroke-dasharray` 动画"画出来"。
- 用 `spring` 控制 group 卡片入场。

代码与 flow 同结构：组件签名同样接收 `t: (key: string) => string`，把 `label` / `items` 替换为 `label_key` / `items_keys`、把箭头换成 `<svg path>`。

---

## 3. stack — 分层栈

**目的**：表达"协议栈 / 抽象层 / 责任分层"。

**何时用**：OSI 七层、操作系统抽象、SaaS 架构 layered cake、技术栈展示。
**不要用**：层之间还有横向交互（用 `architecture`）。

**props 协议**：

```json
{
  "title_key": "S05.title",
  "layers": [
    { "label_key": "S05.stack.l1", "color": "accent" },
    { "label_key": "S05.stack.l2", "color": "info" },
    { "label_key": "S05.stack.l3", "color": "success" },
    { "label_key": "S05.stack.l4", "color": "warning" }
  ],
  "highlight_index": 2
}
```

**实现骨架**：用 flex 列布局逐层渲染圆角矩形，每层文字通过 `t(label_key)` 取；高亮层加 `boxShadow` + 轻微缩放。每层入场用 `spring` 错峰。组件签名接收 `t: (key: string) => string`。

---

## 4. compare — 对比表

**目的**：A vs B（或 A vs B vs C）按维度并列对比。

**何时用**：方案选型、产品对标、新旧迭代差异、优劣权衡。
**不要用**：只有一个对象（用 `concept_card`）；维度 ≥ 6（拆成多镜或改 chart）。

**props 协议**：

```json
{
  "title_key": "S06.title",
  "subjects_keys": ["S06.cmp.subj1", "S06.cmp.subj2"],
  "dimensions": [
    { "name_key": "S06.cmp.dim1.name", "values_keys": ["S06.cmp.dim1.v1", "S06.cmp.dim1.v2"] },
    { "name_key": "S06.cmp.dim2.name", "values_keys": ["S06.cmp.dim2.v1", "S06.cmp.dim2.v2"] },
    { "name_key": "S06.cmp.dim3.name", "values_keys": ["S06.cmp.dim3.v1", "S06.cmp.dim3.v2"] }
  ],
  "winner_index": 1,
  "winner_reason_key": "S06.cmp.winner.reason"
}
```

**实现骨架**：

```tsx
export const Compare: React.FC<CompareProps> = ({ title_key, subjects_keys, dimensions, winner_index, t }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: theme.colors.bg, padding: 80 }}>
      <h1 style={{ color: theme.colors.fg, fontSize: 56 }}>{t(title_key)}</h1>
      <div style={{ display: 'grid', gridTemplateColumns: `200px repeat(${subjects_keys.length}, 1fr)`, marginTop: 60, gap: 16 }}>
        <div />
        {subjects_keys.map((sk, j) => (
          <div key={j} style={{
            fontSize: 40, padding: 24,
            background: winner_index === j ? theme.colors.accent : theme.colors.surface,
            color: winner_index === j ? theme.colors.bg : theme.colors.fg,
            borderRadius: 16, textAlign: 'center',
          }}>{t(sk)}</div>
        ))}
        {dimensions.map((d, i) => {
          const appear = spring({ frame: frame - i * 10, fps });
          return (
            <React.Fragment key={i}>
              <div style={{ opacity: appear, fontSize: 28, color: theme.colors.muted }}>{t(d.name_key)}</div>
              {d.values_keys.map((vk, j) => (
                <div key={j} style={{
                  opacity: appear, fontSize: 32, padding: 20,
                  background: theme.colors.surface, color: theme.colors.fg,
                  borderRadius: 12,
                }}>{t(vk)}</div>
              ))}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

---

## 5. code_walk — 代码逐行高亮

**目的**：把代码、伪代码、公式按行依次点亮，每点亮一行配一句旁白。

**何时用**：算法讲解、API 用法、配置示例、数学/物理公式。
**不要用**：≥ 30 行（请截选关键片段）；代码与解释脱节（这种内容应该用 `flow` 或 `concept_card`）。

**props 协议**：

```json
{
  "title_key": "S07.title",
  "language": "go",
  "lines": [
    "for {",
    "  select {",
    "  case <-electionTimer:",
    "    becomeCandidate()",
    "  case msg := <-rpcCh:",
    "    handle(msg)",
    "  }",
    "}"
  ],
  "highlights": [
    { "line": 3, "from_frame": 0,   "to_frame": 60,  "note_key": "S07.code.h1.note" },
    { "line": 5, "from_frame": 60,  "to_frame": 120, "note_key": "S07.code.h2.note" }
  ]
}
```

> `lines` 是代码字面量，不走 i18n（代码本身与自然语言无关）；只有 `title_key` 与每条 highlight 的 `note_key` 走 i18n。

**实现骨架**：等宽字体逐行渲染；当前帧落在某 highlight 区间时，给该 line 加左侧 accent 色块 + 1.05 缩放；右侧 callout 显示 `t(note_key)`（fade-in）。组件签名接收 `t: (key: string) => string`。

---

## 6. metaphor — 隐喻 / 类比动画

**目的**：用日常事物（流水管道 / 邮局 / 工厂 / 城市交通 / 餐厅）映射抽象概念。这是让"抽象概念视频"不枯燥的关键范式，**强烈建议每个视频至少用 1 次**。

**何时用**：当概念脱离日常经验时（共识算法、内存模型、密码学、宏观经济）。
**不要用**：概念已经足够具体（用 `flow` / `architecture`）。

**props 协议**：

```json
{
  "title_key": "S08.title",
  "metaphor": "election",
  "mapping": [
    { "metaphor_term_key": "S08.meta.row1.left", "concept_term_key": "S08.meta.row1.right" },
    { "metaphor_term_key": "S08.meta.row2.left", "concept_term_key": "S08.meta.row2.right" },
    { "metaphor_term_key": "S08.meta.row3.left", "concept_term_key": "S08.meta.row3.right" }
  ],
  "scene_kind": "static_illustration | animated_sprites",
  "illustration_path": "images/election.svg"
}
```

> `metaphor` 字段是范式内部分类标识（不渲染到画面，不走 i18n）；`illustration_path` 是资源路径（同一插画跨 locale 复用）。

**实现骨架**：

- 左半屏：放隐喻插画（用户提供 PNG / 内置 SVG），路径来自 `illustration_path`。
- 右半屏：`mapping` 表格，左列 `t(metaphor_term_key)`、右列 `t(concept_term_key)`，箭头连接，逐条 fade-in。
- 这是少数允许"图片资产驱动"的范式；图片放 `src/assets/images/`。
- 组件签名接收 `t: (key: string) => string`。

---

## 7. chart — 数据可视化

**目的**：用图表表达比例 / 趋势 / 量级。

**何时用**：原文有具体数值或比例；强对比需要量化支撑。
**不要用**：编造数据。本 Skill 严禁为了好看而生造数字。

**props 协议**：

```json
{
  "title_key": "S09.title",
  "chart_type": "bar | pie | line",
  "data": [
    { "label_key": "S09.chart.d1.label", "value": 40 },
    { "label_key": "S09.chart.d2.label", "value": 35 },
    { "label_key": "S09.chart.d3.label", "value": 25 }
  ],
  "unit_key": "S09.chart.unit",
  "annotation_key": "S09.chart.annotation"
}
```

> `value` / `chart_type` 不走 i18n。`unit_key` 走 i18n 是因为某些单位在不同 locale 显示不同（如"毫秒 / ms / ミリ秒 / 밀리초 / milidetik"）。

**实现骨架**：bar 图用 `interpolate(frame, [0,30], [0, value])` 控制柱长动画；pie 用 SVG `path d="A …"` 配合 stroke-dasharray；line 用 SVG `path` + dashoffset 动画。所有文字通过 `t(label_key)` / `t(unit_key)` / `t(annotation_key)` 渲染。组件签名接收 `t: (key: string) => string`。

---

## 8. timeline — 时间线 / 演化

**目的**：把多事件按时间顺序铺开，强调"演化叙事"。

**何时用**：技术演进、产品版本、行业变迁。
**不要用**：事件 ≥ 7（拆镜或挑选关键节点）。

**props 协议**：

```json
{
  "title_key": "S10.title",
  "events": [
    { "t_key": "S10.evt1.t", "label_key": "S10.evt1.label", "note_key": "S10.evt1.note" },
    { "t_key": "S10.evt2.t", "label_key": "S10.evt2.label", "note_key": "S10.evt2.note" },
    { "t_key": "S10.evt3.t", "label_key": "S10.evt3.label", "note_key": "S10.evt3.note" }
  ],
  "highlight_index": 1
}
```

> 时间戳（如 `"1989"`、`"2014"`）放在 `i18n/<locale>.json` 里，是因为某些 locale 会显示为"1989 年" / "2014年" / "1989年" / "Tahun 1989"——年份后缀本身就需要本地化。

**实现骨架**：水平时间轴线（svg），每个事件一个圆点 + 上方 `t(label_key)` + 上方 `t(t_key)` 时间戳 + 下方 `t(note_key)` 注解；从左到右逐个点亮（`stroke-dashoffset` + spring）。组件签名接收 `t: (key: string) => string`。

---

## 9. concept_card — 概念卡 / 金句

**目的**：单点强化。让一句话/一个术语在画面正中央停留几秒。

**何时用**：开场 hook、定义术语、章节标题、片尾锚点。
**不要用**：连续 ≥ 2 镜（会让视频像 PPT）。

**props 协议**：

```json
{
  "kind": "term | quote | section_title | thesis",
  "title_key": "S11.card.title",
  "subtitle_key": "S11.card.subtitle",
  "highlight_keyword_key": "S11.card.highlight",
  "credit_key": "S11.card.credit"
}
```

> `kind` 是版式分类（不显示），不走 i18n；`highlight_keyword_key` 指向需要被高亮渲染的关键词文本——`t(highlight_keyword_key)` 取出后在 `t(title_key)` 中做 `split` 替换为 accent 色 span。

**实现骨架**：纯文字 + 极简底图（渐变 / 模糊关键截图 / 粒子）；`t(title_key)` 用 `interpolate` 做位移 + 透明度入场；`t(highlight_keyword_key)` 用 `accent` 色覆盖渲染。组件签名接收 `t: (key: string) => string`。

---

## 范式选择决策树（Agent 在 Stage 3 使用）

```
是否单一概念定义？           → concept_card
是否两/多对象按维度对比？     → compare
是否有具体数值/比例？         → chart
是否按时间线索演化？          → timeline
是否线性步骤流动？            → flow
是否多组件双向交互？          → architecture
是否分层 / 协议栈？           → stack
是否需要解释代码 / 公式？     → code_walk
以上都不直观？                → metaphor（先讲类比，再回到合适范式）
```

## 反模式

- ❌ 一镜混用两种范式（例如又是 flow 又是 chart）。要拆。
- ❌ 在 architecture 里堆超过 8 个组件。归并或拆镜。
- ❌ chart 范式编造原文没有的数字。宁可不做。
- ❌ code_walk 一次贴超过 30 行代码。截选。
