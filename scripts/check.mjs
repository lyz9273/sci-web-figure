#!/usr/bin/env node
/* sci-web-figure 结构图自动检查 + 300 dpi PNG 导出
 *
 * 用法：node scripts/check.mjs output/fig.html [--png output/fig.png] [--dpi 300] [--max-width-mm 183] [--no-png]
 *
 * 检查项（FAIL 必须修；WARN 需判断后说明理由）：
 *   FAIL  组件库或其他本地资源文件缺失（如 diagram-kit/ 文件夹没放对）
 *   FAIL  图宽超过 --max-width-mm（默认 183 mm，期刊双栏版心）
 *   FAIL  连线脚本没有完成（html[data-diagram="ready"] 未出现）或控制台报错
 *   FAIL  文字溢出所在方框，或溢出整张图
 *   FAIL  两个节点互相重叠，或区块标题压住区块内容
 *   FAIL  正文字号小于 5 pt、上下标小于 4 pt
 *   WARN  连线从无关节点内部穿过，或连线太短（只剩箭头）
 *   WARN  连线标签压在节点上
 *   WARN  除中性色（slate/white）外色调超过 4 种（颜色应当表达类别，而不是装饰）
 *   WARN  正文字号小于 6 pt
 *   WARN  语言：页面为英文却含中文字符；或使用中文（需确认是用户要求）
 * 需要 Node 和 playwright-core（或 playwright）；浏览器依次尝试：自带 Chromium、Chrome、Edge、
 * 环境变量 SCI_WEB_FIGURE_BROWSER 指定的可执行文件。
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
if (!argv.length || argv.includes('-h') || argv.includes('--help')) {
  console.log('用法：node check.mjs fig.html [--png out.png] [--dpi 300] [--max-width-mm 183] [--no-png]');
  process.exit(argv.length ? 0 : 2);
}
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const html = path.resolve(argv[0]);
const dpi = Number(opt('--dpi', 300));
const maxW = Number(opt('--max-width-mm', 183));
const pngOut = argv.includes('--no-png') ? null : path.resolve(opt('--png', html.replace(/\.html?$/i, '') + '.png'));

const fails = [], warns = [];
const FAIL = (m) => fails.push(m), WARN = (m) => warns.push(m);

if (!fs.existsSync(html)) { console.error(`找不到文件：${html}`); process.exit(2); }

// ---- 1. local resources referenced by the page
{
  const src = fs.readFileSync(html, 'utf8');
  const refs = [...src.matchAll(/<(?:link[^>]+href|script[^>]+src|img[^>]+src)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  for (const r of refs) {
    if (/^(https?:|data:|\/\/)/i.test(r)) continue;
    const p = path.resolve(path.dirname(html), decodeURI(r.split(/[?#]/)[0]));
    if (!fs.existsSync(p)) FAIL(`引用的本地文件不存在：${r}（应位于 ${path.relative(process.cwd(), p) || p}）。交付时 fig.html 必须和 diagram-kit/ 文件夹放在同一目录`);
  }
}

// ---- 2. load playwright
function loadPW() {
  const bases = [path.join(process.cwd(), 'x.js'), path.join(path.dirname(html), 'x.js'), import.meta.url,
    ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean).map((p) => path.join(p, 'x.js'))];
  for (const b of bases) for (const name of ['playwright', 'playwright-core']) {
    try { return createRequire(b)(name); } catch { /* next */ }
  }
  return null;
}
const pw = loadPW();
if (!pw) {
  console.error('找不到 playwright。先在工作目录运行：npm i playwright（或 playwright-core），再重试。');
  process.exit(2);
}
async function launch() {
  const tries = [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  if (process.env.SCI_WEB_FIGURE_BROWSER) tries.unshift({ executablePath: process.env.SCI_WEB_FIGURE_BROWSER });
  let last;
  for (const t of tries) { try { return await pw.chromium.launch({ headless: true, ...t }); } catch (e) { last = e; } }
  throw last;
}

const browser = await launch();
const scale = dpi / 96;
const page = await browser.newPage({ deviceScaleFactor: scale, viewport: { width: 1400, height: 1000 } });
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /diagram-kit/.test(m.text()))) consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(String(e)));
page.on('requestfailed', (r) => { if (r.url().startsWith('file:')) consoleErrors.push(`资源加载失败：${decodeURI(r.url())}`); });

