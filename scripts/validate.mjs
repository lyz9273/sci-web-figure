#!/usr/bin/env node
// Automatic checks for scientific figures: zero baselines, hidden filters, data/field
// availability, colour-blind and greyscale distinguishability, minimum physical font
// size, and decorative effects. Prints FAIL / WARN items; exits 1 when anything FAILs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const MM_PER_PT = 25.4 / 72;

const HELP = `用法:
  node validate.mjs [--spec fig.vl.json] [--svg out/fig.svg] [--width-mm 89] [--min-pt 5] [--schematic] [--json]
  --spec       Vega-Lite 规格：检查零基线、filter、数据文件与字段、配色
  --svg        渲染后的 SVG：检查最小字号（按物理尺寸）、渐变/阴影/滤镜
  --width-mm   SVG 的物理宽度（SVG 根元素已写 mm 宽度时可省略）
  --min-pt     最小字号下限，默认 5 pt（低于 6 pt 给 WARN）
  --schematic  示意图模式：允许柔和填充，仅对阴影/滤镜给 WARN
  --json       以 JSON 输出结果`;

const results = [];
const add = (level, code, msg) => results.push({ level, code, msg });

function parseArgs(argv) {
  const a = { minPt: 5 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const next = () => argv[++i];
    if (k === '--spec') a.spec = next();
    else if (k === '--svg') a.svg = next();
    else if (k === '--width-mm') a.widthMm = parseFloat(next());
    else if (k === '--min-pt') a.minPt = parseFloat(next());
    else if (k === '--schematic') a.schematic = true;
    else if (k === '--json') a.json = true;
    else if (k === '--help' || k === '-h') a.help = true;
  }
  return a;
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// ---------- colour science ----------
function hexToRgb(hex) {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.min(1, Math.max(0, v));
};
// Machado, Oliveira & Fernandes (2009), severity 1.0, applied in linear RGB.
const CVD = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
function simulate(rgb, m) {
  const lin = rgb.map(toLin);
  return m.map((row) => toSrgb(row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]));
}
function rgbToLab(rgb) {
  const [r, g, b] = rgb.map(toLin);
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
const deltaE = (a, b) => Math.hypot(...rgbToLab(a).map((v, i) => v - rgbToLab(b)[i]));
const luminance = (rgb) => rgb.map(toLin).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);

function checkPalette(colors, where) {
  const valid = [...new Set(colors)].map((c) => ({ c, rgb: hexToRgb(c) })).filter((x) => x.rgb);
  if (valid.length < 2) return;
  for (let i = 0; i < valid.length; i++) {
    for (let j = i + 1; j < valid.length; j++) {
      const A = valid[i];
      const B = valid[j];
      for (const [name, m] of Object.entries(CVD)) {
        const d = deltaE(simulate(A.rgb, m), simulate(B.rgb, m));
        if (d < 10) add('WARN', 'cvd-confusable', `${where}: ${A.c} 与 ${B.c} 在${{ deuteranopia: '绿色盲', protanopia: '红色盲', tritanopia: '蓝黄色盲' }[name]}模拟下几乎相同 (ΔE=${d.toFixed(1)})，请换色或加形状/线型区分`);
      }
      const dl = Math.abs(luminance(A.rgb) - luminance(B.rgb));
      if (dl < 0.04) add('WARN', 'greyscale-confusable', `${where}: ${A.c} 与 ${B.c} 灰度几乎相同 (ΔY=${dl.toFixed(3)})，灰度打印时需靠形状/填充区分`);
    }
  }
}

// ---------- Vega-Lite spec checks ----------
const RAINBOW = /^(rainbow|jet|turbo|sinebow|spectral)$/i;

function units(spec, inherited = {}) {
  // Yield every unit/layer node with the encoding it effectively sees.
  const out = [];
  const enc = { ...(inherited.encoding || {}), ...(spec.encoding || {}) };
  if (spec.mark) out.push({ mark: typeof spec.mark === 'string' ? { type: spec.mark } : spec.mark, encoding: enc, node: spec });
  for (const k of ['layer', 'hconcat', 'vconcat', 'concat']) if (Array.isArray(spec[k])) for (const s of spec[k]) out.push(...units(s, { encoding: k === 'layer' ? enc : {} }));
  if (isObj(spec.spec)) out.push(...units(spec.spec, {}));
  return out;
}

