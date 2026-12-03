// ============================================================================
// build-i18n.mjs
// ----------------------------------------------------------------------------
// 把 outputs/script/timeline.<locale>.json + outputs/script/captions.<locale>.json
// + outputs/i18n/<locale>.json + scenes/Sxx_*.html 装配为
// outputs/hyperframes/index.<locale>.html。
//
// 用法：
//   node scripts/build-i18n.mjs --locale=zh-CN
//   node scripts/build-i18n.mjs --locale=ja-JP
//
// 在 Stage 5.3（master_locale）与 Stage 7.1 Pass 2（其他 locale）都被调用。
//
// 设计约束（与 SKILL.md 一致）：
//   1. 不得修改 scenes/*.html 与 paradigms/*.html（这些是 locale-neutral 的）；
//      仅在装配 index.<locale>.html 时按 i18n 字典替换 data-i18n-key 节点的 textContent。
//   2. timeline.<locale>.json 是单一时间真值——data-start / data-duration 都从中读取，
//      不得独立估时。
//   3. captions 直接 inject 文本（不走字典）。
//   4. GSAP timeline 必须用 { paused: true }，注册到 window.__timelines["<id>"]。
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

// ---------- 1. 解析 CLI 参数 ----------
const args = Object.fromEntries(
  process.argv.slice(2).map((s) => {
    const m = s.match(/^--([^=]+)=(.*)$/);
    return m ? [m[1], m[2]] : [s.replace(/^--/, ''), true];
  }),
);
const locale = args.locale;
if (!locale) {
  console.error('Usage: node scripts/build-i18n.mjs --locale=<locale>');
  process.exit(1);
}

// ---------- 2. 路径约定（相对 outputs/hyperframes/）----------
const HF_ROOT = process.cwd(); // 期望从 outputs/hyperframes/ 运行
const OUT_ROOT = path.resolve(HF_ROOT, '..');
const TEMPLATE_HTML = path.join(HF_ROOT, 'index.template.html');
const SCENES_DIR = path.join(HF_ROOT, 'scenes');
const I18N_PATH = path.join(OUT_ROOT, 'i18n', `${locale}.json`);
const TIMELINE_PATH = path.join(OUT_ROOT, 'script', `timeline.${locale}.json`);
const CAPTIONS_PATH = path.join(OUT_ROOT, 'script', `captions.${locale}.json`);
const SKILL_CONFIG_PATH = path.join(OUT_ROOT, 'skill_config.json');
const OUT_HTML = path.join(HF_ROOT, `index.${locale}.html`);

// ---------- 3. 读输入 ----------
const skillConfig = JSON.parse(fs.readFileSync(SKILL_CONFIG_PATH, 'utf8'));
const i18n = JSON.parse(fs.readFileSync(I18N_PATH, 'utf8'));
const timeline = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
const captions = fs.existsSync(CAPTIONS_PATH)
  ? JSON.parse(fs.readFileSync(CAPTIONS_PATH, 'utf8'))
  : { items: [] };
const template = fs.readFileSync(TEMPLATE_HTML, 'utf8');

const NARRATION_ON = skillConfig.narration !== false;
const THEME = skillConfig.theme || 'serious-science';
const BGM = skillConfig.assets && skillConfig.assets.bgm;
const TOTAL_SEC = Number(timeline.total_sec).toFixed(3);

// ---------- 4. 把 scenes/Sxx_*.html 内联到 scene-host，并按 i18n 替换文本 ----------
function loadSceneHtml(sceneId, paradigm) {
  // 先按 "<scene_id>_<paradigm>.html" 找；找不到回退到任意 "<scene_id>_*.html"。
  const exact = path.join(SCENES_DIR, `${sceneId}_${paradigm}.html`);
  if (fs.existsSync(exact)) return fs.readFileSync(exact, 'utf8');
  const fallback = fs.readdirSync(SCENES_DIR).find((f) => f.startsWith(`${sceneId}_`));
  if (!fallback) throw new Error(`Scene HTML not found for ${sceneId}`);
  return fs.readFileSync(path.join(SCENES_DIR, fallback), 'utf8');
}

