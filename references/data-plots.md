# 数据图（Vega-Lite）与校验

流程：统计在 Python 里完成 → 干净的长表 `output/data.csv` → 按 9.2 节模板写 `output/fig.vl.json` → 导出 → 运行校验（`validate.mjs --svg` 需要导出的 SVG，所以先导出）→ 写图注。**首选离线导出**：`node <本技能目录>/scripts/render.mjs output/fig.vl.json --out output/fig --width-mm 89 --height-mm 65`（需先在 `scripts/` 运行 `npm install`），直接得到 SVG/PDF/PNG/HTML。注意：`render.mjs` 用 `--width-mm/--height-mm` 设定**整张图**的尺寸（`autosize: fit`），规格里的 `width/height` 会被覆盖；绘图区需要特定比例（如 parity plot 要正方形）时调 `--height-mm`，看 PNG 再微调。Vega-Lite 在空间不足时会自动隐藏部分刻度标签，`validate.mjs` 查不出来：看 PNG 时留意，必要时用 `"axis": {"values": [...]}` 指定刻度。数据图没有 `.caption`，图注草稿（n 的含义、误差类型、统计方法、数据是否为合成/示意）写在交付说明里或单独的 `caption.txt`。没有 Node 时按 9.1 节生成自包含 HTML（从 CDN 加载 Vega-Lite）；也不能联网时改用 9.4 节的 matplotlib 方案。

## 9.1 HTML 模板

用 Python 生成：读入 `fig.vl.json`，把 `data.url` 替换成 `{"values": [...]}`，合并主题 `config`（9.2 节），设置 `width/height`（像素 = 毫米 × 3.7795），然后写入下面的模板：

```html
<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>{{TITLE}}</title>
<script src="https://cdn.jsdelivr.net/npm/vega@5"></script>
<script src="https://cdn.jsdelivr.net/npm/vega-lite@5"></script>
<script src="https://cdn.jsdelivr.net/npm/vega-embed@6"></script>
<style>
  @page { size: {{W_MM}}mm {{H_MM}}mm; margin: 0; }
  html, body { margin: 0; background: #fff; font-family: Arial, "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; }
  #fig { width: {{W_MM}}mm; height: {{H_MM}}mm; }
  .hint { font: 12px/1.6 sans-serif; color: #6B7280; padding: 8px 12px; }
  @media print { .hint, .vega-embed details { display: none !important; } }
</style></head>
<body>
<div id="fig"></div>
<div class="hint">右上角 ⋯ 菜单可导出 SVG / PNG；投稿用矢量 PDF：按 Ctrl+P → "另存为 PDF"，页边距选"无"，纸张即为 {{W_MM}} × {{H_MM}} mm。</div>
<script>
const spec = {{SPEC_JSON}};
vegaEmbed('#fig', spec, {renderer: 'svg', scaleFactor: {svg: 1, png: {{PNG_SCALE}}},
  actions: {export: true, source: true, compiled: false, editor: false}})
  .catch(e => { document.getElementById('fig').innerHTML = '<p style="color:#D55E00">Vega-Lite 加载失败（可能无网络）：' + e + '</p>'; });
</script>
</body></html>
```
- `{{PNG_SCALE}}` = 目标 dpi / 96（300 dpi → 3.125）。
- 规格里加 `"autosize": {"type": "fit", "contains": "padding"}`，让整图（含坐标轴）正好落在 W × H 毫米内。分面/拼接图不用 fit，改为给每个子图设宽高。
- 如果 HTML 预览显示"加载失败"（运行环境无网络），改走9.4 节的 matplotlib 方案，并告诉用户原因。

## 9.2 设计系统与主题、模板

