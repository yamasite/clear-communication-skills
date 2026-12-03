// ============================================================================
// Remotion 工程骨架（doc-to-concept-video）
// ----------------------------------------------------------------------------
// 这是一个"单文件参考骨架"，演示 i18n + 多 locale Composition 的标准模式。
// Agent 在 Stage 5 应当把它拆成多个文件落到 outputs/remotion/src/ 下，按
// outputs_structure.md 的目录约定组织。
//
// 文件分发约定（Stage 5.2 拆分时遵守）：
//   theme.ts                  ← 本文件中的 theme 对象
//   i18n.ts                   ← 本文件中的 i18n 加载与 t() 函数（Locale-Neutral 关键）
//   Root.tsx                  ← 本文件中的 RemotionRoot（每个 target_locale 一个 Composition）
//   Video.tsx                 ← 本文件中的 MainVideo（接收 locale prop）
//   paradigms/ConceptCard.tsx ← 本文件中的 ConceptCard
//   paradigms/Flow.tsx        ← 本文件中的 Flow
//   paradigms/Compare.tsx     ← 本文件中的 Compare
//   paradigms/{Architecture, Stack, CodeWalk, Metaphor, Chart, Timeline}.tsx
//                            ← **不在本骨架内**；按 references/scene_library.md 的协议补齐，
//                              所有可见文案都遵循 *_key + t() 取文模式。
//   scenes/Sxx_*.tsx          ← 每个 scene_id 一个文件，调用某 paradigm，
//                              组件签名 `function Sxx({ t, locale }) {...}`，
//                              **禁止**任何裸文案字面量。
//
// 安装依赖：
//   npm i remotion @remotion/cli @remotion/transitions @remotion/shapes \
//         @remotion/media-utils react react-dom
//
// 渲染（master_locale 默认 zh-CN）：
//   npx remotion render MainVideo.zh-CN outputs/exports/final.zh-CN.mp4
// 渲染其他 locale（Stage 7.1 Pass 2 触发后）：
//   npx remotion render MainVideo.ja-JP outputs/exports/final.ja-JP.mp4
// ============================================================================

import React from 'react';
import {
  AbsoluteFill,
  Composition,
  Sequence,
  Audio,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  staticFile,
} from 'remotion';
import {
  TransitionSeries,
  linearTiming,
} from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';

// ============================================================================
// theme.ts —— 颜色 / 字体 / 动效曲线（locale-neutral）
// 字体在 Stage 5.3 装配时按 locale 动态加载（详见 references/i18n_guidelines.md §3）。
// ============================================================================

export const theme = {
  colors: {
    bg: '#0B1020',
    surface: '#141A2E',
    fg: '#F5F7FA',
    muted: '#8892B0',
    accent: '#4FB3FF',
    success: '#5CDB95',
    warning: '#F6C667',
    danger: '#FF6B6B',
    info: '#A78BFA',
  },
  // 实际字体由 Stage 5.3 按 locale 注入，下面的 family 链是"无 i18n 加载时"的 fallback。
  // 切换主题时只改本对象的 colors，font family 不在此硬编码具体语种。
  fonts: {
    sans: 'Inter, "Noto Sans SC", "Noto Sans JP", "Pretendard", system-ui, sans-serif',
    mono: '"JetBrains Mono", "SF Mono", Menlo, monospace',
  },
  shadows: {
    md: '0 12px 32px rgba(0,0,0,0.35)',
    lg: '0 24px 60px rgba(0,0,0,0.45)',
  },
  springs: {
    enter:     { damping: 14, stiffness: 120, mass: 1 },
    emphasize: { damping: 10, stiffness: 200, mass: 0.8 },
    exit:      { damping: 20, stiffness: 180, mass: 0.6 },
  },
};

// ============================================================================
// i18n.ts —— locale 字典加载 + t(key) 函数
// ----------------------------------------------------------------------------
// 这是 Locale-Neutral Visuals 原则的实现层落地点。所有 paradigms 与 scenes
// 必须只通过 `t(key)` 取自然语言文本，禁止硬编码任何裸字面量。
// ----------------------------------------------------------------------------
// 实际生产中 i18n 字典来自 outputs/i18n/<locale>.json：
//   import zhCN from '../../i18n/zh-CN.json';
//   import enUS from '../../i18n/en-US.json';
//   ...
// 没启用的 locale 不要 import（避免打包体积膨胀）。Pass 2 触发某 locale 时
// 由 Agent 在本文件加上对应 import 行。
// ============================================================================