function injectI18n(html) {
  // 把 <... data-i18n-key="X" ...></...> 的 textContent 替换为 i18n[X]。
  // 这里用最小化正则（避免引入 cheerio）；scene HTML 必须保证占位元素是空的（仅 self-closing 内容或空）。
  return html.replace(
    /(<([a-zA-Z][\w-]*)\b[^>]*\bdata-i18n-key\s*=\s*"([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g,
    (_, openTag, _tagName, key, _innerOld, closeTag) => {
      const text = i18n[key];
      if (text === undefined) {
        console.warn(`[i18n] missing key in ${locale}.json: ${key}`);
        return `${openTag}${key}${closeTag}`; // 缺失时回退到 key，便于 5.4 自检定位
      }
      return `${openTag}${escapeHtml(text)}${closeTag}`;
    },
  );
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------- 5. 构造模板上下文 ----------
const ctx = {
  LOCALE: locale,
  THEME,
  TOTAL_SEC,
  COMPOSITION_TITLE: `Concept Video — ${locale}`,
  SCENES: timeline.scenes.map((s) => ({
    scene_id: s.scene_id,
    from_sec: Number(s.from_sec).toFixed(3),
    dur_sec: Number(s.to_sec - s.from_sec).toFixed(3),
    SCENE_HTML: injectI18n(loadSceneHtml(s.scene_id, s.paradigm)),
  })),
  NARRATION_AUDIO: NARRATION_ON
    ? timeline.scenes
        .filter((s) => s.audio_clip)
        .map((s) => ({
          LOCALE: locale,
          scene_id: s.scene_id,
          from_sec: Number(s.from_sec).toFixed(3),
          audio_dur_sec: Number((s.audio_clip_duration_ms || 0) / 1000).toFixed(3),
        }))
    : [],
  BGM: BGM ? [{ TOTAL_SEC, BGM_FILE: path.basename(BGM) }] : [],
  CAPTIONS: NARRATION_ON
    ? captions.items.map((c) => ({
        from_sec: Number(c.from_sec).toFixed(3),
        dur_sec: Number(c.to_sec - c.from_sec).toFixed(3),
        TEXT: escapeHtml(c.text),
      }))
    : [],
  TIMELINE_ADDS_JS: timeline.scenes
    .map((s) => {
      const at = Number(s.from_sec).toFixed(3);
      return (
        `if (window.__timelines && window.__timelines["${s.scene_id}"]) {\n` +
        `            tl.add(window.__timelines["${s.scene_id}"], ${at});\n` +
        `          }`
      );
    })
    .join('\n          '),
};

// ---------- 6. 极简 Mustache 渲染（仅支持 {{x}} 与 {{#arr}}...{{/arr}}）----------
function render(tpl, data) {
  // 6.1 处理段落 {{#name}}...{{/name}}
  tpl = tpl.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, name, body) => {
    const arr = data[name];
    if (!Array.isArray(arr) || arr.length === 0) return '';
    return arr.map((item) => render(body, { ...data, ...item })).join('\n');
  });
  // 6.2 处理标量 {{x}}（不转义；scene HTML 已经过 escapeHtml 处理）
  tpl = tpl.replace(/\{\{(\w+)\}\}/g, (_, name) => (data[name] !== undefined ? String(data[name]) : ''));
  return tpl;
}

const html = render(template, ctx);
fs.writeFileSync(OUT_HTML, html, 'utf8');
console.log(`[build-i18n] wrote ${path.relative(HF_ROOT, OUT_HTML)}`);
console.log(`             scenes=${ctx.SCENES.length} captions=${ctx.CAPTIONS.length} narration=${NARRATION_ON ? 'on' : 'off'}`);