**尺寸**：单栏 89 mm（Cell 85 mm）、1.5 栏 120 mm、双栏 183 mm（Cell 174 mm）；汇报 16:9。
**字号**：期刊成图 6–7 pt，最小 5 pt；面板标签 8 pt 加粗小写。按 96 dpi：1 px = 0.75 pt，7 pt ≈ 9.3 px，6 pt = 8 px。汇报 ≥ 14 pt。
**线宽**：轴线 0.75 px，数据线 1.6 px；去掉上/右边框，需要读数时只留浅色水平网格。
**配色**：Okabe–Ito 色盲安全色 `#0072B2 #E69F00 #009E73 #D55E00 #CC79A7 #56B4E9`；对照组用浅灰 `#9CA3AF`（中灰 `#6B7280` 与蓝色灰度太接近）；顺序色阶 viridis/cividis，发散色阶 blueorange 且中点有意义；只给关键对比用强调色，其余用灰。
**字体**：英文 `Arial, Helvetica, sans-serif`；中文 `Arial, "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`（运行环境已内置 Noto Sans CJK SC）。
**叙事**：期刊图结论写在图注，汇报图标题写结论；直接标注代替图例；并列面板共享坐标轴。

**主题 config（合并到规格顶层 `config`）**：
```json
{
  "background": "#FFFFFF", "padding": 4, "view": {"stroke": null},
  "font": "Arial, 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif",
  "axis": {"labelFontSize": 8, "titleFontSize": 9.33, "titleFontWeight": "normal", "labelColor": "#1A1A1A", "titleColor": "#1A1A1A",
           "domainColor": "#1A1A1A", "domainWidth": 0.75, "tickColor": "#1A1A1A", "tickWidth": 0.75, "tickSize": 3, "grid": false},
  "axisY": {"grid": true, "gridColor": "#E5E7EB", "gridWidth": 0.5},
  "legend": {"labelFontSize": 8, "titleFontSize": 8, "orient": "top", "direction": "horizontal"},
  "header": {"labelFontSize": 9.33, "labelFontWeight": "bold"},
  "range": {"category": ["#0072B2", "#E69F00", "#009E73", "#D55E00", "#CC79A7", "#56B4E9"]},
  "line": {"strokeWidth": 1.6}, "point": {"size": 18, "filled": true}, "text": {"fontSize": 8, "color": "#1A1A1A"}
}
```
汇报主题：把字号放大到 14–15、`line.strokeWidth` 3、`point.size` 70，标题 24 加粗左对齐。

**数据图模板 A：原始点 + 均值 ± SD（小样本组比较首选）**
```json
{
  "data": {"url": "data.csv"},
  "layer": [
    {"transform": [{"window": [{"op": "row_number", "as": "rn"}]},
                   {"calculate": "((datum.rn * 0.6180339887) % 1) - 0.5", "as": "jitter"}],
     "mark": {"type": "point", "filled": true, "opacity": 0.6, "size": 16, "xOffset": {"expr": "datum.jitter * 16"}},
     "encoding": {"x": {"field": "group", "type": "nominal", "title": null, "scale": {"domain": ["Control", "Drug A", "Drug B"]}, "axis": {"labelAngle": 0}},
                  "y": {"field": "value", "type": "quantitative", "title": "Response (a.u.)"},
                  "color": {"field": "group", "type": "nominal", "legend": null, "scale": {"range": ["#9CA3AF", "#0072B2", "#E69F00"]}}}},
    {"mark": {"type": "errorbar", "extent": "stdev", "ticks": {"size": 8}, "thickness": 1, "color": "#1A1A1A"},
     "encoding": {"x": {"field": "group", "type": "nominal", "scale": {"domain": ["Control", "Drug A", "Drug B"]}},
                  "y": {"field": "value", "type": "quantitative", "title": "Response (a.u.)"}}},
    {"mark": {"type": "tick", "thickness": 1.6, "size": 16, "color": "#1A1A1A"},
     "encoding": {"x": {"field": "group", "type": "nominal", "scale": {"domain": ["Control", "Drug A", "Drug B"]}},
                  "y": {"aggregate": "mean", "field": "value", "type": "quantitative", "title": "Response (a.u.)"}}}
  ]
}
```
要点：分类顺序用 `"scale": {"domain": [...]}` 固定，**不要用 `"sort": [...]` 数组**（多图层时会被判为冲突、静默变成字母序），颜色 `range` 按 domain 顺序对应；抖动写在**标记属性** `xOffset` 的表达式里（用编码通道会偏离误差棒）；每层 y 写相同 `title`（否则会拼成 "Response (a.u.), value"）；抖动用行号而非 `random()`，保证可复现。SEM 用 `"extent": "stderr"`；95% CI 建议在 Python 里算好 `lo/hi`，再用 `rule` 画。

