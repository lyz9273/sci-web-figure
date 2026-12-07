# sci-web-figure

**中文** | [English](#english)

用 Web 技术（HTML/CSS + 组件库 + 自动连线）画**像论文插图一样的科研图**的 Agent Skill：架构图、模型结构/方法图、技术路线、数据管线、流程图、泳道图、机理示意图、图形摘要，也支持 Vega-Lite 数据图。自动检查版面，按毫米尺寸导出矢量 PDF 和 300 dpi PNG。

适用于 Claude Code 以及其他支持 `SKILL.md` 格式（Agent Skills）的 AI agent。

| 学术风格 · 分层架构 | 顶会风格 · 方法图 |
|---|---|
| ![11.1](docs/11.1.png) | ![11.4](docs/11.4.png) |
| **期刊插画 · 实验流程（含图标库）** | **AI4S · 自驱动实验室闭环** |
| ![11.9](docs/11.9.png) | ![11.7](docs/11.7.png) |
| **AI4S · 分子性质预测方法图** | **机器学习 · LoRA 方法图** |
| ![11.6](docs/11.6.png) | ![11.8](docs/11.8.png) |

## 特点

- **结构图为主**：组件库 `assets/diagram-kit/`（`diagram.css` + `diagram.js`）提供区块、节点、判断菱形、泳道、3D 张量、注意力热图、token 序列、冻结/训练徽标等元件，连线写成 JSON，自动走直角线并合并为总线。结构图完全离线。
- **四种风格**：学术（默认，宋体/Times、浅色模块、细线箭头、图下图注）、顶会方法图、期刊插画（扁平科学插画，适合湿实验、组学、AI4S）、现代。
- **科学插画与图标**：内置近 40 种插画（细胞、组织、测序仪、质谱、分子、蛋白、晶体、地球、物理场、机器人等）；随附约 4 700 个开放许可图标，覆盖生物、医学、化学、物理、地学、计算，可离线检索、按配色着色，并自动生成图注署名；可选联网检索 Iconify 和 PhyloPic。
- **自动检查**：`scripts/check.mjs` 检查资源缺失、连线未画完、超出期刊版心、文字溢出、节点重叠、字号过小、连线穿过节点、色调过多等，同时导出 300 dpi PNG。
- **精确尺寸导出**：`scripts/render.mjs` 用本机 Chrome/Edge 输出 89 mm / 183 mm 等精确宽度的矢量 PDF（字体嵌入）和 PNG。
- **数据图**：Vega-Lite 规格 + 期刊主题（`assets/themes.json`），`scripts/validate.mjs` 检查零基线、隐藏筛选、配色和最小字号。
- **画图规范**：图内默认英文、颜色表达语义、不编造结构或数值、示意内容在图注注明等规则都写进了 `SKILL.md`，agent 会按清单反复渲染、自查、修改。

## 安装

**环境要求**：Node.js 18+；本机已安装 Chrome 或 Edge（不会另外下载浏览器）；Python 3（图标脚本只用标准库）。

**Claude Code**

```bash
git clone https://github.com/lyz9273/sci-web-figure.git ~/.claude/skills/sci-web-figure
cd ~/.claude/skills/sci-web-figure/scripts && npm install
```

Windows 下技能目录为 `%USERPROFILE%\.claude\skills\sci-web-figure`。也可以放到项目的 `.claude/skills/` 下，只在该项目里使用。

**其他 agent**：把整个文件夹放到该 agent 的技能目录；只支持导入 zip 的，下载 Release 中的 zip（或自己把本仓库根目录打包成 zip）后导入。

浏览器不在默认位置时，设置环境变量 `SCI_WEB_FIGURE_BROWSER` 为 Chrome/Edge 的可执行文件路径，或给脚本加 `--browser <路径>`。

## 使用

安装后直接用自然语言提需求，agent 会自动调用本技能，例如：

- "画一张 ViT 的模型结构图，期刊双栏 183 mm，学术风格"
- "把这段方法描述画成图形摘要，期刊插画风格：样本采集 → 蛋白提取 → 质谱 → 差异分析 → 标志物验证"
- "我们的系统有前端、调度服务、GPU 集群和对象存储，画一张分层架构图"
- "这张 matplotlib 画的流程图太丑了，帮我重画"

agent 的工作流程：定网格 → 从 `examples/` 中最接近的范例改起 → 运行 `check.mjs` → 看 PNG 自查 → 修改，通常 2–4 轮；最后用 `render.mjs` 导出 PDF/PNG，交付 `fig.pdf`、`fig.png` 以及可编辑的 `fig.html` + `diagram-kit/`。

也可以手动运行脚本：

```bash
# 检查结构图并导出 300 dpi PNG
node scripts/check.mjs output/fig.html
# 导出 183 mm 宽的矢量 PDF 和 PNG（高度自适应）
node scripts/render.mjs output/fig.html --out output/fig --width-mm 183 --height-mm auto --formats pdf,png
# Vega-Lite 数据图：导出并校验
node scripts/render.mjs fig.vl.json --out output/fig --width-mm 89 --height-mm 65
node scripts/validate.mjs --spec fig.vl.json --svg output/fig.svg
# 图标：检索、着色取用、生成署名
python scripts/icons.py search "mass spectrometer"
python scripts/icons.py get bio-mass-spectrometer-ms --tone teal --out output/icons
python scripts/icons.py cite --out output/icons
```

## 目录结构

```
SKILL.md                 技能说明（agent 读取的主文件）
references/icons.md      图标库用法
references/data-plots.md 数据图规范与模板
assets/diagram-kit/      组件库 diagram.css / diagram.js
assets/icons/            图标库 icons.zip + index.tsv + 许可说明
assets/themes.json       Vega-Lite 期刊主题
examples/                9 个完整范例（11.1–11.9）
scripts/                 check.mjs / render.mjs / validate.mjs / icons.py
docs/                    README 预览图
```

所有相对路径都不超过 30 个字符，以免 agent 把技能解压到很深的目录时超出 Windows 260 字符路径上限。

## 图标库

| 前缀 | 来源 | 数量 | 许可 | 内容 |
|---|---|---|---|---|
| `bio-` | [Bioicons](https://bioicons.com) | 1 988 | 逐个：CC0 / CC BY 3.0 / CC BY 4.0 / MIT / BSD | 生物、化学、实验器材（彩色） |
| `hi-` | [Health Icons](https://healthicons.org) | 479 | CC0 | 医学、器官、临床 |
| `tb-` | [Tabler Icons](https://tabler.io/icons) | 1 275 | MIT | 设备、计算、数学、图表、天气、自然 |
| `md-` | [Material Design Icons](https://pictogrammers.com/library/mdi/) | 847 | Apache-2.0 | 科学、医疗、数学、农业、地理 |
| `ph-` | [PhyloPic](https://www.phylopic.org) | 100 | CC0 / PDM / CC BY | 常见模式生物剪影 |

![icons](docs/icons.png)

<sub>预览中的 antibodies 图标：Servier，CC BY 3.0（via Bioicons）。其余为 CC0、MIT 或 Apache-2.0。</sub>

CC BY 图标需要在图注中署名作者、许可并注明经过修改，`icons.py cite` 会生成这句署名。`--no-credit` 只检索无需署名的图标。各来源的版本、筛选规则和许可全文链接见 [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md)。

## 常见问题

- **提示找不到 `playwright-core` / `vega`**：在 `scripts/` 运行 `npm install`，或在当前工作目录 `npm i playwright-core`；脚本也会搜索 `NODE_PATH`。
- **agent 说 `node` 不存在**：部分 agent 的沙箱会改写 PATH。`SKILL.md` 里写了在常见安装位置查找 node 的方法；确实没有 Node 时，agent 会改用 matplotlib 按同一规范作图。
- **Windows 复制文件报"找不到路径"**：技能目录过深时会超出 260 字符上限，用 `robocopy` 复制，或开启系统长路径支持。

## 许可

代码与文档：[MIT](LICENSE)。`assets/icons/` 中的图标保留各自的许可，见 [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md)；再分发时请保留该文件。

---

<a id="english"></a>

# sci-web-figure (English)

[中文](#sci-web-figure) | **English**

An Agent Skill for drawing **research figures that look like journal figures** with web technology (HTML/CSS, a component kit and auto-routed connectors): architecture diagrams, model and method figures, technical roadmaps, data pipelines, flowcharts, swimlanes, mechanism schematics and graphical abstracts, plus Vega-Lite data plots. It checks the layout automatically and exports vector PDF and 300-dpi PNG at exact millimetre sizes.

Works with Claude Code and other AI agents that support the `SKILL.md` (Agent Skills) format. See the previews at the top of this page.

## Features

- **Diagrams first.** The kit in `assets/diagram-kit/` (`diagram.css` + `diagram.js`) provides zones, nodes, decision diamonds, swimlanes, 3D tensors, attention heatmaps, token rows, frozen/trainable badges and more. Connectors are written as JSON and routed automatically as orthogonal lines, with fan-outs merged into a bus. Diagrams work fully offline.
- **Four styles.** Academic (default: serif fonts, light modules, thin black arrows, caption below), conference method figure, journal illustration (flat scientific illustrations for wet-lab, omics and AI4S work), and modern.
- **Illustrations and icons.** Nearly 40 built-in illustrations (cells, tissue, sequencer, mass spectrometer, molecule, protein, crystal, Earth, physical fields, lab robot…). About 4,700 open-licence icons across biology, medicine, chemistry, physics, earth science and computing, with offline search, recolouring to the figure palette and automatic attribution text. Optional online search of Iconify and PhyloPic.
- **Automatic checks.** `scripts/check.mjs` reports missing assets, unfinished connectors, figures wider than the journal column, text overflow, overlapping nodes, small fonts, connectors crossing nodes and too many colours, and exports a 300-dpi PNG.
- **Exact-size export.** `scripts/render.mjs` uses the Chrome or Edge already on your machine to write vector PDF (fonts embedded) and PNG at 89 mm, 183 mm or any other width.
- **Data plots.** Vega-Lite specs with journal themes (`assets/themes.json`). `scripts/validate.mjs` checks zero baselines, hidden filters, palettes and minimum font size.
- **Figure rules built in.** English text by default, colour carries meaning, no invented structure or numbers, schematic content labelled in the caption. The agent renders, self-checks and revises against a checklist.

## Installation

**Requirements:** Node.js 18+; Chrome or Edge installed (no browser download); Python 3 (the icon script uses only the standard library).

**Claude Code**

```bash
git clone https://github.com/lyz9273/sci-web-figure.git ~/.claude/skills/sci-web-figure
cd ~/.claude/skills/sci-web-figure/scripts && npm install
```

On Windows the folder is `%USERPROFILE%\.claude\skills\sci-web-figure`. You can also put it under a project's `.claude/skills/` to use it in that project only.

**Other agents:** copy the whole folder into the agent's skills directory. If the agent only imports zip files, download the zip from Releases (or zip the repository root yourself) and import it.

If your browser is not in a standard location, set `SCI_WEB_FIGURE_BROWSER` to the Chrome/Edge executable, or pass `--browser <path>` to the scripts.

## Usage

Ask in plain language; the agent picks up the skill automatically. For example:

- "Draw a model architecture figure for ViT, 183 mm double column, academic style."
- "Turn this methods paragraph into a graphical abstract in journal-illustration style: sample collection → protein extraction → mass spectrometry → differential analysis → biomarker validation."
- "Our system has a web front end, a scheduler, a GPU cluster and object storage. Draw a layered architecture diagram."
- "This flowchart I made in matplotlib looks ugly. Please redraw it."

The agent sets up a grid, starts from the closest example in `examples/`, runs `check.mjs`, inspects the PNG and revises, usually for 2–4 rounds. It then exports with `render.mjs` and delivers `fig.pdf`, `fig.png` and the editable `fig.html` with its `diagram-kit/` folder.

Running the scripts by hand:

```bash
# check a diagram and export a 300-dpi PNG
node scripts/check.mjs output/fig.html
# vector PDF and PNG, 183 mm wide, height fitted to content
node scripts/render.mjs output/fig.html --out output/fig --width-mm 183 --height-mm auto --formats pdf,png
# Vega-Lite plot: export and validate
node scripts/render.mjs fig.vl.json --out output/fig --width-mm 89 --height-mm 65
node scripts/validate.mjs --spec fig.vl.json --svg output/fig.svg
# icons: search, recolour, attribution
python scripts/icons.py search "mass spectrometer"
python scripts/icons.py get bio-mass-spectrometer-ms --tone teal --out output/icons
python scripts/icons.py cite --out output/icons
```

## Layout

```
SKILL.md                 skill instructions (the file the agent reads)
references/icons.md      icon library guide
references/data-plots.md data-plot rules and templates
assets/diagram-kit/      component kit diagram.css / diagram.js
assets/icons/            icon library icons.zip + index.tsv + licences
assets/themes.json       Vega-Lite journal themes
examples/                nine complete examples (11.1–11.9)
scripts/                 check.mjs / render.mjs / validate.mjs / icons.py
docs/                    README previews
```

Every relative path is at most 30 characters, so the skill still works when an agent unpacks it into a deep folder on Windows (260-character path limit).

`SKILL.md` and the references are written in Chinese; the agent reads them and replies in the user's language. Figure text defaults to English.

## Icon library

| Prefix | Source | Icons | Licence | Content |
|---|---|---|---|---|
| `bio-` | [Bioicons](https://bioicons.com) | 1,988 | per icon: CC0 / CC BY 3.0 / CC BY 4.0 / MIT / BSD | biology, chemistry, lab equipment (colour) |
| `hi-` | [Health Icons](https://healthicons.org) | 479 | CC0 | medicine, organs, clinical |
| `tb-` | [Tabler Icons](https://tabler.io/icons) | 1,275 | MIT | devices, computing, maths, charts, weather, nature |
| `md-` | [Material Design Icons](https://pictogrammers.com/library/mdi/) | 847 | Apache-2.0 | science, medical, maths, agriculture, GIS |
| `ph-` | [PhyloPic](https://www.phylopic.org) | 100 | CC0 / PDM / CC BY | model-organism silhouettes |

CC BY icons need a credit in the figure caption naming the author and licence and noting that the icon was modified; `icons.py cite` writes this sentence. Use `--no-credit` to search only icons that need no credit. Versions, selection rules and licence links for each source are in [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md).

## Troubleshooting

- **`playwright-core` / `vega` not found:** run `npm install` in `scripts/`, or `npm i playwright-core` in your working directory. The scripts also search `NODE_PATH`.
- **The agent says `node` does not exist:** some agent sandboxes rewrite PATH. `SKILL.md` tells the agent where to look for Node; if there really is none, the agent falls back to matplotlib with the same design rules.
- **"Path not found" when copying files on Windows:** the skill folder is too deep for the 260-character limit. Copy with `robocopy`, or enable long paths in Windows.

## Licence

Code and documentation: [MIT](LICENSE). Icons in `assets/icons/` keep their own licences, listed in [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md); keep that file when you redistribute them.
