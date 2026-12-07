#!/usr/bin/env node
// Render a Vega-Lite spec (.json), an SVG file or an HTML page to journal-sized
// SVG / PDF / PNG / HTML. PDF and PNG are produced with the locally installed
// Chrome or Edge through playwright-core (no browser download).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

// Find a dependency in the working directory, next to this script, or on NODE_PATH, so the skill folder
// itself can stay read-only (some sandboxes do not allow npm install there).
async function need(...names) {
  const bases = [path.join(process.cwd(), 'x.js'), fileURLToPath(import.meta.url),
    ...(process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean).map((p) => path.join(p, 'x.js'))];
  for (const name of names) for (const b of bases) {
    try { return await import(pathToFileURL(createRequire(b).resolve(name)).href); } catch { /* next */ }
  }
  console.error(`找不到 ${names.join(' / ')}。在工作目录运行 npm i ${names[names.length - 1]}（或在本技能 scripts/ 目录运行 npm install）后重试。`);
  process.exit(2);
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');
const PX_PER_MM = 96 / 25.4;

const HELP = `用法:
  node render.mjs <input.vl.json|input.svg|input.html> --out <输出路径前缀> --width-mm <宽> --height-mm <高>
选项:
  --formats svg,pdf,png,html   需要的格式（默认全部；HTML 输入不生成 html）
  --dpi 300                    PNG 分辨率
  --theme nature|cell|report|poster   覆盖规格里的 usermeta.theme
  --lang en|zh                 覆盖规格里的 usermeta.lang（zh 切换中文字体栈）
  --browser <exe 路径>         指定 Chrome/Edge 可执行文件
示例:
  node render.mjs fig1.vl.json --out out/fig1 --width-mm 89 --height-mm 70`;

function parseArgs(argv) {
  const args = { formats: ['svg', 'pdf', 'png', 'html'], dpi: 300 };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--out') args.out = next();
    else if (a === '--width-mm') args.widthMm = parseFloat(next());
    else if (a === '--height-mm') { const v = next(); args.heightMm = v === 'auto' ? 'auto' : parseFloat(v); }
    else if (a === '--formats') args.formats = next().split(',').map((s) => s.trim().toLowerCase());
    else if (a === '--dpi') args.dpi = parseFloat(next());
    else if (a === '--theme') args.theme = next();
    else if (a === '--lang') args.lang = next();
    else if (a === '--browser') args.browser = next();
    else rest.push(a);
  }
  args.input = rest[0];
  return args;
}

function fail(msg) {
  console.error(`错误: ${msg}`);
  process.exit(2);
}

function isObj(v) {
  return v && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(base, over) {
  if (!isObj(base)) return over;
  if (!isObj(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = isObj(v) && isObj(base[k]) ? deepMerge(base[k], v) : v;
  return out;
}

function replaceFont(obj, font) {
  if (Array.isArray(obj)) return obj.map((v) => replaceFont(v, font));
  if (isObj(obj)) return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, replaceFont(v, font)]));
  return obj === '$FONT' ? font : obj;
}

function isCompound(spec) {
  return ['facet', 'hconcat', 'vconcat', 'concat', 'repeat'].some((k) => k in spec);
}

