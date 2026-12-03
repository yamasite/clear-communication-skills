# 视觉范式库（Scene Library）

> 这是本 Skill 最重要的参考文件之一。每一个分镜必须从这 9 类范式中挑选一个；
> 范式提供了固定的 props 协议与 HTML + GSAP 实现骨架，Agent 只负责"喂数据"。
>
> 引擎：HyperFrames（HTML + GSAP）。每个范式给出：
> - **目的**：这一类范式为什么存在、解决什么沟通问题。
> - **何时用 / 不要用**：判断启发式。
> - **props 协议**：storyboard 中 `props` 字段必须遵守的 JSON 结构。
> - **实现骨架**：可直接放进 `outputs/hyperframes/paradigms/<name>.html` 的 HTML + GSAP 片段；scene 实例 `outputs/hyperframes/scenes/Sxx_<paradigm>.html` 在它基础上替换 i18n key 即得。
>
> 每个范式的样式都通过 `styles/themes/<theme>.css` 暴露的 CSS 变量控制（`--bg / --surface / --fg / --muted / --accent / --accent2 / --font-sans / --font-serif / --font-mono / --ease-enter / --ease-emphasize / --ease-exit`），请勿在范式内硬编码颜色。

## i18n 约定（所有范式必读）

为遵守 SKILL.md 的 **Locale-Neutral Visuals** 原则，本文件以下所有"props 协议"示例中：

- 所有**会显示在画面上的自然语言文本**字段（标题、节点 label、对比项、CTA 按钮文案、图表 annotation、时间线 t/label/note 等）一律改名为 `*_key`，值是 `outputs/i18n/<locale>.json` 中的字典 key（命名规范 `S<id>.<role>`，详见 SKILL.md Stage 3）。
- HTML 中所有可见文本节点写作 `<span data-i18n-key="<key>"></span>`（或任何带该属性的标签，内容留空）；`scripts/build-i18n.mjs` 在 Stage 5.3 装配 `index.<locale>.html` 时会扫描 `data-i18n-key` 节点并把 `textContent` 替换为字典对应字符串。
- **场景代码（`scenes/Sxx_*.html` 与 `paradigms/*.html`）禁止出现任何中文 / 英文 / 日 / 韩 / 印尼裸字面量字符串**（除调试 console / 数学符号 / SI 单位外）。Stage 5.4 的 i18n 完整性自检会扫描违例。
- 数值类字段（`value`、`x`、`y`、`from_sec`、`highlight_index`、`winner_index` 等）保持原样，不需要 i18n。
- `chart_type / direction / paradigm / language / scene_kind / style` 等枚举值保持原样。
- `code_walk.lines` 是代码字面量，**不**走 i18n（代码本身就是与语言无关的源码）；只有 `note_key` 走 i18n。
- `metaphor.illustration_path` 等资源路径不走 i18n（同一插画可跨 locale 复用）。

## GSAP timeline 注册约定（所有范式必读）

每个 scene HTML 内部用 `<script>` 注册一个 sub-timeline：

```html
<script>
  (function () {
    const scope = document.querySelector('#S03'); // scene_id 来自 storyboard
    const tl = gsap.timeline({ paused: true });
    // ... entry / idle / emphasis / exit
    window.__timelines = window.__timelines || {};
    window.__timelines["S03"] = tl;
  })();
</script>
```

**硬规则**：

- 必须用 `{ paused: true }` 创建——HyperFrames 的 seek 引擎按 `frame = floor(time * fps)` 主动 `tl.seek()`；如果 timeline 自己 play 会与 seek 抢控制权。
- **永远不要调用 `.play()`**。
- 子 timeline 的 key 必须与 storyboard 中的 `scene_id` 一致（如 `"S03"`）；根 timeline 的 key 固定为 `"main"`，由 `build-i18n.mjs` 通过 `{{TIMELINE_ADDS_JS}}` 标量在 `index.template.html` 中拼接 `tl.add(window.__timelines["S03"], <S03.from_sec>)`。

## Layout Before Animation（所有范式必读）

每个范式先用纯 HTML + CSS 把"hero frame"画到位（最完整可见、全部元素就位），再用 `gsap.from(...)` 描述"如何进入"、`gsap.to(...)` 描述"如何退出"。**禁止**用 `gsap.from(...)` 把元素动到一个心算出的"最终位置"——容易出现版面溢出与未闭合的层叠。

## 目录

