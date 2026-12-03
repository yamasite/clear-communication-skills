# 方法依据来源登记

> 本文件对应 SKILL.md 中所有"公开研究证据""法规底线""水印是声明链"等方法学判断的一手来源登记。每条来源只支持它自己实验/条文范围里的结论，**不可跨模型、跨语言、跨任务外推**。
>
> 本文件**只登记公开一手来源**，不登记内部调研材料。内部观察在 evidence-layering.md 里单独标注。

## 目录
- [1. NIST AI 600-1 GenAI Profile](#1-nist-ai-600-1-genai-profile)
- [2. OpenAI AI Text Classifier 下线公告](#2-openai-ai-text-classifier-下线公告)
- [3. Stanford HAI：GPT 判别器对非母语写作者的偏差](#3-stanford-hai-gpt-判别器对非母语写作者的偏差)
- [4. C2PA Technical Specification 2.2](#4-c2pa-technical-specification-22)
- [5. Google DeepMind SynthID](#5-google-deepmind-synthid)
- [6. 中国《生成式人工智能服务管理暂行办法》](#6-中国生成式人工智能服务管理暂行办法)
- [使用规则](#使用规则)

---

## 1. NIST AI 600-1 GenAI Profile

| 字段 | 内容 |
|---|---|
| 全名 | *Artificial Intelligence Risk Management Framework (AI RMF 1.0): Generative AI Profile* (NIST AI 600-1) |
| 发布机构 | 美国国家标准与技术研究院（NIST） |
| 发布日期 | 2024-07-26 |
| 原始 URL | https://nvlpubs.nist.gov/nistpubs/ai/nist.ai.600-1.pdf |
| 它支持的结论 | 生成式 AI 的风险域包括"信息完整性 / 幻觉 / 数据隐私 / 有害内容"等 12 类，需系统管理。本技能把"事实核验、来源绑定、高风险场景加权"作为审计维度，即对齐此框架。 |
| 它**不**支持的外推 | NIST 是治理框架，不提供任何具体模型的幻觉率、判别器准确率数字；不能用它推断"某模型幻觉率是 X%"。 |

---

## 2. OpenAI AI Text Classifier 下线公告

| 字段 | 内容 |
|---|---|
| 全名 | *New AI classifier for indicating AI-written text*（产品博客 + 下线公告） |
| 发布机构 | OpenAI |
| 上线 / 下线日期 | 2023-01-31 上线；2023-07-20 下线 |
| 原始 URL | https://openai.com/index/new-ai-classifier-for-indicating-ai-written-text |
| 它支持的结论 | 连模型厂商自己都承认商用文本判别器"准确率低下"并主动下线。这是"靠文风判别作者身份不可靠"的一手证据。 |
| 它**不**支持的外推 | 该判别器是 2023 年初版本；不能据此断言"今天所有判别器都同样差"，也不能据此断言"所有 AI 文本都不可检测"。新一代判别器的准确率需另查同期受控实验。 |

---

## 3. Stanford HAI：GPT 判别器对非母语写作者的偏差

| 字段 | 内容 |
|---|---|
| 全名 | *GPT detectors are biased against non-native English writers*（Liang, Yuksekgonul, Mao, Wu, Zou） |
| 发表 | arXiv:2304.02819；Stanford HAI 新闻稿 2023-05-15；后刊于 *Patterns* (Cell Press) |
| 原始 URL | https://hai.stanford.edu/news/ai-detectors-biased-against-non-native-english-writers |
| 它支持的结论 | 受控实验中，7 款商用判别器把真实非母语（TOEFL）作文平均约 61% 误判为 AI，最高一款 97.8%；91 篇中有 89 篇被至少一款误判。误报高度集中于语言表达受限人群。本技能据此规定"不得因文风判作者身份"。 |
| 它**不**支持的外推 | 实验对象是**英文** TOEFL 作文；不能直接外推到中文、代码、学术写作、小说。中文场景的同等质量大规模受控测量在本技能检索范围内未找到，属【未知】。 |

---

## 4. C2PA Technical Specification 2.2

| 字段 | 内容 |
|---|---|
| 全名 | *C2PA Technical Specification 2.2 (Content Credentials)* |
| 发布机构 | Coalition for Content Provenance and Authenticity（C2PA） |
| 发布日期 | 2025-05-01 |
| 原始 URL | https://spec.c2pa.org/specifications/specifications/2.2/specs/ContentCredentials.html |
| 它支持的结论 | 内容凭证是**签名的生成清单（声明链）**，不是判别结论；规范自身承认内嵌"原料（ingredient）"的来源可在、但无法像主资产那样被同等核验。本技能据此规定："检测到 C2PA ≠ 识别出具体作者；C2PA 缺失 ≠ 人写的"。 |
| 它**不**支持的外推 | C2PA 是生成方主动签名，可被剥离、截图、转码后丢失；不能用"有没有 C2PA 标签"反推作者，也不能反推内容质量。 |

---

## 5. Google DeepMind SynthID

| 字段 | 内容 |
|---|---|
| 全名 | *SynthID*（不可见水印，覆盖图像 / 音频 / 文本 / 视频） |
| 发布机构 | Google DeepMind |
| 发布日期 | 2024-05 起陆续公开 |
| 原始 URL | https://deepmind.google/models/synthid/ |
| 它支持的结论 | 水印嵌入内容本身、抗压缩/降噪/变速；但官方与检测器 FAQ 明确："这不是通用 AI 检测器，只能识别采用 SynthID 的公司所产出的媒体"。本技能据此规定："检测到 SynthID ≠ 识别作者；检测不到 ≠ 非 AI"。 |
| 它**不**支持的外推 | 只覆盖 Google DeepMind 采用方；不能用来检测其他厂商模型生成的内容。短文本、被切碎、跨平台转发后基本失效。 |

---

## 6. 中国《生成式人工智能服务管理暂行办法》

| 字段 | 内容 |
|---|---|
| 全名 | 《生成式人工智能服务管理暂行办法》 |
| 发布机构 | 国家互联网信息办公室等七部门 |
| 公布 / 施行日期 | 2023-07-13 公布；2023-08-15 施行 |
| 原始 URL | http://www.cac.gov.cn/2023-07/13/c_1690898327029107.htm |
| 它支持的结论 | 提供和使用生成式 AI 服务应内容真实准确、防止生成违法内容、尊重知识产权与他人权益、发现违法内容须处置并报告。这是国内场景下"质量 + 合规"的法定基线。本技能在审对外发布内容时，把"真实准确、标注义务"作为 H 级红线。 |
| 它**不**支持的外推 | 这是行政规章，不是刑法/民法；具体处罚以执法案例为准。EU AI Act Art.50 等域外法规需另查原文，不据本文件外推。 |

---

## 使用规则

1. **引用方式**：在 SKILL.md / references 里提到"公开研究表明……"时，必须能指回本文件某一条；不能凭印象引用。
2. **不外推**：每条来源都写明了实验/条文边界。引用时必须带上边界，例如"Stanford HAI 2023 年英文 TOEFL 作文实验显示……"，不能简写成"判别器误报率 61%"。
3. **时效**：URL 为检索时（2026-10）的原始链接；模型相关指标随版本快速漂移，引用时须标注实验所用模型与时间。
4. **内部观察单独标注**：evidence-layering.md 里提到的"内部 AIGC 治理三档口径"是内部调研观察，**不作为普遍事实或外部处置依据**，不在本文件登记。