**模板 B：折线 + 置信带 + 末端直接标注**（数据：`time, group, mean, lo, hi`）
```json
{
  "data": {"url": "summary.csv"},
  "encoding": {"x": {"field": "time", "type": "quantitative", "title": "Time (h)"},
               "color": {"field": "group", "type": "nominal", "legend": null}},
  "layer": [
    {"mark": {"type": "area", "opacity": 0.18}, "encoding": {"y": {"field": "lo", "type": "quantitative", "title": "Viability (%)"}, "y2": {"field": "hi"}}},
    {"mark": "line", "encoding": {"y": {"field": "mean", "type": "quantitative", "title": "Viability (%)"}}},
    {"mark": {"type": "point", "filled": true, "size": 14}, "encoding": {"y": {"field": "mean", "type": "quantitative", "title": "Viability (%)"}}},
    {"transform": [{"joinaggregate": [{"op": "max", "field": "time", "as": "tmax"}]}, {"filter": "datum.time === datum.tmax"}],
     "mark": {"type": "text", "align": "right", "dy": -9, "fontWeight": "bold"},
     "encoding": {"y": {"field": "mean", "type": "quantitative"}, "text": {"field": "group"}}}
  ]
}
```

**模板 C：显著性括号**（作为额外图层加入模板 A；P 值来自 Python 的检验）
```json
{"data": {"values": [
   {"x1": "Control", "x2": "Drug A", "y": 8.0, "label": "P = 0.001", "xlab": "Control", "at": "edge"},
   {"x1": "Control", "x2": "Drug B", "y": 8.8, "label": "P = 0.02",  "xlab": "Drug A",  "at": "center"}]},
 "layer": [
   {"mark": {"type": "rule", "color": "#1A1A1A", "strokeWidth": 0.8},
    "encoding": {"x": {"field": "x1", "type": "nominal", "scale": {"domain": ["Control", "Drug A", "Drug B"]}}, "x2": {"field": "x2"}, "y": {"field": "y", "type": "quantitative"}}},
   {"transform": [{"filter": "datum.at === 'edge'"}], "mark": {"type": "text", "dy": -3, "fontSize": 8, "baseline": "bottom"},
    "encoding": {"x": {"field": "xlab", "type": "nominal", "scale": {"domain": ["Control", "Drug A", "Drug B"]}, "bandPosition": 1}, "y": {"field": "y", "type": "quantitative"}, "text": {"field": "label"}}},
   {"transform": [{"filter": "datum.at === 'center'"}], "mark": {"type": "text", "dy": -3, "fontSize": 8, "baseline": "bottom"},
    "encoding": {"x": {"field": "xlab", "type": "nominal", "scale": {"domain": ["Control", "Drug A", "Drug B"]}}, "y": {"field": "y", "type": "quantitative"}, "text": {"field": "label"}}}
 ]}
```
标签位置：两组在排序中的位置 i1、i2，若 i1 + i2 为偶数，`xlab` = 位置 (i1+i2)/2 的组且 `at: "center"`；若为奇数，`xlab` = 位置 ⌊(i1+i2)/2⌋ 的组且 `at: "edge"`。别忘了把 y 轴上限留出空间（`"scale": {"domain": [0, 10]}`），且不要用 `resolve: independent`。

其他常用写法：箱线图 `{"mark": {"type": "boxplot", "extent": 1.5, "outliers": false}}` 叠加原始点；热图 `rect` + `"scale": {"scheme": "blueorange", "domainMid": 0}` + 数值 `text` 层；森林图用 `rule`（x=lo, x2=hi，`scale.type: "log"`）+ `square` 点 + x=1 的虚线参考线；分面用 `facet` + `"resolve": {"scale": {"y": "shared"}}`。

## 9.3 校验（Python；有 Node 时也可用 `scripts/validate.mjs`）