// 演示数据；真实环境从 outputs/i18n/<locale>.json import。
const i18nDicts: Record<string, Record<string, string>> = {
  'zh-CN': {
    'S01.title':         '为什么 Raft 比 Paxos 更被广泛采用？',
    'S01.subtitle':      '—— 一个 5 分钟看懂的共识算法对比',
    'S01.highlight':     'Raft',
    'S03.title':         'Raft 集群里的角色分工',
    'S03.flow.n1':       '客户端',
    'S03.flow.n2':       '网关',
    'S03.flow.n3':       '服务',
    'S06.title':         'Paxos 与 Raft 的核心差异',
    'S06.cmp.subj1':     'Paxos',
    'S06.cmp.subj2':     'Raft',
    'S06.cmp.dim1.name': '可理解性',
    'S06.cmp.dim1.v1':   '晦涩',
    'S06.cmp.dim1.v2':   '易懂',
    'S06.cmp.dim2.name': '工程实现',
    'S06.cmp.dim2.v1':   '细节多',
    'S06.cmp.dim2.v2':   '清晰',
  },
  // 'en-US': enUS,
  // 'ja-JP': jaJP,
};

export type LocaleCode =
  | 'zh-CN'
  | 'en-US'
  | 'ja-JP'
  | 'ko-KR'
  | 'id-ID';

/** 取某 locale 的某 key。缺失时返回 key 本身（便于 Stage 5.4 完整性自检定位）。 */
export function t(locale: LocaleCode, key: string): string {
  return i18nDicts[locale]?.[key] ?? key;
}

/** 给 paradigms / scenes 用的 t-binder：把 locale 闭合掉，组件只关心 key。 */
export const makeT = (locale: LocaleCode) => (key: string): string =>
  t(locale, key);

// ============================================================================
// 通用 hooks
// ============================================================================

const useEnter = (delayFrames = 0) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - delayFrames,
    fps,
    config: theme.springs.enter,
  });
};

// ============================================================================
// paradigms/ConceptCard.tsx
// ----------------------------------------------------------------------------
// 演示"标题 / 副标题 / 高亮关键词 / 署名"全部走 i18n key 的最小范式。
// ============================================================================

export type ConceptCardProps = {
  kind?: 'term' | 'quote' | 'section_title' | 'thesis';
  title_key: string;
  subtitle_key?: string;
  highlight_keyword_key?: string;
  credit_key?: string;
  t: (key: string) => string;
};

