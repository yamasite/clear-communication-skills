# 清晰表达与多模态讲解技能合集

帮助读者理解信息：用简明语言改写文本，把技术实现转成用户指南，将概念表达为图表、交互组件、3D 场景或视频，并对内容做证据审计。

本合集收录 13 个技能，按任务选择使用。

## 简明语言

| 技能 | 用途 |
| --- | --- |
| [zh-plain-language](skills/zh-plain-language/SKILL.md) | 简明中文改写。 |
| [ste-plain-language](skills/ste-plain-language/SKILL.md) | 按 ASD-STE100 原则改写英文技术内容；正式合规需依据官方标准和项目术语。 |
| [ja-plain-language](skills/ja-plain-language/SKILL.md) | 明确、易读的日语改写。 |
| [ko-plain-language](skills/ko-plain-language/SKILL.md) | 易理解、便于行动的韩语改写。 |
| [id-plain-language](skills/id-plain-language/SKILL.md) | 清晰、简洁的印度尼西亚语改写。 |

## 用户文档与内容质量

| 技能 | 用途 |
| --- | --- |
| [code-to-user-guide](skills/code-to-user-guide/SKILL.md) | 从代码中提取用户可见行为，写成使用说明，附内部标识符检查脚本。 |
| [anti-fluff-writing](skills/anti-fluff-writing/SKILL.md) | 删掉中文写作中的废话、重复和防御性表达。 |
| [grill-ai-slop](skills/grill-ai-slop/SKILL.md) | 审查内容的主张与证据，输出有定位的问题清单和追问。 |

## 图表与交互讲解

| 技能 | 用途 |
| --- | --- |
| [output-to-chart](skills/output-to-chart/SKILL.md) | 将对话或文本中的信息转成图表、流程图、时间线或关系图。 |
| [output-to-interactive-widget](skills/output-to-interactive-widget/SKILL.md) | 将信息转成可筛选、切换、模拟或逐步探索的交互小工具。 |
| [threejs-explainer](skills/threejs-explainer/SKILL.md) | 用 Three.js 构建有证据依据的交互式 3D 讲解，附场景规范模板与校验脚本。 |

## 概念视频

| 技能 | 用途 |
| --- | --- |
| [doc-to-concept-video](skills/doc-to-concept-video/SKILL.md) | 以 Remotion 将复杂概念文档转成解释类或产品介绍视频。 |
| [doc-to-concept-video-hyperframes](skills/doc-to-concept-video-hyperframes/SKILL.md) | 以 HyperFrames 和 HTML、GSAP 制作概念解释视频。 |

视频技能附有叙事、场景、视觉、节奏和多语言参考资料及模板。运行时依赖与音轨要求以对应 `SKILL.md` 为准。

## 使用

下载合集 ZIP，或克隆仓库：

```bash
git clone https://github.com/yamasite/clear-communication-skills.git
```

按所用 Agent 的技能安装方式导入需要的完整技能目录。每个目录以 `SKILL.md` 为入口；保留其 `references/`、`assets/` 和 `scripts/`，让配套文件与相对路径引用可用。

也可以让 Agent 直接读取技能入口，并提供原始材料、受众和交付目标。例如：

```text
读取 skills/output-to-interactive-widget/SKILL.md，
将以下参数说明做成可调参数、观察结果的交互演示。
受众是首次使用该功能的用户；保留原文中的条件和限制。
```

## 来源与整理

技能来自提供的压缩包，包含 53 个有效文件。过滤 macOS 的 `__MACOSX` 与 `._*` 附带文件；HyperFrames 技能中的两处内部安装命令改为其[官方公开安装命令](https://github.com/heygen-com/hyperframes#give-your-coding-agent-the-skills-recommended)：`npx skills add heygen-com/hyperframes`。其他技能文件保持导入内容。

本包部分技能也收录于[对抗 AI 味技能合集](https://github.com/yamasite/anti-ai-slop-skills)。本仓库以此次压缩包的内容为准，两个合集中的同名技能可能有版本差异。