- [视觉范式库（Scene Library）](#视觉范式库scene-library)
  - [i18n 约定（所有范式必读）](#i18n-约定所有范式必读)
  - [GSAP timeline 注册约定（所有范式必读）](#gsap-timeline-注册约定所有范式必读)
  - [Layout Before Animation（所有范式必读）](#layout-before-animation所有范式必读)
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
  - [HyperFrames Catalog 扩展](#hyperframes-catalog-扩展)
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

**Locale-Neutral 检查**：所有可见文本通过 `data-i18n-key` 占位（标题、3 个节点 label）；`direction` / `highlight_index` 是结构数据不走 i18n。

**动效说明**：
- entry：节点 `staggered fade-up`（`gsap.from(...stagger: 0.12)`），连线 `draw-path`（SVG `stroke-dashoffset`）；
- idle：`arrow-flow`（虚线 dashoffset 持续滚动），≥ 4s 镜头必加；
- emphasis：当前 `highlight_index` 节点 `scale-pulse`；
- exit：整体 `fade-out` 0.3s。

**`data-i18n-key` 清单**：`S03.title`、`S03.flow.n1`、`S03.flow.n2`、`S03.flow.n3`。

**实现骨架**（`paradigms/flow.html`）：

```html
<!-- paradigm: flow -->
<section class="paradigm-flow scene" id="S03">
  <h1 class="title" data-role="title" data-i18n-key="S03.title"></h1>

  <div class="flow-row" data-direction="horizontal">
    <div class="flow-node" data-id="n1">
      <div class="icon icon--user" aria-hidden="true"></div>
      <span class="label" data-i18n-key="S03.flow.n1"></span>
    </div>
    <svg class="arrow" viewBox="0 0 120 4" preserveAspectRatio="none"><line x1="0" y1="2" x2="120" y2="2" stroke="var(--muted)" stroke-width="3" stroke-dasharray="120" stroke-dashoffset="120" /></svg>

    <div class="flow-node" data-id="n2">
      <div class="icon icon--shield" aria-hidden="true"></div>
      <span class="label" data-i18n-key="S03.flow.n2"></span>
    </div>
    <svg class="arrow" viewBox="0 0 120 4" preserveAspectRatio="none"><line x1="0" y1="2" x2="120" y2="2" stroke="var(--muted)" stroke-width="3" stroke-dasharray="120" stroke-dashoffset="120" /></svg>

    <div class="flow-node is-highlight" data-id="n3">
      <div class="icon icon--server" aria-hidden="true"></div>
      <span class="label" data-i18n-key="S03.flow.n3"></span>
    </div>
  </div>
</section>

<style>
  .paradigm-flow { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-flow .title { font-size: 56px; margin: 0 0 64px; }
  .paradigm-flow .flow-row { display: flex; align-items: center; gap: 32px; }
  .paradigm-flow .flow-node { padding: 32px 40px; border-radius: 24px; background: var(--surface); font-size: 36px; box-shadow: 0 8px 24px rgba(0,0,0,.08); }
  .paradigm-flow .flow-node.is-highlight { background: var(--accent); color: var(--bg); }
  .paradigm-flow .arrow { width: 120px; height: 4px; }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S03');
    const tl = gsap.timeline({ paused: true });

    // entry: 节点 staggered fade-up
    tl.from(scope.querySelector('.title'), { opacity: 0, y: 20, duration: 0.6, ease: 'power2.out' }, 0);
    tl.from(scope.querySelectorAll('.flow-node'), { opacity: 0, scale: 0.9, y: 16, duration: 0.5, ease: 'back.out(1.4)', stagger: 0.15 }, 0.4);

    // 连线 draw-path
    tl.to(scope.querySelectorAll('.arrow line'), { strokeDashoffset: 0, duration: 0.5, ease: 'power1.inOut', stagger: 0.15 }, 0.6);

    // 占位段：保证最小停留
    tl.set(scope.querySelectorAll('.flow-node'), {}, '+=1.2');

    // emphasis: highlight 节点 scale-pulse
    tl.to(scope.querySelector('.is-highlight'), { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: 'back.out(1.4)' });

    // idle（≥ 4s 镜头时启用）：arrow-flow（dashoffset 循环）—— 用单独 tween 不阻塞主线
    gsap.to(scope.querySelectorAll('.arrow line'), { strokeDashoffset: -10, duration: 0.6, ease: 'none', repeat: -1 });

    // exit
    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=0.3');

    window.__timelines = window.__timelines || {};
    window.__timelines["S03"] = tl;
  })();
</script>
```

> 也可以使用 HyperFrames Catalog 的 `swiss-grid` block 替代 `.flow-row` 排版（`npx hyperframes add swiss-grid`），让节点对齐更精细。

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

**Locale-Neutral 检查**：标题、组 label、组内 items、边 label 全部走 `data-i18n-key`；`x / y / style / highlight_edge_index` 不走 i18n。

**动效说明**：
- entry：组卡片 `fade-up` + 边 `draw-path`（SVG `stroke-dashoffset` 从 pathLength → 0）；
- idle：`line-pulse`（数据流主路径边的 opacity 0.4↔1.0 周期脉冲）；
- emphasis：`highlight_edge_index` 对应的边 `flash-highlight`；
- exit：整体 `fade-out` 0.3s。

**`data-i18n-key` 清单**：`S04.title` + 每个 group 的 `label_key` 与 `items_keys[]` + 每条 edge 的 `label_key`。

**实现骨架（要点）**：

```html
<!-- paradigm: architecture -->
<section class="paradigm-architecture scene" id="S04">
  <h1 class="title" data-i18n-key="S04.title"></h1>

  <div class="arch-stage" style="--stage-w: 1760px; --stage-h: 720px;">
    <!-- groups（用归一化 x/y 转 px 后定位） -->
    <div class="arch-group" style="left: 10%; top: 50%;" data-group-id="client">
      <div class="group-label" data-i18n-key="S04.arch.client"></div>
      <ul class="group-items">
        <li data-i18n-key="S04.arch.client.web"></li>
        <li data-i18n-key="S04.arch.client.app"></li>
      </ul>
    </div>
    <!-- edge / core 同理 -->

    <!-- edges -->
    <svg class="arch-edges" viewBox="0 0 1760 720" preserveAspectRatio="none">
      <path class="edge" data-edge-index="0" d="M 200 360 L 880 360" stroke="var(--muted)" stroke-width="3" fill="none" />
      <path class="edge is-highlight" data-edge-index="1" d="M 880 360 L 1560 360" stroke="var(--accent)" stroke-width="3" fill="none" />
      <path class="edge" data-edge-index="2" d="M 1560 360 C 1200 480 1200 480 880 360" stroke="var(--muted)" stroke-width="3" stroke-dasharray="8 6" fill="none" />
      <text class="edge-label" x="540" y="340" data-i18n-key="S04.arch.edge1.label"></text>
      <text class="edge-label" x="1220" y="340" data-i18n-key="S04.arch.edge2.label"></text>
      <text class="edge-label" x="1220" y="500" data-i18n-key="S04.arch.edge3.label"></text>
    </svg>
  </div>
</section>

<script>
  (function () {
    const scope = document.querySelector('#S04');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 20, duration: 0.5, ease: 'power2.out' }, 0);
    tl.from(scope.querySelectorAll('.arch-group'), { opacity: 0, scale: 0.92, duration: 0.6, ease: 'back.out(1.4)', stagger: 0.18 }, 0.3);

    // 边 draw-path：用 strokeDasharray = 路径长度，再把 dashoffset 从全长动到 0
    scope.querySelectorAll('.edge').forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    tl.to(scope.querySelectorAll('.edge'), { strokeDashoffset: 0, duration: 0.7, ease: 'power1.inOut', stagger: 0.18 }, 0.7);

    tl.from(scope.querySelectorAll('.edge-label'), { opacity: 0, duration: 0.4, ease: 'power2.out', stagger: 0.18 }, 1.0);

    // emphasis: highlight 边 flash-highlight
    tl.to(scope.querySelector('.edge.is-highlight'), { stroke: 'var(--accent2, var(--accent))', strokeWidth: 5, duration: 0.2, yoyo: true, repeat: 1 }, '+=1.2');

    // idle: 主路径脉冲
    gsap.to(scope.querySelector('.edge.is-highlight'), { opacity: 0.5, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=1.5');

    window.__timelines = window.__timelines || {};
    window.__timelines["S04"] = tl;
  })();
</script>
```

> 当组件数 ≥ 6 时，建议引入 HyperFrames Catalog 的 `nyt-graph` block 接管节点排版（`npx hyperframes add nyt-graph`），并在 `build-i18n.mjs` 的装配段以同样的 `data-i18n-key` 协议挂入。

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

**Locale-Neutral 检查**：标题与每层 label 都走 `data-i18n-key`；`color` 是色板键名（不走 i18n）。

**动效说明**：entry 自下而上 `staggered fade-up`；idle 顶层 `glow-breath`；emphasis `highlight_index` 层 `scale-pulse`；exit `fade-out`。

**`data-i18n-key` 清单**：`S05.title`、`S05.stack.l1..l4`。

**实现骨架**：

```html
<!-- paradigm: stack -->
<section class="paradigm-stack scene" id="S05">
  <h1 class="title" data-i18n-key="S05.title"></h1>
  <div class="stack-col">
    <div class="layer" data-color="warning"  data-i18n-key="S05.stack.l4"></div>
    <div class="layer" data-color="success"  data-i18n-key="S05.stack.l3"></div>
    <div class="layer is-highlight" data-color="info" data-i18n-key="S05.stack.l2"></div>
    <div class="layer" data-color="accent"   data-i18n-key="S05.stack.l1"></div>
  </div>
</section>

<style>
  .paradigm-stack { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-stack .title { font-size: 56px; margin: 0 0 48px; }
  .paradigm-stack .stack-col { display: flex; flex-direction: column; gap: 12px; max-width: 720px; }
  .paradigm-stack .layer { padding: 28px 32px; border-radius: 16px; background: var(--surface); font-size: 32px; }
  .paradigm-stack .layer[data-color="accent"]  { background: var(--accent);  color: var(--bg); }
  .paradigm-stack .layer.is-highlight { box-shadow: 0 0 0 3px var(--accent); }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S05');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 20, duration: 0.5, ease: 'power2.out' }, 0);

    // 自下而上 staggered fade-up（DOM 顺序是从顶到底，反序入场）
    const layers = Array.from(scope.querySelectorAll('.layer')).reverse();
    tl.from(layers, { opacity: 0, y: 24, duration: 0.45, ease: 'power2.out', stagger: 0.14 }, 0.3);

    tl.set(layers, {}, '+=1.5');

    // emphasis: highlight 层
    tl.to(scope.querySelector('.layer.is-highlight'), { scale: 1.04, duration: 0.25, yoyo: true, repeat: 1, ease: 'back.out(1.4)' });

    // idle: 顶层 glow-breath
    gsap.to(scope.querySelector('.layer:first-child'), { boxShadow: '0 0 24px 4px var(--accent)', duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=1.0');

    window.__timelines = window.__timelines || {};
    window.__timelines["S05"] = tl;
  })();
</script>
```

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

**Locale-Neutral 检查**：标题、双列主体、每行维度名与每格 value、winner 原因 —— 全部 `data-i18n-key`；`winner_index` 是结构数据。

**动效说明**：entry 左右两列 `staggered slide-in`；emphasis 当前讨论列 `flash-highlight`；exit `dissolve`。

**`data-i18n-key` 清单**：`S06.title` + `S06.cmp.subj1/2` + 每行 `name_key` 与 `values_keys[0..N]` + `S06.cmp.winner.reason`。

**实现骨架**：

```html
<!-- paradigm: compare -->
<section class="paradigm-compare scene" id="S06">
  <h1 class="title" data-i18n-key="S06.title"></h1>

  <div class="cmp-grid" style="--cols: 2;">
    <div></div>
    <div class="subj"          data-i18n-key="S06.cmp.subj1"></div>
    <div class="subj is-winner" data-i18n-key="S06.cmp.subj2"></div>

    <div class="dim-name" data-i18n-key="S06.cmp.dim1.name"></div>
    <div class="dim-val"  data-i18n-key="S06.cmp.dim1.v1"></div>
    <div class="dim-val"  data-i18n-key="S06.cmp.dim1.v2"></div>

    <div class="dim-name" data-i18n-key="S06.cmp.dim2.name"></div>
    <div class="dim-val"  data-i18n-key="S06.cmp.dim2.v1"></div>
    <div class="dim-val"  data-i18n-key="S06.cmp.dim2.v2"></div>

    <div class="dim-name" data-i18n-key="S06.cmp.dim3.name"></div>
    <div class="dim-val"  data-i18n-key="S06.cmp.dim3.v1"></div>
    <div class="dim-val"  data-i18n-key="S06.cmp.dim3.v2"></div>
  </div>

  <p class="winner-reason" data-i18n-key="S06.cmp.winner.reason"></p>
</section>

<style>
  .paradigm-compare { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-compare .title { font-size: 56px; margin: 0 0 48px; }
  .paradigm-compare .cmp-grid { display: grid; grid-template-columns: 200px repeat(var(--cols), 1fr); gap: 16px; }
  .paradigm-compare .subj { padding: 24px; background: var(--surface); color: var(--fg); border-radius: 16px; font-size: 40px; text-align: center; }
  .paradigm-compare .subj.is-winner { background: var(--accent); color: var(--bg); }
  .paradigm-compare .dim-name { font-size: 28px; color: var(--muted); }
  .paradigm-compare .dim-val { padding: 20px; background: var(--surface); border-radius: 12px; font-size: 32px; }
  .paradigm-compare .winner-reason { margin-top: 32px; font-size: 28px; color: var(--muted); }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S06');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 20, duration: 0.5, ease: 'power2.out' }, 0);
    tl.from(scope.querySelectorAll('.subj'), { opacity: 0, x: 40, duration: 0.5, ease: 'power2.out', stagger: 0.15 }, 0.3);
    tl.from(scope.querySelectorAll('.dim-name, .dim-val'), { opacity: 0, y: 12, duration: 0.4, ease: 'power2.out', stagger: 0.08 }, 0.7);
    tl.from(scope.querySelector('.winner-reason'), { opacity: 0, duration: 0.4 }, '>+0.4');

    tl.set(scope.querySelectorAll('.subj, .dim-val'), {}, '+=2.0'); // compare 双列同显 ≥ 3.0s

    // emphasis: winner 列 flash-highlight
    tl.to(scope.querySelector('.subj.is-winner'), { backgroundColor: 'var(--accent2, var(--accent))', duration: 0.2, yoyo: true, repeat: 1 });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=0.6');

    window.__timelines = window.__timelines || {};
    window.__timelines["S06"] = tl;
  })();
</script>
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
    { "line": 3, "from_sec": 0.0, "to_sec": 2.0, "note_key": "S07.code.h1.note" },
    { "line": 5, "from_sec": 2.0, "to_sec": 4.0, "note_key": "S07.code.h2.note" }
  ]
}
```

> `lines` 是代码字面量，不走 i18n（代码本身与自然语言无关）；只有 `title_key` 与每条 highlight 的 `note_key` 走 i18n。`from_sec / to_sec` 是相对该 scene 的秒数（不再是 frame）。

**Locale-Neutral 检查**：`title_key` + 每条 highlight 的 `note_key` 走 i18n；`lines / language / line / from_sec / to_sec` 不走。

**动效说明**：entry 整段代码用 `typewriter`（每字 ≥ 35ms 英文字符 / 60ms 汉字）；emphasis 当前 `highlight.line` 加左侧 accent 色块 + 1.05 缩放，右侧 callout `fade-in` 显示 `note_key`；当前行 `stay ≥ 2.0s`；exit `fade-out`。

**`data-i18n-key` 清单**：`S07.title` + 每条 highlight 的 `note_key`。

**实现骨架**：

```html
<!-- paradigm: code_walk -->
<section class="paradigm-code-walk scene" id="S07">
  <h1 class="title" data-i18n-key="S07.title"></h1>
  <pre class="code" data-language="go"><code><span class="line" data-line="1">for {</span>
<span class="line" data-line="2">  select {</span>
<span class="line" data-line="3">  case &lt;-electionTimer:</span>
<span class="line" data-line="4">    becomeCandidate()</span>
<span class="line" data-line="5">  case msg := &lt;-rpcCh:</span>
<span class="line" data-line="6">    handle(msg)</span>
<span class="line" data-line="7">  }</span>
<span class="line" data-line="8">}</span></code></pre>

  <aside class="callout" data-callout-for="3" data-i18n-key="S07.code.h1.note"></aside>
  <aside class="callout" data-callout-for="5" data-i18n-key="S07.code.h2.note"></aside>
</section>

<style>
  .paradigm-code-walk { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-code-walk .title { font-size: 48px; margin: 0 0 32px; }
  .paradigm-code-walk .code { font-family: var(--font-mono); font-size: 28px; line-height: 1.6; background: var(--surface); padding: 32px; border-radius: 16px; }
  .paradigm-code-walk .line.is-active { background: color-mix(in srgb, var(--accent) 18%, transparent); border-left: 4px solid var(--accent); padding-left: 12px; }
  .paradigm-code-walk .callout { position: absolute; right: 80px; max-width: 520px; padding: 24px; background: var(--surface); border-radius: 12px; opacity: 0; }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S07');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 16, duration: 0.5, ease: 'power2.out' }, 0);

    // entry: typewriter（按行 stagger，每行 0.18s）
    tl.from(scope.querySelectorAll('.line'), { opacity: 0, x: -8, duration: 0.18, ease: 'none', stagger: 0.18 }, 0.3);

    // highlights：根据 props.from_sec / to_sec 编排
    const highlights = [
      { line: 3, from: 0.0, to: 2.0, calloutKey: 'S07.code.h1.note' },
      { line: 5, from: 2.0, to: 4.0, calloutKey: 'S07.code.h2.note' },
    ];
    const baseSec = 2.5; // typewriter 完成时刻；按 lines.length × 0.18 估算
    highlights.forEach(({ line, from, to, calloutKey }) => {
      const start = baseSec + from;
      const end = baseSec + to;
      const lineEl = scope.querySelector(`.line[data-line="${line}"]`);
      const callout = scope.querySelector(`.callout[data-callout-for="${line}"]`);
      tl.to(lineEl, { className: '+=is-active', scale: 1.02, duration: 0.2, ease: 'power2.out' }, start);
      tl.to(callout, { opacity: 1, duration: 0.3, ease: 'power2.out' }, start + 0.1);
      tl.set(lineEl, {}, `+=${(end - start).toFixed(2) >= '2.0' ? (end - start) : 2.0}`); // 每行最少 stay 2.0s
      tl.to(lineEl, { className: '-=is-active', scale: 1.0, duration: 0.2 }, end);
      tl.to(callout, { opacity: 0, duration: 0.2 }, end);
    });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=0.5');

    window.__timelines = window.__timelines || {};
    window.__timelines["S07"] = tl;
  })();
</script>
```

> 字幕级别的逐字打字效果可改用 HyperFrames Catalog 的 `kinetic-captions` block（`npx hyperframes add kinetic-captions`），把 typewriter 落到字幕轨而不是代码块。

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
  "illustration_path": "assets/images/election.svg"
}
```

> `metaphor` 字段是范式内部分类标识（不渲染到画面，不走 i18n）；`illustration_path` 是资源路径（同一插画跨 locale 复用）。

**Locale-Neutral 检查**：标题 + 每行 mapping 左右两列 —— 全部 `data-i18n-key`；插画路径与 scene_kind 不走 i18n。

**动效说明**：entry 隐喻主体 `scale-in` + 映射行 `staggered fade-up`；idle `camera-drift`（整体 scale 1.0→1.04 + 微推）；emphasis 行间箭头 `flash-highlight`；exit `fade-out-soft`。

**`data-i18n-key` 清单**：`S08.title` + 每行 `metaphor_term_key` / `concept_term_key`。

**实现骨架**：

```html
<!-- paradigm: metaphor -->
<section class="paradigm-metaphor scene" id="S08">
  <h1 class="title" data-i18n-key="S08.title"></h1>

  <div class="metaphor-row">
    <figure class="illustration">
      <!-- illustration_path 由 build-i18n.mjs 注入或 storyboard 直接写到 src -->
      <img src="assets/images/election.svg" alt="" />
    </figure>

    <table class="mapping">
      <tr><td data-i18n-key="S08.meta.row1.left"></td><td class="arrow">→</td><td data-i18n-key="S08.meta.row1.right"></td></tr>
      <tr><td data-i18n-key="S08.meta.row2.left"></td><td class="arrow">→</td><td data-i18n-key="S08.meta.row2.right"></td></tr>
      <tr><td data-i18n-key="S08.meta.row3.left"></td><td class="arrow">→</td><td data-i18n-key="S08.meta.row3.right"></td></tr>
    </table>
  </div>
</section>

<style>
  .paradigm-metaphor { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-metaphor .title { font-size: 56px; margin: 0 0 48px; }
  .paradigm-metaphor .metaphor-row { display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; }
  .paradigm-metaphor .illustration img { max-width: 100%; height: auto; }
  .paradigm-metaphor .mapping td { padding: 16px 24px; font-size: 32px; }
  .paradigm-metaphor .mapping td.arrow { color: var(--accent); }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S08');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 16, duration: 0.5, ease: 'power2.out' }, 0);
    tl.from(scope.querySelector('.illustration'), { opacity: 0, scale: 0.85, duration: 0.6, ease: 'back.out(1.4)' }, 0.3);
    tl.from(scope.querySelectorAll('.mapping tr'), { opacity: 0, x: 24, duration: 0.45, ease: 'power2.out', stagger: 0.18 }, 0.6);

    tl.set(scope.querySelector('.illustration'), {}, '+=2.5'); // 隐喻主体 ≥ 2.5s

    // idle: camera-drift（整体 scale 1.0 → 1.04）
    gsap.to(scope, { scale: 1.04, duration: 4.0, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    // emphasis: 箭头 flash-highlight
    tl.to(scope.querySelectorAll('.arrow'), { color: 'var(--accent2, var(--accent))', duration: 0.2, yoyo: true, repeat: 1, stagger: 0.1 });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=0.6');

    window.__timelines = window.__timelines || {};
    window.__timelines["S08"] = tl;
  })();
</script>
```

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

**Locale-Neutral 检查**：标题 + 每条数据 `label_key` + 单位 + 注释 全部 `data-i18n-key`；`value / chart_type` 是数据。

**动效说明**：entry 柱条 `draw-path`（width 0→target）+ 数字 `number-tick`（按 `位数 × 120ms` 自适应）；idle 当前活跃数据点 `glow-breath`；emphasis 最大值列 `flash-highlight`；exit `fade-out`。

**`data-i18n-key` 清单**：`S09.title`、`S09.chart.d1/d2/d3.label`、`S09.chart.unit`、`S09.chart.annotation`。

**实现骨架**：

```html
<!-- paradigm: chart -->
<section class="paradigm-chart scene" id="S09">
  <h1 class="title" data-i18n-key="S09.title"></h1>

  <div class="chart bar-chart" data-chart-type="bar">
    <div class="bar-row">
      <span class="label" data-i18n-key="S09.chart.d1.label"></span>
      <div class="bar" data-value="40" style="--target: 40%;"></div>
      <span class="value" data-target="40">0</span>
      <span class="unit" data-i18n-key="S09.chart.unit"></span>
    </div>
    <div class="bar-row">
      <span class="label" data-i18n-key="S09.chart.d2.label"></span>
      <div class="bar" data-value="35" style="--target: 35%;"></div>
      <span class="value" data-target="35">0</span>
      <span class="unit" data-i18n-key="S09.chart.unit"></span>
    </div>
    <div class="bar-row">
      <span class="label" data-i18n-key="S09.chart.d3.label"></span>
      <div class="bar" data-value="25" style="--target: 25%;"></div>
      <span class="value" data-target="25">0</span>
      <span class="unit" data-i18n-key="S09.chart.unit"></span>
    </div>
  </div>

  <p class="annotation" data-i18n-key="S09.chart.annotation"></p>
</section>

<style>
  .paradigm-chart { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-chart .title { font-size: 56px; margin: 0 0 32px; }
  .paradigm-chart .bar-row { display: grid; grid-template-columns: 200px 1fr 100px 80px; gap: 16px; align-items: center; margin-bottom: 16px; font-size: 28px; }
  .paradigm-chart .bar { height: 32px; background: var(--accent); border-radius: 4px; width: 0; }
  .paradigm-chart .annotation { margin-top: 32px; font-size: 24px; color: var(--muted); }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S09');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 16, duration: 0.5, ease: 'power2.out' }, 0);
    tl.from(scope.querySelectorAll('.bar-row .label'), { opacity: 0, x: -16, duration: 0.4, ease: 'power2.out', stagger: 0.12 }, 0.3);

    // bar 柱条 draw-path：width 0 → target
    scope.querySelectorAll('.bar').forEach((b, i) => {
      const target = parseFloat(b.dataset.value);
      tl.to(b, { width: `${target}%`, duration: 0.7, ease: 'power2.out' }, 0.5 + i * 0.12);
    });

    // number-tick：值从 0 滚到 target
    scope.querySelectorAll('.value').forEach((v, i) => {
      const target = parseFloat(v.dataset.target);
      const digits = String(Math.floor(target)).length;
      const dur = Math.min(Math.max(digits * 0.12, 0.6), 1.5); // clamp(位数 × 120ms, 600ms, 1500ms)
      tl.to(v, {
        innerText: target,
        duration: dur,
        ease: 'power1.out',
        snap: { innerText: 1 },
      }, 0.5 + i * 0.12);
    });

    tl.set(scope.querySelectorAll('.bar'), {}, '+=2.5'); // 图表末态 ≥ 2.5s

    // emphasis: 最大值列 flash-highlight
    tl.to(scope.querySelector('.bar[data-value="40"]'), { backgroundColor: 'var(--accent2, var(--accent))', duration: 0.2, yoyo: true, repeat: 1 });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=0.5');

    window.__timelines = window.__timelines || {};
    window.__timelines["S09"] = tl;
  })();
</script>
```

> 复杂图表（堆叠柱 / 雷达 / sankey 等）建议直接 `npx hyperframes add data-chart`，把 props 喂给 `<hf-data-chart>` 节点；`build-i18n.mjs` 仍按 `data-i18n-key` 协议注入 label / unit / annotation。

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

**Locale-Neutral 检查**：标题 + 每个事件 `t_key / label_key / note_key` 全部 `data-i18n-key`；`highlight_index` 是结构数据。

**动效说明**：entry 时间轴线 `draw-path`（dashoffset → 0）+ 节点 `staggered fade-up`；idle 当前节点 `glow-breath`；emphasis `highlight_index` 节点 `scale-pulse`；exit `fade-out`。

**`data-i18n-key` 清单**：`S10.title` + 每个事件的 3 个 key（t / label / note）。

**实现骨架**：

```html
<!-- paradigm: timeline -->
<section class="paradigm-timeline scene" id="S10">
  <h1 class="title" data-i18n-key="S10.title"></h1>

  <div class="tl-wrap">
    <svg class="tl-line" viewBox="0 0 1600 4" preserveAspectRatio="none">
      <line x1="0" y1="2" x2="1600" y2="2" stroke="var(--muted)" stroke-width="3" stroke-dasharray="1600" stroke-dashoffset="1600" />
    </svg>
    <ol class="events">
      <li class="evt" data-idx="0" style="--x: 10%;">
        <span class="dot"></span>
        <span class="t"     data-i18n-key="S10.evt1.t"></span>
        <span class="label" data-i18n-key="S10.evt1.label"></span>
        <span class="note"  data-i18n-key="S10.evt1.note"></span>
      </li>
      <li class="evt is-highlight" data-idx="1" style="--x: 50%;">
        <span class="dot"></span>
        <span class="t"     data-i18n-key="S10.evt2.t"></span>
        <span class="label" data-i18n-key="S10.evt2.label"></span>
        <span class="note"  data-i18n-key="S10.evt2.note"></span>
      </li>
      <li class="evt" data-idx="2" style="--x: 90%;">
        <span class="dot"></span>
        <span class="t"     data-i18n-key="S10.evt3.t"></span>
        <span class="label" data-i18n-key="S10.evt3.label"></span>
        <span class="note"  data-i18n-key="S10.evt3.note"></span>
      </li>
    </ol>
  </div>
</section>

<style>
  .paradigm-timeline { padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); }
  .paradigm-timeline .title { font-size: 56px; margin: 0 0 48px; }
  .paradigm-timeline .tl-wrap { position: relative; width: 100%; }
  .paradigm-timeline .tl-line { width: 100%; height: 4px; }
  .paradigm-timeline .events { list-style: none; padding: 0; position: relative; }
  .paradigm-timeline .evt { position: absolute; left: var(--x); transform: translateX(-50%); text-align: center; display: flex; flex-direction: column; gap: 8px; align-items: center; }
  .paradigm-timeline .dot { width: 16px; height: 16px; border-radius: 50%; background: var(--accent); }
  .paradigm-timeline .evt.is-highlight .dot { width: 24px; height: 24px; box-shadow: 0 0 16px var(--accent); }
  .paradigm-timeline .t { font-size: 24px; color: var(--muted); }
  .paradigm-timeline .label { font-size: 32px; }
  .paradigm-timeline .note { font-size: 22px; color: var(--muted); max-width: 240px; }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S10');
    const tl = gsap.timeline({ paused: true });

    tl.from(scope.querySelector('.title'), { opacity: 0, y: 16, duration: 0.5, ease: 'power2.out' }, 0);

    // 时间轴 draw-path
    tl.to(scope.querySelector('.tl-line line'), { strokeDashoffset: 0, duration: 0.8, ease: 'power1.inOut' }, 0.3);

    // 事件 staggered fade-up
    tl.from(scope.querySelectorAll('.evt'), { opacity: 0, y: 16, duration: 0.45, ease: 'power2.out', stagger: 0.18 }, 0.7);

    tl.set(scope.querySelectorAll('.evt'), {}, '+=2.0');

    // emphasis: highlight 节点 scale-pulse
    tl.to(scope.querySelector('.evt.is-highlight .dot'), { scale: 1.2, duration: 0.25, yoyo: true, repeat: 1, ease: 'back.out(1.4)' });

    // idle: highlight 节点 glow-breath
    gsap.to(scope.querySelector('.evt.is-highlight .dot'), { boxShadow: '0 0 24px 8px var(--accent)', duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=0.6');

    window.__timelines = window.__timelines || {};
    window.__timelines["S10"] = tl;
  })();
</script>
```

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

> `kind` 是版式分类（不显示），不走 i18n；`highlight_keyword_key` 指向需要被高亮渲染的关键词文本——`build-i18n.mjs` 注入后，scene 内 JS 会在 `title_key` 文本中 `split` 并替换为 accent 色 span。

**Locale-Neutral 检查**：title / subtitle / highlight_keyword / credit 全部 `data-i18n-key`；`kind` 不走 i18n。

**动效说明**：entry 标题 `fade-up` + 副标题延迟 0.2s `fade-up`；idle 卡片边框 `line-pulse` 或背景 `particle-drift`；emphasis 关键词 `underline-sweep`（accent 色横线 220ms 划过）；exit `fade-out-soft`。

**`data-i18n-key` 清单**：`S11.card.title` / `subtitle` / `highlight` / `credit`。

**实现骨架**：

```html
<!-- paradigm: concept_card -->
<section class="paradigm-concept-card scene" id="S11" data-kind="term">
  <div class="bg-particles" aria-hidden="true">
    <span class="particle"></span><span class="particle"></span><span class="particle"></span>
    <span class="particle"></span><span class="particle"></span><span class="particle"></span>
  </div>

  <h1 class="card-title">
    <span class="text" data-i18n-key="S11.card.title"></span>
    <span class="underline" aria-hidden="true"></span>
  </h1>
  <p class="card-subtitle" data-i18n-key="S11.card.subtitle"></p>
  <small class="card-credit" data-i18n-key="S11.card.credit"></small>

  <!-- highlight_keyword 用于 build-i18n.mjs 注入后由 inline JS 二次 split-replace -->
  <meta data-highlight-keyword data-i18n-key="S11.card.highlight" />
</section>

<style>
  .paradigm-concept-card { position: absolute; inset: 0; display: grid; place-items: center; padding: 80px; background: var(--bg); color: var(--fg); font-family: var(--font-sans); text-align: center; }
  .paradigm-concept-card .card-title { font-size: 72px; margin: 0; position: relative; display: inline-block; }
  .paradigm-concept-card .card-title .underline { position: absolute; left: 0; bottom: -8px; height: 6px; background: var(--accent); width: 0; }
  .paradigm-concept-card .card-title em { color: var(--accent); font-style: normal; }
  .paradigm-concept-card .card-subtitle { font-size: 32px; color: var(--muted); margin-top: 24px; max-width: 1200px; }
  .paradigm-concept-card .card-credit { font-size: 22px; color: var(--muted); margin-top: 32px; }
  .paradigm-concept-card .bg-particles { position: absolute; inset: 0; pointer-events: none; }
  .paradigm-concept-card .particle { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: var(--accent); opacity: 0.3; }
</style>

<script>
  (function () {
    const scope = document.querySelector('#S11');
    const tl = gsap.timeline({ paused: true });

    // build-i18n.mjs 注入完成后，把 title 中的 highlight 关键词替换为 <em>
    const titleEl = scope.querySelector('.card-title .text');
    const hlMeta = scope.querySelector('meta[data-highlight-keyword]');
    const hlText = hlMeta && hlMeta.getAttribute('content') /* 兼容 */ || hlMeta.dataset.value || hlMeta.textContent;
    if (hlText && titleEl.textContent.includes(hlText)) {
      titleEl.innerHTML = titleEl.textContent.split(hlText).join(`<em>${hlText}</em>`);
    }

    // entry: 标题 fade-up，副标题延迟 0.2s
    tl.from(scope.querySelector('.card-title'), { opacity: 0, y: 24, duration: 0.6, ease: 'power2.out' }, 0);
    tl.from(scope.querySelector('.card-subtitle'), { opacity: 0, y: 16, duration: 0.5, ease: 'power2.out' }, 0.2);
    tl.from(scope.querySelector('.card-credit'), { opacity: 0, duration: 0.4 }, 0.6);

    tl.set(scope.querySelector('.card-title'), {}, '+=2.0'); // 标题 ≥ 2.0s

    // emphasis: underline-sweep
    tl.to(scope.querySelector('.card-title .underline'), { width: '100%', duration: 0.22, ease: 'power2.out' });

    // idle: 粒子飘动 + 卡片边框脉冲
    gsap.to(scope.querySelectorAll('.particle'), {
      x: () => gsap.utils.random(-40, 40),
      y: () => gsap.utils.random(-40, 40),
      duration: 4.0,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      stagger: 0.3,
    });

    tl.to(scope, { opacity: 0, duration: 0.3, ease: 'power1.in' }, '+=1.0');

    window.__timelines = window.__timelines || {};
    window.__timelines["S11"] = tl;
  })();
</script>
```

> 锚点镜（`kind: "thesis"`）建议把 `tl.set(...)` 占位段拉到 ≥ 3.0s（让观众有"凝视时间"），背景再叠 `flash-through-white` 转场（`npx hyperframes add flash-through-white`）作为收尾过场。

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

---

## HyperFrames Catalog 扩展

storyboard 的 `paradigm_extension` 字段可指定 Catalog block 名（无须替换主 paradigm）：

| Catalog block          | 安装命令                                      | 推荐用法                                     |
|------------------------|-----------------------------------------------|---------------------------------------------|
| `data-chart`           | `npx hyperframes add data-chart`              | 替代 chart 范式中的复杂图（堆叠 / 雷达 / sankey）|
| `swiss-grid`           | `npx hyperframes add swiss-grid`              | flow / compare 的精细对齐排版                |
| `nyt-graph`            | `npx hyperframes add nyt-graph`               | architecture / timeline 的高级图层           |
| `kinetic-captions`     | `npx hyperframes add kinetic-captions`        | 字幕轨的逐字打字机 / 弹跳效果                |
| `shader-transitions`   | `npx hyperframes add shader-transitions`      | 章节转场（GLSL 着色器）                      |
| `flash-through-white`  | `npx hyperframes add flash-through-white`     | hook → 主体 / 锚点的"白闪过场"               |

接入方式：`build-i18n.mjs` 在装配时把 block 节点（如 `<hf-data-chart>`）注入到 scene-host 内部；block 的可见文本仍走 `data-i18n-key` 协议。

---

## 反模式

- ❌ 一镜混用两种范式（例如又是 flow 又是 chart）。要拆。
- ❌ 在 architecture 里堆超过 8 个组件。归并或拆镜。
- ❌ chart 范式编造原文没有的数字。宁可不做。
- ❌ code_walk 一次贴超过 30 行代码。截选。
- ❌ scene HTML 里硬编码任何中 / 英 / 日 / 韩 / 印尼裸字面量字符串。
- ❌ scene `<script>` 中调用 `tl.play()`（与 HyperFrames seek 抢控制权）。
- ❌ scene `<script>` 创建 timeline 时漏写 `{ paused: true }`。
- ❌ 直接用 `gsap.to('.x', { y: 20 })` 把元素动到一个心算的"最终位置"——必须 Layout Before Animation：先把 hero frame 静态画对，再用 `gsap.from` 描述入场。