await page.goto(pathToFileURL(html).href);
try {
  await page.waitForFunction(() => document.documentElement.dataset.diagram === 'ready', null, { timeout: 15000 });
} catch {
  FAIL('15 秒内没有出现 html[data-diagram="ready"]：diagram.js 未加载或运行出错，连线没有画出来');
}
await page.waitForTimeout(200);
for (const e of consoleErrors) if (!/^Failed to load resource/.test(e)) FAIL(`控制台：${e}`);

// ---- 3. geometry checks inside the page
const r = await page.evaluate(() => {
  const out = { overflow: [], overlap: [], small: [], cross: [], short: [], labelOn: [], tones: {}, theme: '', size: null };
  const fig = document.querySelector('.dg');
  if (!fig) { out.noFig = true; return out; }
  out.theme = [...fig.classList].filter((c) => c !== 'dg').join(' ') || 'modern';
  const F = fig.getBoundingClientRect();
  out.size = { wmm: F.width * 25.4 / 96, hmm: F.height * 25.4 / 96 };
  const name = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const t = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return `${id}${id && t ? ' ' : ''}${t ? `“${t}”` : el.className}`;
  };
  const inside = (a, b, tol = 1.5) => a.left >= b.left - tol && a.right <= b.right + tol && a.top >= b.top - tol && a.bottom <= b.bottom + tol;
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const visible = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0; };

  // text overflow (per text node, against its nearest box, and against the figure)
  const BOX = '.node, .pill, .op, .edge-label, .shape';
  const seen = new Set();
  const walker = document.createTreeWalker(fig, NodeFilter.SHOW_TEXT);
  const smallSeen = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || !visible(el) || el.closest('svg, script, style')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((q) => q.width > 0 && q.height > 0);
    if (!rects.length) continue;
    let box = el.closest(BOX);
    // text deliberately placed outside its box (absolutely positioned badge / step number) is not overflow
    for (let a = el; box && a && a !== box; a = a.parentElement) {
      if (['absolute', 'fixed'].includes(getComputedStyle(a).position)) { box = null; break; }
    }
    // sub/superscripts are judged at 4 pt; ordinary text at 5 pt (FAIL) / 6 pt (WARN)
    const script = !!el.closest('sub, sup');
    const fs = parseFloat(getComputedStyle(el).fontSize) * 0.75; // px → pt (CSS px = 1/96 in)
    const lim = script ? 4 : 6;
    if (fs < lim - 0.05 && !smallSeen.has(el)) { smallSeen.add(el); out.small.push({ pt: +fs.toFixed(1), what: name(el), script }); }
    for (const q of rects) {
      if (box && box !== fig && !inside(q, box.getBoundingClientRect())) {
        if (!seen.has(box)) { seen.add(box); out.overflow.push(`文字超出方框：${name(box)}`); }
        break;
      }
      if (!inside(q, F, 0.5)) {
        if (!seen.has(el)) { seen.add(el); out.overflow.push(`文字超出整张图：${name(el)}`); }
        break;
      }
    }
  }

  // node overlap
  const nodes = [...fig.querySelectorAll('.node')].filter(visible);
  const R = nodes.map((n) => n.getBoundingClientRect());
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    if (nodes[i].contains(nodes[j]) || nodes[j].contains(nodes[i])) continue;
    if (inter(R[i], R[j]) > 4) out.overlap.push(`${name(nodes[i])} ↔ ${name(nodes[j])}`);
  }

  // zone headings (absolutely positioned in some themes) must not run into the zone's content
  for (const head of fig.querySelectorAll('.zone-head')) {
    const zone = head.closest('.zone'); if (!zone || !visible(head)) continue;
    const rg = document.createRange(); rg.selectNodeContents(head);
    const hr = [...rg.getClientRects()].filter((q) => q.width > 0 && q.height > 0);
    const items = [...zone.querySelectorAll('.node, .ill, .toks, .heat, .vec, .cube, .fmap, .bank, .decision, .pill, .lbl, .hl, img')]
      .filter((e) => visible(e) && !head.contains(e) && !e.contains(head));
    const hit = items.find((e) => { const b = e.getBoundingClientRect(); return hr.some((q) => inter(q, b) > 4); });
    if (hit) out.overlap.push(`区块标题 ${name(head)} 压住了 ${name(hit)}（标题换行或区块上边距不够：缩短标题、加宽区块或加大 --zone-pad 上边距）`);
  }

  // edges crossing unrelated nodes
  const svg = [...fig.querySelectorAll(':scope > svg')].pop();
  const paths = svg ? [...svg.querySelectorAll('path')].filter((p) => !p.closest('defs, marker')) : [];
  paths.forEach((p, k) => {
    const L = p.getTotalLength(); if (!L) return;
    const M = p.getScreenCTM();
    const Lpx = L * Math.hypot(M.a, M.b);
    const pt = (s) => { const q = p.getPointAtLength(s); return { x: M.a * q.x + M.c * q.y + M.e, y: M.b * q.x + M.d * q.y + M.f }; };
    const ills = [...fig.querySelectorAll('.ill')].map((e) => e.getBoundingClientRect());
    const atIll = (q) => ills.some((b) => q.x >= b.left - 10 && q.x <= b.right + 10 && q.y >= b.top - 10 && q.y <= b.bottom + 10);
    const arrowed = p.hasAttribute('marker-end') || p.hasAttribute('marker-start');
    if (Lpx < 3 && arrowed && !(atIll(pt(0)) && atIll(pt(L)))) out.short.push(`第 ${k + 1} 条连线几乎没有长度（${Lpx.toFixed(0)} px），只剩箭头或标签：两端贴得太近，拉开间距（如加大行距 / gap）或删掉这条线`);
    if (Lpx < 10 && atIll(pt(0)) && atIll(pt(L))) out.short.push(`第 ${k + 1} 条插画之间的连线太短（${Lpx.toFixed(0)} px），几乎只剩箭头：拉开两端插画的间距（缩短说明文字、加大 gap）或删掉这条线`);
    const ends = [pt(0), pt(L)];
    const near = (b, q, d) => q.x >= b.left - d && q.x <= b.right + d && q.y >= b.top - d && q.y <= b.bottom + d;
    const hit = new Set();
    for (let s = 0; s <= L; s += 2) {
      const q = pt(s);
      nodes.forEach((n, i) => {
        if (hit.has(i)) return;
        const b = R[i];
        if (ends.some((e) => near(b, e, 10))) return;                 // endpoint node
        if (q.x > b.left + 3 && q.x < b.right - 3 && q.y > b.top + 3 && q.y < b.bottom - 3) hit.add(i);
      });
    }
    hit.forEach((i) => out.cross.push(`第 ${k + 1} 条连线穿过 ${name(nodes[i])}`));
  });

  // edge labels on nodes
  for (const lab of fig.querySelectorAll('.edge-label')) {
    const b = lab.getBoundingClientRect();
    nodes.forEach((n, i) => { if (inter(b, R[i]) > 6) out.labelOn.push(`标签“${lab.textContent.trim()}”压在 ${name(n)} 上`); });
  }

  // tones in use
  for (const el of fig.querySelectorAll('.node, .zone, .pill')) {
    for (const c of el.classList) if (/^t-/.test(c) && !['t-white', 't-ink', 't-slate'].includes(c)) {
      (out.tones[c.slice(2)] ||= []).push(el.id || name(el));
    }
  }
  // language
  out.lang = (document.documentElement.lang || '').toLowerCase();
  const txt = fig.innerText || '';
  const cjk = txt.match(/[一-鿿]+/g) || [];
  out.cjkCount = cjk.join('').length;
  out.cjkSample = [...new Set(cjk)].slice(0, 4);
  return out;
});