```python
import json, math, pathlib, re, csv

def check_figure(spec_path, svg_path=None, width_mm=None, min_pt=5.0):
    out = []
    p = pathlib.Path(spec_path)
    spec = json.loads(p.read_text(encoding="utf-8"))

    def walk(n, trail=()):
        if isinstance(n, dict):
            yield n, trail
            for k, v in n.items():
                yield from walk(v, trail + (k,))
        elif isinstance(n, list):
            for i, v in enumerate(n):
                yield from walk(v, trail + (i,))

    def units(s, enc=None):
        enc = dict(enc or {}); enc.update(s.get("encoding", {}))
        if "mark" in s:
            m = s["mark"]; yield (m if isinstance(m, dict) else {"type": m}), enc
        for k in ("layer", "hconcat", "vconcat", "concat"):
            for c in s.get(k, []):
                yield from units(c, enc if k == "layer" else {})
        if isinstance(s.get("spec"), dict):
            yield from units(s["spec"])

    derived, cols = set(), set()
    for n, _ in walk(spec):
        a = n.get("as")
        if isinstance(a, str): derived.add(a)
        if isinstance(a, list): derived.update(a)
        for k in ("window", "aggregate", "joinaggregate"):
            for w in n.get(k, []) if isinstance(n.get(k), list) else []:
                if isinstance(w, dict) and "as" in w: derived.add(w["as"])
        if "density" in n: derived.update({"value", "density"})
        if "fold" in n: derived.update({"key", "value"})
        if "values" in n and isinstance(n["values"], list):
            for r in n["values"]:
                if isinstance(r, dict): cols.update(r.keys())
        if isinstance(n.get("url"), str):
            f = p.parent / n["url"]
            if not f.exists():
                out.append(("FAIL", f"找不到数据文件 {n['url']}"))
            elif f.suffix in (".csv", ".tsv"):
                with open(f, encoding="utf-8-sig") as fh:
                    cols.update(next(csv.reader(fh, delimiter="\t" if f.suffix == ".tsv" else ",")))
        if "filter" in n and "transform" in _:
            out.append(("WARN", f"filter 变换 {str(n['filter'])[:60]}：剔除数据须在图注说明；仅用于标注定位可忽略"))

    for mark, enc in units(spec):
        if mark.get("type") in ("bar", "area"):
            for ch in ("x", "y"):
                e = enc.get(ch) or {}
                if e.get("type") != "quantitative" or f"{ch}2" in enc: continue
                sc = e.get("scale") or {}
                if sc.get("zero") is False:
                    out.append(("FAIL", f"{mark['type']} 图 {ch} 轴 zero=false：柱/面积必须从零开始"))
                d = sc.get("domain")
                if isinstance(d, list) and d and isinstance(d[0], (int, float)) and d[0] > 0:
                    out.append(("FAIL", f"{mark['type']} 图 {ch} 轴 domain 从 {d[0]} 开始"))
        for ch, e in enc.items():
            if isinstance(e, dict) and isinstance(e.get("field"), str):
                f = e["field"].split(".")[0]
                if cols and f not in cols and f not in derived:
                    out.append(("FAIL", f"通道 {ch} 的字段 {e['field']} 不在数据列 {sorted(cols)} 中"))
            sch = (e.get("scale") or {}).get("scheme") if isinstance(e, dict) else None
            if isinstance(sch, str) and re.match(r"(rainbow|jet|turbo|sinebow|spectral)$", sch, re.I):
                out.append(("FAIL", f"{ch} 用了彩虹色阶 {sch}，请改用 viridis/cividis"))

    # 配色：红绿色盲模拟（Machado 2009）与灰度
    def rgb(h):
        h = h.lstrip("#"); return [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)] if len(h) == 6 else None
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    srgb = lambda c: min(1, max(0, 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))
    M = {"绿色盲": [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
         "红色盲": [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]}
    def lab(c):
        r, g, b = map(lin, c)
        x = (r*.4124 + g*.3576 + b*.1805) / .95047; y = r*.2126 + g*.7152 + b*.0722; z = (r*.0193 + g*.1192 + b*.9505) / 1.08883
        f = lambda t: t ** (1/3) if t > 0.008856 else 7.787 * t + 16/116
        return [116*f(y) - 16, 500*(f(x) - f(y)), 200*(f(y) - f(z))]
    sim = lambda c, m: [srgb(sum(m[i][j] * lin(c[j]) for j in range(3))) for i in range(3)]
    Y = lambda c: sum(w * lin(v) for w, v in zip((.2126, .7152, .0722), c))
    for n, t in walk(spec):
        rng = n.get("range")
        if isinstance(rng, list) and all(isinstance(c, str) and c.startswith("#") for c in rng):
            cs = [(c, rgb(c)) for c in dict.fromkeys(rng) if rgb(c)]
            for i in range(len(cs)):
                for j in range(i + 1, len(cs)):
                    (a, A), (b, B) = cs[i], cs[j]
                    for name, m in M.items():
                        d = math.dist(lab(sim(A, m)), lab(sim(B, m)))
                        if d < 10: out.append(("WARN", f"{a} 与 {b} 在{name}模拟下难区分 (ΔE={d:.1f})，换色或加形状"))
                    if abs(Y(A) - Y(B)) < 0.04: out.append(("WARN", f"{a} 与 {b} 灰度几乎相同，需靠形状/填充区分"))

    # SVG：最小字号（按物理尺寸）与装饰
    if svg_path:
        s = pathlib.Path(svg_path).read_text(encoding="utf-8")
        vb = re.search(r'viewBox="[\d.\-]+[\s,]+[\d.\-]+[\s,]+([\d.]+)', s)
        wm = re.search(r'<svg[^>]*\swidth="([\d.]+)mm"', s)
        W = width_mm or (float(wm.group(1)) if wm else None)
        if vb and W:
            k = W / float(vb.group(1)) / (25.4 / 72)
            sizes = [float(v) * k for v in re.findall(r'font-size\s*[:=]\s*"?\s*([\d.]+)', s)]
            if sizes:
                lo = round(min(sizes), 1)
                out.append(("FAIL" if lo < min_pt else ("WARN" if lo < 6 else "INFO"), f"成图最小字号约 {lo} pt"))
        if re.search(r"<(linear|radial)Gradient|<filter\b", s):
            out.append(("WARN", "使用了渐变/滤镜/阴影：科研图通常不需要"))

    for lv, msg in out: print(f"[{lv}] {msg}")
    n_fail = sum(lv == "FAIL" for lv, _ in out)
    print(f"结果：{n_fail} 个 FAIL，{sum(lv == 'WARN' for lv, _ in out)} 个 WARN")
    return n_fail == 0

check_figure("output/fig.vl.json")                               # 数据图
# check_figure("output/fig.vl.json", "output/schematic.svg", 89)  # 同时检查 SVG 字号
```
校验对象是 `data.url` 仍指向 CSV 的规格文件（内联前的版本）。示意图可以只检查 SVG：随便传一个最小规格 `{"data": {"values": []}, "mark": "point"}` 的路径，或只用其中的 SVG 部分。