export const ConceptCard: React.FC<ConceptCardProps> = ({
  title_key,
  subtitle_key,
  highlight_keyword_key,
  credit_key,
  t,
}) => {
  const a = useEnter(4);
  const b = useEnter(18);
  const c = useEnter(36);

  const title = t(title_key);
  const highlight = highlight_keyword_key ? t(highlight_keyword_key) : undefined;

  const renderTitle = () => {
    if (!highlight || !title.includes(highlight)) return title;
    const parts = title.split(highlight);
    return (
      <>
        {parts[0]}
        <span style={{ color: theme.colors.accent }}>{highlight}</span>
        {parts.slice(1).join(highlight)}
      </>
    );
  };

  return (
    <AbsoluteFill
      style={{
        background: theme.colors.bg,
        fontFamily: theme.fonts.sans,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 96,
      }}
    >
      <div
        style={{
          opacity: a,
          transform: `translateY(${interpolate(a, [0, 1], [40, 0])}px)`,
          fontSize: 84,
          color: theme.colors.fg,
          fontWeight: 700,
          textAlign: 'center',
          maxWidth: 1600,
          lineHeight: 1.25,
        }}
      >
        {renderTitle()}
      </div>
      {subtitle_key && (
        <div
          style={{
            opacity: b,
            transform: `translateY(${interpolate(b, [0, 1], [20, 0])}px)`,
            marginTop: 32,
            fontSize: 36,
            color: theme.colors.muted,
            textAlign: 'center',
            maxWidth: 1400,
            lineHeight: 1.5,
          }}
        >
          {t(subtitle_key)}
        </div>
      )}
      {credit_key && (
        <div
          style={{
            opacity: c * 0.8,
            position: 'absolute',
            bottom: 64,
            fontSize: 24,
            color: theme.colors.muted,
            letterSpacing: 1,
          }}
        >
          {t(credit_key)}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// paradigms/Flow.tsx
// ============================================================================

export type FlowNode = { id: string; label_key: string; icon?: string };
export type FlowProps = {
  title_key: string;
  direction?: 'horizontal' | 'vertical';
  nodes: FlowNode[];
  highlight_index?: number;
  t: (key: string) => string;
};

export const Flow: React.FC<FlowProps> = ({
  title_key,
  direction = 'horizontal',
  nodes,
  highlight_index,
  t,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        background: theme.colors.bg,
        padding: 96,
        fontFamily: theme.fonts.sans,
      }}
    >
      <h1 style={{ color: theme.colors.fg, fontSize: 64, margin: 0 }}>
        {t(title_key)}
      </h1>
      <div
        style={{
          marginTop: 96,
          display: 'flex',
          flexDirection: direction === 'horizontal' ? 'row' : 'column',
          gap: 48,
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
        }}
      >
        {nodes.map((n, i) => {
          const appear = spring({
            frame: frame - i * 10,
            fps,
            config: theme.springs.enter,
          });
          const isHL = highlight_index === i;
          return (
            <React.Fragment key={n.id}>
              <div
                style={{
                  opacity: appear,
                  transform: `scale(${0.8 + 0.2 * appear})`,
                  padding: '36px 56px',
                  borderRadius: 24,
                  background: isHL ? theme.colors.accent : theme.colors.surface,
                  color: isHL ? theme.colors.bg : theme.colors.fg,
                  fontSize: 40,
                  fontWeight: 600,
                  boxShadow: theme.shadows.md,
                  minWidth: 200,
                  textAlign: 'center',
                }}
              >
                {t(n.label_key)}
              </div>
              {i < nodes.length - 1 && (
                <FlowArrow
                  direction={direction}
                  progress={interpolate(
                    frame - i * 10 - 6,
                    [0, 24],
                    [0, 1],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const FlowArrow: React.FC<{
  direction: 'horizontal' | 'vertical';
  progress: number;
}> = ({ direction, progress }) => {
  const len = 120 * progress;
  if (direction === 'horizontal') {
    return (
      <svg width={140} height={20} style={{ overflow: 'visible' }}>
        <line x1={0} y1={10} x2={len} y2={10} stroke={theme.colors.muted} strokeWidth={4} />
        <polygon
          points={`${len},10 ${len - 12},2 ${len - 12},18`}
          fill={theme.colors.muted}
          opacity={progress}
        />
      </svg>
    );
  }
  return (
    <svg width={20} height={140}>
      <line x1={10} y1={0} x2={10} y2={len} stroke={theme.colors.muted} strokeWidth={4} />
      <polygon
        points={`10,${len} 2,${len - 12} 18,${len - 12}`}
        fill={theme.colors.muted}
        opacity={progress}
      />
    </svg>
  );
};

// ============================================================================
// paradigms/Compare.tsx
// ============================================================================

export type CompareProps = {
  title_key: string;
  subjects_keys: string[];
  dimensions: { name_key: string; values_keys: string[] }[];
  winner_index?: number;
  t: (key: string) => string;
};

export const Compare: React.FC<CompareProps> = ({
  title_key,
  subjects_keys,
  dimensions,
  winner_index,
  t,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: theme.colors.bg, padding: 96, fontFamily: theme.fonts.sans }}>
      <h1 style={{ color: theme.colors.fg, fontSize: 64, margin: 0 }}>{t(title_key)}</h1>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `240px repeat(${subjects_keys.length}, 1fr)`,
          marginTop: 64,
          gap: 16,
        }}
      >
        <div />
        {subjects_keys.map((sk, j) => {
          const appear = spring({ frame, fps, config: theme.springs.enter });
          const isWin = winner_index === j;
          return (
            <div
              key={j}
              style={{
                opacity: appear,
                fontSize: 44,
                fontWeight: 700,
                padding: 28,
                background: isWin ? theme.colors.accent : theme.colors.surface,
                color: isWin ? theme.colors.bg : theme.colors.fg,
                borderRadius: 16,
                textAlign: 'center',
              }}
            >
              {t(sk)}
            </div>
          );
        })}
        {dimensions.map((d, i) => {
          const appear = spring({
            frame: frame - 12 - i * 10,
            fps,
            config: theme.springs.enter,
          });
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  opacity: appear,
                  fontSize: 30,
                  color: theme.colors.muted,
                  alignSelf: 'center',
                  paddingLeft: 8,
                }}
              >
                {t(d.name_key)}
              </div>
              {d.values_keys.map((vk, j) => (
                <div
                  key={j}
                  style={{
                    opacity: appear,
                    fontSize: 32,
                    padding: 24,
                    background: theme.colors.surface,
                    color: theme.colors.fg,
                    borderRadius: 12,
                    border:
                      winner_index === j
                        ? `2px solid ${theme.colors.accent}`
                        : '2px solid transparent',
                  }}
                >
                  {t(vk)}
                </div>
              ))}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// 其他范式（Architecture / Stack / CodeWalk / Metaphor / Chart / Timeline）
// ----------------------------------------------------------------------------
// 不在本骨架内提供完整实现，请参考 references/scene_library.md 的 props 协议
// 与实现要点。**所有可见文案统一走 *_key + t() 取文**，组件签名末尾必带
// `t: (key: string) => string` 参数。任何硬编码字面量都会让 Stage 5.4 的
// i18n 完整性自检报错。
// ============================================================================

// ============================================================================
// scenes/* —— 实例化范式（每个 scene_id 一个组件）
// ----------------------------------------------------------------------------
// 注意：scene 不再持有任何字面量；所有数据从 storyboard.<master_locale>.json
// 的 props 字段读取（编译期或装配期注入），文本字段一律是 *_key 形态。
// 这里仅给出"从 storyboard.json 直接展开"的约定示例。
// ============================================================================

type SceneCommonProps = { t: (key: string) => string; locale: LocaleCode };

const S01_Hook: React.FC<SceneCommonProps> = ({ t }) => (
  <ConceptCard
    kind="thesis"
    title_key="S01.title"
    subtitle_key="S01.subtitle"
    highlight_keyword_key="S01.highlight"
    t={t}
  />
);

const S03_Flow: React.FC<SceneCommonProps> = ({ t }) => (
  <Flow
    title_key="S03.title"
    direction="horizontal"
    nodes={[
      { id: 'n1', label_key: 'S03.flow.n1' },
      { id: 'n2', label_key: 'S03.flow.n2' },
      { id: 'n3', label_key: 'S03.flow.n3' },
    ]}
    highlight_index={1}
    t={t}
  />
);

const S06_Compare: React.FC<SceneCommonProps> = ({ t }) => (
  <Compare
    title_key="S06.title"
    subjects_keys={['S06.cmp.subj1', 'S06.cmp.subj2']}
    dimensions={[
      { name_key: 'S06.cmp.dim1.name', values_keys: ['S06.cmp.dim1.v1', 'S06.cmp.dim1.v2'] },
      { name_key: 'S06.cmp.dim2.name', values_keys: ['S06.cmp.dim2.v1', 'S06.cmp.dim2.v2'] },
    ]}
    winner_index={1}
    t={t}
  />
);

// ============================================================================
// Video.tsx —— 顶层装配（接收 locale prop）
// ----------------------------------------------------------------------------
// 真实生产环境，每个 Sequence 的 durationInFrames 必须来自
// outputs/script/timeline.<locale>.json.scenes[].to_frame - from_frame；
// audio_clip 路径形如 audio/<locale>/Sxx.mp3。
// 本骨架用硬编码帧数仅作演示。
// ============================================================================

export const MainVideo: React.FC<{ locale: LocaleCode }> = ({ locale }) => {
  const t = makeT(locale);
  return (
    <AbsoluteFill style={{ background: theme.colors.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={90}>
          <S01_Hook t={t} locale={locale} />
          <Audio src={staticFile(`audio/${locale}/S01.mp3`)} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 12 })}
        />

        <TransitionSeries.Sequence durationInFrames={150}>
          <S03_Flow t={t} locale={locale} />
          <Audio src={staticFile(`audio/${locale}/S03.mp3`)} />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={linearTiming({ durationInFrames: 12 })}
        />

        <TransitionSeries.Sequence durationInFrames={180}>
          <S06_Compare t={t} locale={locale} />
          <Audio src={staticFile(`audio/${locale}/S06.mp3`)} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* 字幕条由 <CaptionBar> 在 Sequence 外部按 captions.<locale>.json 时间轴渲染（略）。 */}
    </AbsoluteFill>
  );
};

// ============================================================================
// Root.tsx —— 为每个 target_locale 注册一个 Composition
// ----------------------------------------------------------------------------
// SKILL.md Stage 5.3 约定：
//   - Pass 1 即为所有 target_locale 注册占位 Composition，便于 Pass 2 直接 render；
//   - durationInFrames 取该 locale 已有 timeline.total_frames，未生成时
//     暂用 master_locale 的 total_frames（Pass 2 触发后会被覆盖）。
// ============================================================================

// 真实生产中，下面的列表与 total_frames 字典应从 outputs/skill_config.json
// 与 outputs/script/timeline.<locale>.json 注入。
const TARGET_LOCALES: LocaleCode[] = ['zh-CN', 'en-US', 'ja-JP', 'ko-KR', 'id-ID'];
const MASTER_LOCALE: LocaleCode = 'zh-CN';

// 占位帧数；按 locale 实测后回写。
const TOTAL_FRAMES_BY_LOCALE: Record<LocaleCode, number> = {
  'zh-CN': 90 + 12 + 150 + 12 + 180,
  'en-US': 90 + 12 + 150 + 12 + 180, // Pass 2 触发后覆盖
  'ja-JP': 90 + 12 + 150 + 12 + 180,
  'ko-KR': 90 + 12 + 150 + 12 + 180,
  'id-ID': 90 + 12 + 150 + 12 + 180,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {TARGET_LOCALES.map((loc) => (
        <Composition
          key={loc}
          id={`MainVideo.${loc}`}
          component={MainVideo}
          durationInFrames={
            TOTAL_FRAMES_BY_LOCALE[loc] ?? TOTAL_FRAMES_BY_LOCALE[MASTER_LOCALE]
          }
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ locale: loc }}
        />
      ))}
    </>
  );
};

// ============================================================================
// 使用说明（Agent 在 Stage 5 必读）
// ----------------------------------------------------------------------------
// 1. 把本文件按"文件分发约定"拆成多个文件落到 outputs/remotion/src/。
// 2. i18n.ts 的 i18nDicts 改为从 ../../i18n/<locale>.json import；只 import
//    target_locales 中已生成字典的 locale，避免打包体积膨胀。
// 3. 在 src/scenes/ 下为 storyboard.md 中的每个 scene_id 创建一个文件，
//    组件签名统一为 `function Sxx({ t, locale }: SceneCommonProps) {...}`，
//    内部调用对应 paradigm，所有可见文本通过 `t(key)` 取，禁止任何字面量。
// 4. Video.tsx 中的 Sequence durationInFrames 必须来自
//    outputs/script/timeline.<locale>.json，**禁止**用 storyboard.duration_sec
//    直接乘 fps（那是估算骨架，未经 TTS 校准）。
// 5. transition_in 字段映射：
//        cut        → 不加 Transition
//        fade       → fade()
//        slide-left → slide({ direction: 'from-right' })
//        wipe       → wipe()  // import { wipe } from '@remotion/transitions/wipe'
// 6. 切换主题：只改 theme 对象的 colors / fonts；其它代码不动。
// 7. 字体按 locale 动态加载：在 i18n.ts 顶部根据 locale 选择
//    @remotion/google-fonts 的对应字体（见 references/i18n_guidelines.md §3）。
// 8. 任何场景代码中**不得**硬编码颜色、字号、间距以外的视觉风格；
//    **不得**出现任何中 / 英 / 日 / 韩 / 印尼裸字面量字符串。
// ============================================================================