if (r.noFig) FAIL('页面里没有 class="dg" 的图容器');
if (r.size && r.size.wmm > maxW + 0.5) FAIL(`图宽 ${r.size.wmm.toFixed(1)} mm 超过 ${maxW} mm（期刊双栏版心；单栏 89 mm）。投稿时会被整体缩小、字号随之变小：减少每行的模块数或改为多行布局。汇报 / 海报等更宽的用途可加 --max-width-mm 254`);
for (const m of r.overflow) FAIL(m + '（加宽方框、缩短文字，或去掉 white-space: nowrap 允许换行）');
for (const m of r.overlap) FAIL(`节点重叠：${m}`);
{
  const groups = {};
  for (const s of r.small) {
    const bad = s.script ? s.pt < 3.95 : s.pt < 4.95;
    const k = `${bad ? 'F' : 'W'}|${s.pt}|${s.script ? '上下标' : '正文'}`;
    (groups[k] ||= []).push(s.what);
  }
  for (const [k, list] of Object.entries(groups)) {
    const [lvl, pt, kind] = k.split('|');
    const msg = `${kind}字号 ${pt} pt，共 ${list.length} 处（如 ${list.slice(0, 3).join('、')}）；投稿要求正文 ≥ 5 pt（建议 6–8 pt），上下标 ≥ 4 pt`;
    (lvl === 'F' ? FAIL : WARN)(msg);
  }
}
for (const m of r.cross) WARN(m + '（调整 fromSide/toSide/mid，或给连线让出通道）');
for (const m of r.short) WARN(m);
for (const m of r.labelOn) WARN(m);
if (!r.noFig) {
  const zh = (r.lang || '').startsWith('zh');
  if (!zh && r.cjkCount > 0) WARN(`页面声明为英文（lang="${r.lang || '未设置'}"），但图中有 ${r.cjkCount} 个中文字符（如 ${r.cjkSample.join('、')}）。默认应全部译成英文；用户要求中文时改为 lang="zh"`);
  if (zh) WARN('图内语言为中文（lang="zh"）。只有用户要求中文、或明确用于中文期刊 / 学位论文 / 中文汇报时才这样做，否则默认用英文');
}
const tones = Object.keys(r.tones || {});
if (tones.length > 4) WARN(`除中性色外用了 ${tones.length} 种色调（${tones.join('、')}）。颜色应当表达类别：同类节点同色，类别不超过 4 种，其余用中性色；并在图注或图例说明每种颜色的含义`);

// ---- 4. export PNG at target dpi
if (pngOut && !r.noFig) {
  const el = await page.$('.dg');
  await el.screenshot({ path: pngOut, type: 'png' });
}
await browser.close();

// ---- report
const size = r.size ? `${r.size.wmm.toFixed(1)} × ${r.size.hmm.toFixed(1)} mm` : '?';
console.log(`检查：${path.basename(html)}　风格：${r.theme || '?'}　尺寸：${size}`);
if (pngOut && !r.noFig) console.log(`PNG：${pngOut}（${dpi} dpi）`);
for (const m of fails) console.log(`FAIL  ${m}`);
for (const m of warns) console.log(`WARN  ${m}`);
console.log(fails.length ? `结果：${fails.length} 项 FAIL，${warns.length} 项 WARN。FAIL 必须修复后重新运行本脚本。`
  : warns.length ? `结果：无 FAIL，${warns.length} 项 WARN。逐条判断：能改就改，不改的在交付说明里写明理由。`
  : '结果：全部通过。');
process.exit(fails.length ? 1 : 0);