## 9.4 回退：matplotlib + 同一套设计规范

当 Vega-Lite 无法加载，或图型不适合 Web 时使用。设计规则不变，只换渲染器：
```python
import matplotlib as mpl, matplotlib.pyplot as plt
mpl.rcParams.update({
    "font.family": "sans-serif",
    "font.sans-serif": ["Arial", "Noto Sans CJK SC", "Microsoft YaHei", "DejaVu Sans"],
    "font.size": 7, "axes.labelsize": 7, "xtick.labelsize": 6, "ytick.labelsize": 6, "legend.fontsize": 6,
    "axes.linewidth": 0.6, "xtick.major.width": 0.6, "ytick.major.width": 0.6, "lines.linewidth": 1.2,
    "axes.spines.top": False, "axes.spines.right": False,
    "axes.prop_cycle": mpl.cycler(color=["#0072B2", "#E69F00", "#009E73", "#D55E00", "#CC79A7", "#56B4E9"]),
    "pdf.fonttype": 42, "ps.fonttype": 42, "svg.fonttype": "none",   # 嵌入字体、SVG 文字可编辑
    "savefig.dpi": 300, "savefig.bbox": "tight", "axes.unicode_minus": False,
})
fig, ax = plt.subplots(figsize=(89/25.4, 60/25.4))   # 毫米 → 英寸
# ... 作图：原始点 + 均值±误差、直接标注、浅色水平网格 ax.yaxis.grid(True, color="#E5E7EB", lw=0.5)
fig.savefig("output/fig.pdf"); fig.savefig("output/fig.svg"); fig.savefig("output/fig.png")
```
注意 `bbox: tight` 会改变最终尺寸；需要精确尺寸时去掉它，并用 `fig.subplots_adjust` 手动留边。