function walk(node, fn, trail = []) {
  if (Array.isArray(node)) node.forEach((v, i) => walk(v, fn, [...trail, i]));
  else if (isObj(node)) {
    fn(node, trail);
    for (const [k, v] of Object.entries(node)) walk(v, fn, [...trail, k]);
  }
}

function csvColumns(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const sep = file.endsWith('.tsv') ? '\t' : ',';
  return first.split(sep).map((s) => s.trim().replace(/^"|"$/g, ''));
}

function checkSpec(specPath) {
  const dir = path.dirname(path.resolve(specPath));
  let spec;
  try {
    spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  } catch (e) {
    add('FAIL', 'spec-parse', `规格不是合法 JSON: ${e.message}`);
    return;
  }

  // Derived field names (from transforms / aggregates) are not expected in the data file.
  const derived = new Set();
  walk(spec, (n) => {
    if (typeof n.as === 'string') derived.add(n.as);
    if (Array.isArray(n.as)) n.as.forEach((x) => derived.add(x));
    for (const k of ['window', 'aggregate', 'joinaggregate']) if (Array.isArray(n[k])) n[k].forEach((w) => w && w.as && derived.add(w.as));
    if (n.density) ['value', 'density'].forEach((x) => derived.add(x));
    if (n.fold) ['key', 'value'].forEach((x) => derived.add(x));
    if (n.regression || n.loess) [n.regression || n.loess, n.on].forEach((x) => x && derived.add(x));
  });

  // Data sources and their columns.
  const sources = [];
  walk(spec, (n, trail) => {
    if (trail[trail.length - 1] === 'data' && typeof n.url === 'string') sources.push(n.url);
  });
  const columns = new Set();
  for (const url of sources) {
    if (/^https?:/.test(url)) {
      add('WARN', 'remote-data', `数据来自网络 (${url})，不利于复现，建议保存为本地文件`);
      continue;
    }
    const file = path.resolve(dir, url);
    if (!fs.existsSync(file)) {
      add('FAIL', 'data-missing', `找不到数据文件 ${url}`);
      continue;
    }
    if (/\.(csv|tsv)$/i.test(file)) csvColumns(file).forEach((c) => columns.add(c));
    else if (/\.json$/i.test(file)) {
      try {
        const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (Array.isArray(rows) && rows[0]) Object.keys(rows[0]).forEach((c) => columns.add(c));
      } catch {
        add('FAIL', 'data-parse', `数据文件 ${url} 不是合法 JSON`);
      }
    }
  }
  const inlineValues = [];
  walk(spec, (n, trail) => {
    if (trail[trail.length - 1] === 'data' && Array.isArray(n.values)) n.values.forEach((r) => isObj(r) && Object.keys(r).forEach((c) => inlineValues.push(c)));
  });

  for (const u of units(spec)) {
    const type = u.mark.type;
    // Zero baseline for length-encoded marks.
    if (['bar', 'area'].includes(type)) {
      // A ranged mark (x2/y2: error band, interval, Gantt bar) has no baseline. An area's length runs along y
      // (x when orient is horizontal); its other axis is just position.
      const ranged = u.encoding.x2 || u.encoding.y2;
      const chans = ranged ? [] : type === 'area' ? [u.mark.orient === 'horizontal' ? 'x' : 'y'] : ['x', 'y'];
      for (const ch of chans) {
        const e = u.encoding[ch];
        const hasSecond = u.encoding[`${ch}2`];
        if (!e || e.type !== 'quantitative' || hasSecond) continue;
        const sc = e.scale || {};
        if (sc.zero === false) add('FAIL', 'zero-baseline', `${type} 图的 ${ch} 轴设置了 scale.zero=false：柱/面积长度会夸大差异，请从零开始`);
        if (Array.isArray(sc.domain) && typeof sc.domain[0] === 'number' && sc.domain[0] > 0) add('FAIL', 'zero-baseline', `${type} 图的 ${ch} 轴 domain 从 ${sc.domain[0]} 开始而非 0`);
        if (sc.type === 'log') add('WARN', 'bar-log', `${type} 图使用了对数坐标：柱长度失去意义，考虑改用点图`);
      }
    }
    // Fields used in encodings must exist.
    for (const [ch, e] of Object.entries(u.encoding)) {
      if (!isObj(e) || typeof e.field !== 'string') continue;
      const f = e.field.split('.')[0];
      if (derived.has(f) || columns.has(f) || inlineValues.includes(f)) continue;
      if (columns.size === 0 && inlineValues.length === 0) continue;
      add('FAIL', 'field-missing', `编码通道 ${ch} 引用的字段 "${e.field}" 不在数据列中（现有列: ${[...columns].join(', ') || '无'}）`);
    }
    // Rainbow schemes on ordered data.
    for (const [ch, e] of Object.entries(u.encoding)) {
      const scheme = isObj(e) && isObj(e.scale) && (typeof e.scale.scheme === 'string' ? e.scale.scheme : e.scale.scheme && e.scale.scheme.name);
      if (scheme && RAINBOW.test(scheme)) add(e.type === 'nominal' ? 'WARN' : 'FAIL', 'rainbow', `${ch} 通道使用了彩虹类色阶 ${scheme}：亮度不单调，会制造虚假边界，请改用 viridis/cividis`);
    }
  }

  // Filters can silently drop observations.
  walk(spec, (n, trail) => {
    if (n.filter !== undefined && trail.includes('transform')) add('WARN', 'filter', `规格中有 filter 变换 (${JSON.stringify(n.filter).slice(0, 80)})：若用于剔除数据须在图注说明；仅用于选取标注位置可忽略`);
    if (n.sample !== undefined && trail.includes('transform')) add('WARN', 'sample', '规格中有 sample 变换：会随机丢弃数据点');
  });

  // Palette checks: explicit ranges and the theme's categorical range actually used.
  const palettes = [];
  walk(spec, (n, trail) => {
    if (Array.isArray(n.range) && n.range.every((c) => typeof c === 'string')) palettes.push({ colors: n.range, where: `scale.range @ ${trail.join('.')}` });
  });
  const themes = JSON.parse(fs.readFileSync(path.join(SKILL, 'assets/themes.json'), 'utf8'));
  const theme = themes[(spec.usermeta && spec.usermeta.theme) || 'nature'];
  const cat = (spec.config && spec.config.range && spec.config.range.category) || (theme && theme.range && theme.range.category);
  // The theme palette only matters when some nominal colour encoding relies on it (no explicit range).
  const usesDefaultPalette = units(spec).some((u) => {
    const c = u.encoding.color;
    return isObj(c) && c.field && ['nominal', 'ordinal'].includes(c.type) && !(isObj(c.scale) && (c.scale.range || c.scale.scheme));
  });
  if (Array.isArray(cat) && usesDefaultPalette) {
    // Only the first k colours matter; estimate k as 4 unless a nominal colour field is found.
    palettes.push({ colors: cat.slice(0, 4), where: 'config.range.category（前 4 色）' });
  }
  const markColors = [];
  walk(spec, (n) => {
    if (typeof n.color === 'string' && /^#/.test(n.color)) markColors.push(n.color);
  });
  for (const p of palettes) checkPalette(p.colors, p.where);
  if (markColors.length > 1) checkPalette(markColors.filter((c) => !/^#(1A1A1A|000000|FFFFFF|6B7280)$/i.test(c)), '图层固定颜色');
}

// ---------- SVG checks ----------
function checkSvg(svgPath, widthMm, minPt, schematic) {
  const svg = fs.readFileSync(svgPath, 'utf8');
  const open = svg.match(/<svg\b[^>]*>/);
  if (!open) return add('FAIL', 'svg-parse', 'SVG 中找不到根元素');
  const vb = open[0].match(/viewBox="([\d.\-]+)[\s,]+([\d.\-]+)[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
  const wAttr = open[0].match(/\swidth="([\d.]+)(mm|cm|in|px|pt)?"/);
  let physW = widthMm;
  if (!physW && wAttr) {
    const v = parseFloat(wAttr[1]);
    physW = { mm: v, cm: v * 10, in: v * 25.4, pt: v * MM_PER_PT, px: (v * 25.4) / 96 }[wAttr[2] || 'px'];
  }
  const userW = vb ? parseFloat(vb[3]) : wAttr ? parseFloat(wAttr[1]) : undefined;
  if (!physW || !userW) {
    add('WARN', 'size-unknown', '无法确定 SVG 的物理宽度，跳过字号检查（请传 --width-mm）');
  } else {
    const mmPerUnit = physW / userW;
    const sizes = [];
    for (const m of svg.matchAll(/font-size\s*[:=]\s*"?\s*([\d.]+)\s*(px|pt)?/g)) {
      const v = parseFloat(m[1]);
      const unitScale = m[2] === 'pt' ? 96 / 72 : 1;
      sizes.push((v * unitScale * mmPerUnit) / MM_PER_PT);
    }
    for (const m of svg.matchAll(/\sfont="[^"]*?([\d.]+)(px|pt)/g)) sizes.push((parseFloat(m[1]) * (m[2] === 'pt' ? 96 / 72 : 1) * mmPerUnit) / MM_PER_PT);
    if (sizes.length === 0) add('WARN', 'no-text', '未检测到字号设置（文字可能已转为路径，或使用了默认字号），请目视检查');
    else {
      const round1 = (v) => Math.round(v * 10) / 10; // avoid 5.99 → "below 6 pt" noise
      const min = round1(Math.min(...sizes));
      const max = round1(Math.max(...sizes));
      if (min < minPt) add('FAIL', 'font-too-small', `成图最小字号约 ${min.toFixed(1)} pt，低于 ${minPt} pt 下限（物理宽度 ${physW.toFixed(1)} mm）`);
      else if (min < 6) add('WARN', 'font-small', `成图最小字号约 ${min.toFixed(1)} pt，低于常用的 6–7 pt`);
      add('INFO', 'font-range', `成图字号范围约 ${min.toFixed(1)}–${max.toFixed(1)} pt`);
    }
  }
  const hasGrad = /<(linearGradient|radialGradient)\b/.test(svg);
  const hasFilter = /<filter\b|filter\s*[:=]\s*"?\s*(url|drop-shadow|blur)/.test(svg);
  if (!schematic && hasGrad) add('WARN', 'decoration', '数据图中使用了渐变：二维数据不应用渐变表现，除非渐变本身编码了数值');
  if (hasFilter) add('WARN', 'decoration', '使用了滤镜/阴影：科研图中通常不必要，可能影响打印和读数');
  if (/<image\b[^>]*href="data:image\/(png|jpe?g)/i.test(svg)) add('WARN', 'raster-embedded', 'SVG 内嵌了位图：确认分辨率足够，且不是本应矢量化的元素');
}

function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || (!a.spec && !a.svg)) {
    console.log(HELP);
    process.exit(a.help ? 0 : 2);
  }
  if (a.spec) checkSpec(a.spec);
  if (a.svg) checkSvg(a.svg, a.widthMm, a.minPt, a.schematic);
  const fails = results.filter((r) => r.level === 'FAIL').length;
  const warns = results.filter((r) => r.level === 'WARN').length;
  if (a.json) console.log(JSON.stringify({ fails, warns, results }, null, 2));
  else {
    for (const r of results) console.log(`[${r.level}] ${r.code}: ${r.msg}`);
    console.log(`\n结果: ${fails} 个 FAIL, ${warns} 个 WARN${fails ? ' —— 请修复 FAIL 后重新渲染并校验' : ''}`);
  }
  process.exit(fails ? 1 : 0);
}

main();