function findBrowser(explicit) {
  const candidates = [
    explicit,
    process.env.SCI_WEB_FIGURE_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

// Give the root <svg> physical size (mm) while keeping its coordinate system.
function setPhysicalSize(svg, widthMm, heightMm) {
  const open = svg.match(/<svg\b[^>]*>/);
  if (!open) fail('SVG 中找不到 <svg> 根元素');
  let tag = open[0];
  const num = (name) => {
    const m = tag.match(new RegExp(`\\s${name}="([\\d.]+)(px)?"`));
    return m ? parseFloat(m[1]) : undefined;
  };
  if (!/viewBox=/.test(tag)) {
    const w = num('width');
    const h = num('height');
    if (!w || !h) fail('SVG 既没有 viewBox，也没有数值型 width/height，无法确定坐标系');
    tag = tag.replace(/<svg\b/, `<svg viewBox="0 0 ${w} ${h}"`);
  }
  tag = tag.replace(/\s(width|height)="[^"]*"/g, '');
  tag = tag.replace(/<svg\b/, `<svg width="${widthMm}mm" height="${heightMm}mm"`);
  if (!/xmlns=/.test(tag)) tag = tag.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
  return svg.replace(open[0], tag);
}

function wrapperHtml(svg, widthMm, heightMm, extraHead = '', extraBody = '') {
  return `<!doctype html>
<html><head><meta charset="utf-8">
<style>
  @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }
  html, body { margin: 0; padding: 0; background: #ffffff; }
  #figure { width: ${widthMm}mm; height: ${heightMm}mm; overflow: hidden; }
  #figure > svg { width: ${widthMm}mm; height: ${heightMm}mm; display: block; }
</style>${extraHead}
</head><body><div id="figure">${svg}</div>${extraBody}</body></html>`;
}

async function renderVegaLite(specPath, args) {
  let vega = await need('vega'); if (!vega.View) vega = vega.default;
  let vl = await need('vega-lite'); if (!vl.compile) vl = vl.default;
  const dir = path.dirname(path.resolve(specPath));
  let spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const themes = JSON.parse(fs.readFileSync(path.join(SKILL, 'assets/themes.json'), 'utf8'));
  const meta = spec.usermeta || {};
  const themeName = args.theme || meta.theme || 'nature';
  const lang = args.lang || meta.lang || 'en';
  if (!themes[themeName]) fail(`未知主题 ${themeName}，可选: nature, cell, report, poster`);
  const font = themes._fonts[lang === 'zh' ? 'zh' : 'en'];
  const themeConfig = replaceFont(themes[themeName], font);
  spec.config = deepMerge(themeConfig, spec.config || {});

  const W = args.widthMm * PX_PER_MM;
  const H = args.heightMm * PX_PER_MM;
  const compound = isCompound(spec);
  if (!compound) {
    spec.width = W;
    spec.height = H;
    spec.autosize = { type: 'fit', contains: 'padding' };
  }
  const vgSpec = vl.compile(spec).spec;
  const loader = vega.loader({ baseURL: dir + path.sep, mode: 'file' });
  const view = new vega.View(vega.parse(vgSpec), { renderer: 'none', loader });
  await view.runAsync();
  let svg = await view.toSVG();
  view.finalize();
  if (compound) {
    // Compound views keep their own sizes; scale uniformly into the target box.
    const m = svg.match(/<svg\b[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/);
    if (m) {
      const ratio = parseFloat(m[1]) / parseFloat(m[2]);
      if (Math.abs(ratio - args.widthMm / args.heightMm) > 0.03) {
        console.warn(`提示: 分面/拼接图的自然宽高比为 ${ratio.toFixed(2)}，与目标 ${(args.widthMm / args.heightMm).toFixed(2)} 不同；已等比缩放，请检查字号是否仍达标（运行 validate.mjs）。`);
        args.heightMm = +(args.widthMm / ratio).toFixed(2);
      }
    }
  }
  svg = setPhysicalSize(svg, args.widthMm, args.heightMm);

  // Interactive HTML: inline the data so the file is self-contained, try vega-embed from CDN,
  // and fall back to the static SVG when offline.
  const inlined = await inlineData(spec, dir, vega);
  const interactive = `
<script src="https://cdn.jsdelivr.net/npm/vega@5"></script>
<script src="https://cdn.jsdelivr.net/npm/vega-lite@5"></script>
<script src="https://cdn.jsdelivr.net/npm/vega-embed@6"></script>
<script>
  const spec = ${JSON.stringify(inlined)};
  if (window.vegaEmbed) {
    vegaEmbed('#figure', spec, { renderer: 'svg', actions: { export: true, source: true, compiled: false, editor: true } })
      .catch((e) => console.warn('交互渲染失败，显示静态图', e));
  }
</script>`;
  return { svg, html: wrapperHtml(svg, args.widthMm, args.heightMm, '', interactive) };
}

async function inlineData(spec, dir, vega) {
  const loader = vega.loader({ baseURL: dir + path.sep, mode: 'file' });
  const walk = async (node) => {
    if (Array.isArray(node)) return Promise.all(node.map(walk));
    if (!isObj(node)) return node;
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'data' && isObj(v) && typeof v.url === 'string' && !/^https?:/.test(v.url)) {
        const text = await loader.load(v.url);
        const type = (v.format && v.format.type) || (v.url.endsWith('.json') ? 'json' : v.url.endsWith('.tsv') ? 'tsv' : 'csv');
        out.data = { values: vega.read(text, { type, parse: 'auto' }) };
      } else out[k] = await walk(v);
    }
    return out;
  };
  return walk(spec);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.input) {
    console.log(HELP);
    process.exit(args.help ? 0 : 2);
  }
  if (!fs.existsSync(args.input)) fail(`找不到输入文件 ${args.input}`);
  if (!args.out) fail('缺少 --out');
  if (!(args.widthMm > 0) || !(args.heightMm > 0 || args.heightMm === 'auto')) fail('需要 --width-mm 和 --height-mm（毫米；HTML 输入的高度可写 auto）');
  if (args.heightMm === 'auto' && !/.html?$/i.test(args.input)) fail('--height-mm auto 只用于 HTML 输入（示意图）');
  fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });

  const ext = path.extname(args.input).toLowerCase();
  let svg = null;
  let html = null;
  let htmlUrl = null;
  if (ext === '.json') {
    ({ svg, html } = await renderVegaLite(args.input, args));
  } else if (ext === '.svg') {
    svg = setPhysicalSize(fs.readFileSync(args.input, 'utf8').replace(/<\?xml[^>]*>\s*/, ''), args.widthMm, args.heightMm);
    html = wrapperHtml(svg, args.widthMm, args.heightMm);
  } else if (ext === '.html' || ext === '.htm') {
    htmlUrl = pathToFileURL(path.resolve(args.input)).href;
    args.formats = args.formats.filter((f) => f !== 'html');
  } else fail('输入必须是 .json（Vega-Lite）、.svg 或 .html');

  const written = [];
  if (svg && args.formats.includes('svg')) {
    fs.writeFileSync(`${args.out}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`);
    written.push(`${args.out}.svg`);
  }
  if (html && args.formats.includes('html')) {
    fs.writeFileSync(`${args.out}.html`, html);
    written.push(`${args.out}.html`);
  }

  if (args.formats.includes('pdf') || args.formats.includes('png') || (htmlUrl && args.formats.includes('svg'))) {
    const exe = findBrowser(args.browser);
    if (!exe) fail('找不到 Chrome 或 Edge，请用 --browser 指定可执行文件路径（或设置环境变量 SCI_WEB_FIGURE_BROWSER）');
    const pw = await need('playwright-core', 'playwright');
    const chromium = pw.chromium || pw.default.chromium;
    const browser = await chromium.launch({ executablePath: exe, headless: true });
    try {
      const Wpx = Math.round(args.widthMm * PX_PER_MM);
      let Hpx = args.heightMm === 'auto' ? Wpx : Math.round(args.heightMm * PX_PER_MM);
      const context = await browser.newContext({ viewport: { width: Wpx, height: Hpx }, deviceScaleFactor: args.dpi / 96 });
      const page = await context.newPage();
      page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) console.warn(`页面${m.type() === 'error' ? '错误' : '警告'}: ${m.text()}`); });
      if (htmlUrl) await page.goto(htmlUrl, { waitUntil: 'networkidle' });
      else await page.setContent(wrapperHtml(svg, args.widthMm, args.heightMm), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      // diagram-kit pages draw their connectors after layout; wait until they say so.
      await page.waitForFunction(() => !document.querySelector('script[src*="diagram.js"]') || document.documentElement.dataset.diagram === 'ready', null, { timeout: 15000 })
        .catch(() => console.warn('提示: 等待 diagram.js 完成连线超时，输出可能缺少连线'));
      if (args.heightMm === 'auto') {
        const h = await page.evaluate(() => {
          const el = document.querySelector('.dg') || document.body;
          return Math.ceil(el.getBoundingClientRect().height + el.getBoundingClientRect().top);
        });
        Hpx = h;
        args.heightMm = +(h / PX_PER_MM).toFixed(2);
        await page.setViewportSize({ width: Wpx, height: Hpx });
        await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      }
      const overflow = await page.evaluate((w) => document.documentElement.scrollWidth - w, Wpx);
      if (overflow > 1) console.warn(`提示: 页面内容比 ${args.widthMm} mm 宽了约 ${(overflow / PX_PER_MM).toFixed(1)} mm，右侧会被裁掉；请收窄布局或加大 --width-mm`);
      if (args.formats.includes('pdf')) {
        await page.pdf({ path: `${args.out}.pdf`, width: `${args.widthMm}mm`, height: `${args.heightMm}mm`, printBackground: true, pageRanges: '1' });
        written.push(`${args.out}.pdf`);
      }
      if (args.formats.includes('png')) {
        await page.screenshot({ path: `${args.out}.png`, clip: { x: 0, y: 0, width: Wpx, height: Hpx } });
        written.push(`${args.out}.png`);
      }
      if (htmlUrl && args.formats.includes('svg')) {
        const single = await page.evaluate(() => {
          const svgs = document.querySelectorAll('body svg');
          const top = [...svgs].filter((s) => !s.parentElement.closest('svg'));
          return top.length === 1 ? top[0].outerHTML : null;
        });
        if (single) {
          fs.writeFileSync(`${args.out}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n${setPhysicalSize(single, args.widthMm, args.heightMm)}`);
          written.push(`${args.out}.svg`);
        } else console.warn('提示: HTML 页面不是单个顶层 <svg>，未生成 SVG；PDF 仍为矢量，可在 Illustrator/Inkscape 中编辑。');
      }
    } finally {
      await browser.close();
    }
  }
  console.log(`已输出 (${args.widthMm} × ${args.heightMm} mm):`);
  for (const f of written) console.log(`  ${f}`);
}

main().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
