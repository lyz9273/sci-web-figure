<div align="center">

# sci-web-figure

**用 Web 技术绘制出版级科研图的 Agent Skill**<br>
*An Agent Skill for publication-quality research figures built with web technology*

[![License: MIT](https://img.shields.io/github/license/lyz9273/sci-web-figure)](LICENSE)
[![Release](https://img.shields.io/github/v/release/lyz9273/sci-web-figure)](https://github.com/lyz9273/sci-web-figure/releases)
![Node.js ≥ 18](https://img.shields.io/badge/node-%E2%89%A518-339933)
![Agent Skills](https://img.shields.io/badge/format-Agent%20Skills-6f42c1)

**简体中文** · [English](#english)

</div>

---

## 概述

sci-web-figure 是一个遵循 `SKILL.md`（Agent Skills）格式的技能包，供 Claude Code 及其他兼容的 AI agent 使用。它以 HTML/CSS 组件库和自动直角连线为基础，绘制符合期刊排版惯例的结构类科研图，包括系统架构图、模型结构与方法图、技术路线图、数据管线、流程图、泳道图、机理示意图和图形摘要；同时支持基于 Vega-Lite 的数据图。

技能内置版面自动检查，并可按毫米尺寸导出嵌入字体的矢量 PDF 与 300 dpi PNG，可直接用于论文、学位论文、基金申请书、学术报告和海报。

<table>
<tr>
<td width="50%" align="center"><img src="docs/11.1.png" alt="学术风格分层架构图"><br><sub>学术风格 · 分层系统架构</sub></td>
<td width="50%" align="center"><img src="docs/11.4.png" alt="顶会风格方法图"><br><sub>顶会风格 · ViT 方法图</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/11.9.png" alt="期刊插画风格实验流程"><br><sub>期刊插画 · 蛋白质组学实验流程</sub></td>
<td align="center"><img src="docs/11.7.png" alt="自驱动实验室闭环"><br><sub>AI4S · 自驱动实验室闭环</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/11.6.png" alt="分子性质预测方法图"><br><sub>AI4S · 消息传递神经网络方法图</sub></td>
<td align="center"><img src="docs/11.8.png" alt="LoRA 方法图"><br><sub>机器学习 · LoRA 微调与部署</sub></td>
</tr>
</table>

## 目录

- [主要功能](#主要功能)
- [环境要求](#环境要求)
- [安装](#安装)
- [使用](#使用)
- [仓库结构](#仓库结构)
- [图标库与许可](#图标库与许可)
- [作图原则](#作图原则)
- [常见问题](#常见问题)
- [参与贡献](#参与贡献)
- [引用](#引用)
- [许可证](#许可证)

## 主要功能

| 模块 | 说明 |
|---|---|
| 组件库 | `assets/diagram-kit/` 提供区块、节点、判断菱形、泳道、3D 张量、注意力热图、token 序列、特征向量、冻结/训练标记等元件；连线以 JSON 描述，自动生成直角走线并合并扇出总线。结构图完全离线运行。 |
| 风格 | 学术（默认）、顶会方法图、期刊插画、现代四种风格，并提供 9 个完整范例。 |
| 插画与图标 | 内置近 40 种科学插画；随附约 4 700 个开放许可图标，覆盖生物、医学、化学、物理、地球科学与计算领域，支持离线检索、按配色重新着色和自动生成署名，可选联网检索 Iconify 与 PhyloPic。 |
| 自动检查 | `scripts/check.mjs` 检查资源缺失、连线未完成、超出期刊版心、文字溢出、元素重叠、区块标题遮挡、字号过小、连线穿过节点、色调过多等问题，并导出 300 dpi PNG。 |
| 导出 | `scripts/render.mjs` 调用本机 Chrome/Edge，按指定毫米宽度导出嵌入字体的矢量 PDF 和 PNG。 |
| 数据图 | Vega-Lite 规格配合期刊主题（`assets/themes.json`）；`scripts/validate.mjs` 检查零基线、隐藏筛选、配色与最小字号。 |

## 环境要求

| 组件 | 版本 | 用途 |
|---|---|---|
| Node.js | 18 及以上 | 版面检查与导出 |
| Chrome 或 Edge | 本机已安装版本 | 渲染引擎（不额外下载浏览器） |
| Python | 3.8 及以上 | 图标检索脚本（仅使用标准库） |

## 安装

### Claude Code

```bash
git clone https://github.com/lyz9273/sci-web-figure.git ~/.claude/skills/sci-web-figure
cd ~/.claude/skills/sci-web-figure/scripts && npm install
```

Windows 下的技能目录为 `%USERPROFILE%\.claude\skills\sci-web-figure`。如只需在某个项目中使用，可将仓库置于该项目的 `.claude/skills/` 目录下。

### 其他兼容 agent

将整个仓库目录复制到该 agent 的技能目录。仅支持 zip 导入的 agent，请从 [Releases](https://github.com/lyz9273/sci-web-figure/releases) 下载 `sci-web-figure.zip` 后导入。

### 浏览器路径

若 Chrome/Edge 未安装在默认位置，请设置环境变量 `SCI_WEB_FIGURE_BROWSER` 指向其可执行文件，或在调用脚本时传入 `--browser <路径>`。

## 使用

### 通过 agent 使用

安装后以自然语言描述需求即可，agent 会自动调用本技能。示例：

- 绘制 Vision Transformer 的模型结构图，学术风格，期刊双栏 183 mm。
- 将以下方法描述绘制为期刊插画风格的图形摘要：样本采集、蛋白提取、质谱检测、差异分析、标志物验证。
- 绘制分层系统架构图，包含 Web 前端、调度服务、GPU 计算集群和对象存储。
- 按期刊规范重绘一张现有的流程图。

agent 的标准流程为：规划网格布局 → 以最接近的范例为模板编写 `fig.html` → 运行 `check.mjs` → 检视 PNG 并修改（通常 2–4 轮）→ 用 `render.mjs` 导出。交付物包括 `fig.pdf`、`fig.png` 以及可编辑的 `fig.html` 与 `diagram-kit/`。

### 命令行

| 脚本 | 功能 | 示例 |
|---|---|---|
| `check.mjs` | 结构图版面检查，导出 300 dpi PNG | `node scripts/check.mjs output/fig.html` |
| `render.mjs` | 按毫米尺寸导出 PDF / PNG / SVG | `node scripts/render.mjs output/fig.html --out output/fig --width-mm 183 --height-mm auto --formats pdf,png` |
| `validate.mjs` | Vega-Lite 数据图校验 | `node scripts/validate.mjs --spec fig.vl.json --svg output/fig.svg` |
| `icons.py` | 图标检索、着色与署名 | `python scripts/icons.py search "mass spectrometer"` |

各脚本均支持 `--help`。图标的完整用法见 [`references/icons.md`](references/icons.md)。

## 仓库结构

```
SKILL.md                  技能说明（agent 读取的主文件）
references/icons.md       图标库使用说明
references/data-plots.md  数据图规范与模板
assets/diagram-kit/       组件库（diagram.css、diagram.js）
assets/icons/             图标库（icons.zip、index.tsv、许可说明）
assets/themes.json        Vega-Lite 期刊主题
examples/                 范例 11.1–11.9
scripts/                  check.mjs、render.mjs、validate.mjs、icons.py
docs/                     README 预览图
```

为兼容将技能解压至较深目录的 agent，仓库内所有相对路径均不超过 30 个字符，以避免触及 Windows 260 字符的路径长度上限。

## 图标库与许可

| 前缀 | 来源 | 数量 | 许可 | 主要内容 |
|---|---|---:|---|---|
| `bio-` | [Bioicons](https://bioicons.com) | 1 988 | 逐个标注：CC0 / CC BY 3.0 / CC BY 4.0 / MIT / BSD | 生物、化学、实验器材 |
| `hi-` | [Health Icons](https://healthicons.org) | 479 | CC0 | 医学、器官、临床 |
| `tb-` | [Tabler Icons](https://tabler.io/icons) | 1 275 | MIT | 设备、计算、数学、图表、气象、自然 |
| `md-` | [Material Design Icons](https://pictogrammers.com/library/mdi/) | 847 | Apache-2.0 | 科学、医疗、数学、农业、地理信息 |
| `ph-` | [PhyloPic](https://www.phylopic.org) | 100 | CC0 / PDM / CC BY | 常见模式生物剪影 |

<p align="center"><img src="docs/icons.png" alt="图标示例" width="90%"></p>
<p align="center"><sub>图标示例。其中 antibodies 图标作者为 Servier，CC BY 3.0（经 Bioicons 获取）；其余为 CC0、MIT 或 Apache-2.0 许可。</sub></p>

使用 CC BY 许可的图标时，须在图注中注明作者、许可名称及修改情况；`icons.py cite` 可自动生成署名语句，`--no-credit` 选项仅检索无需署名的图标。各来源的版本、筛选规则及许可全文链接见 [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md)。

## 作图原则

`SKILL.md` 规定了以下原则，agent 在作图和自查时遵循：

- 图内文字默认使用英文；仅在用户要求或用于中文出版物时使用中文。
- 颜色用于表达类别，全图色调不超过 4 种，并在图注或图例中说明含义。
- 不编造组件、连接、数值或机制；依据推断的结构须在图注中注明。
- 示意性的分子、蛋白、物理场、热图等须注明为示意，不得呈现为真实结果。
- 柱状图和面积图从零开始，不截断坐标轴夸大差异，不以均值柱掩盖小样本分布。

## 常见问题

**提示找不到 `playwright-core` 或 `vega`。** 请在 `scripts/` 目录运行 `npm install`，或在当前工作目录运行 `npm i playwright-core`。脚本会依次在当前目录、技能目录及 `NODE_PATH` 中查找依赖。

**agent 报告找不到 `node`。** 部分 agent 的沙箱会改写 `PATH`。`SKILL.md` 已列出常见安装位置供 agent 查找；若系统确实未安装 Node.js，agent 将改用 matplotlib 并沿用同一套设计规范。

**Windows 下复制文件时提示找不到路径。** 技能目录层级过深时可能超出路径长度上限。可使用 `robocopy` 复制，或在系统中启用长路径支持。

## 参与贡献

欢迎通过 [Issues](https://github.com/lyz9273/sci-web-figure/issues) 报告问题或提出建议，也欢迎提交 Pull Request。提交前请确认：

- 所有范例经 `check.mjs` 检查无 FAIL；
- 新增文件的相对路径不超过 30 个字符；
- 新增图标附有来源与许可信息，且不使用 NC、SA 或 GPL 许可的素材。

## 引用

如本项目对您的工作有所帮助，可按以下格式引用：

```bibtex
@software{sci_web_figure,
  author  = {lyz9273},
  title   = {sci-web-figure: An Agent Skill for Publication-Quality Research Figures},
  year    = {2026},
  version = {1.0.0},
  url     = {https://github.com/lyz9273/sci-web-figure}
}
```

## 许可证

本项目的代码与文档以 [MIT 许可证](LICENSE) 发布。`assets/icons/` 中的图标保留其各自的许可，详见 [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md)；再分发时请一并保留该文件。

---

<a id="english"></a>

<div align="center">

# sci-web-figure

[简体中文](#sci-web-figure) · **English**

</div>

## Overview

sci-web-figure is a skill package in the `SKILL.md` (Agent Skills) format for Claude Code and other compatible AI agents. Built on an HTML/CSS component kit with automatically routed orthogonal connectors, it produces structural research figures that follow journal conventions: system architecture diagrams, model and method figures, technical roadmaps, data pipelines, flowcharts, swimlane diagrams, mechanism schematics and graphical abstracts. Data plots are supported through Vega-Lite.

The skill checks layouts automatically and exports vector PDF with embedded fonts and 300-dpi PNG at exact millimetre sizes, ready for papers, theses, grant proposals, talks and posters. Example figures are shown at the top of this page.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)
- [Repository layout](#repository-layout)
- [Icon library and licences](#icon-library-and-licences)
- [Figure principles](#figure-principles)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Citation](#citation)
- [Licence](#licence)

## Features

| Module | Description |
|---|---|
| Component kit | `assets/diagram-kit/` provides zones, nodes, decision diamonds, swimlanes, 3D tensors, attention heatmaps, token rows, feature vectors and frozen/trainable markers. Connectors are described in JSON and routed as orthogonal lines, with fan-outs merged into a bus. Diagrams work fully offline. |
| Styles | Academic (default), conference method figure, journal illustration and modern, with nine complete examples. |
| Illustrations and icons | Nearly 40 built-in scientific illustrations, plus about 4,700 open-licence icons covering biology, medicine, chemistry, physics, earth science and computing. Icons can be searched offline, recoloured to the figure palette and credited automatically; optional online search covers Iconify and PhyloPic. |
| Automatic checks | `scripts/check.mjs` reports missing assets, unfinished connectors, figures wider than the journal column, text overflow, overlapping elements, zone headings covering content, small fonts, connectors crossing nodes and excessive colours, and exports a 300-dpi PNG. |
| Export | `scripts/render.mjs` uses the local Chrome or Edge to write vector PDF with embedded fonts and PNG at a given width in millimetres. |
| Data plots | Vega-Lite specifications with journal themes (`assets/themes.json`). `scripts/validate.mjs` checks zero baselines, hidden filters, palettes and minimum font size. |

## Requirements

| Component | Version | Purpose |
|---|---|---|
| Node.js | 18 or later | Layout checks and export |
| Chrome or Edge | Installed locally | Rendering engine (no browser download) |
| Python | 3.8 or later | Icon search script (standard library only) |

## Installation

### Claude Code

```bash
git clone https://github.com/lyz9273/sci-web-figure.git ~/.claude/skills/sci-web-figure
cd ~/.claude/skills/sci-web-figure/scripts && npm install
```

On Windows the skills directory is `%USERPROFILE%\.claude\skills\sci-web-figure`. To use the skill in a single project only, place the repository under that project's `.claude/skills/` directory.

### Other compatible agents

Copy the repository directory into the agent's skills directory. For agents that only import zip archives, download `sci-web-figure.zip` from [Releases](https://github.com/lyz9273/sci-web-figure/releases).

### Browser location

If Chrome or Edge is not installed in the default location, set the environment variable `SCI_WEB_FIGURE_BROWSER` to its executable, or pass `--browser <path>` to the scripts.

## Usage

### Through an agent

Describe the figure in natural language; the agent invokes the skill automatically. Examples:

- Draw the model architecture of a Vision Transformer in academic style, 183 mm double column.
- Turn the following methods into a graphical abstract in journal-illustration style: sample collection, protein extraction, mass spectrometry, differential analysis, biomarker validation.
- Draw a layered system architecture with a web front end, a scheduler, a GPU cluster and object storage.
- Redraw an existing flowchart to journal standards.

The standard workflow is: plan a grid layout → write `fig.html` starting from the closest example → run `check.mjs` → inspect the PNG and revise (typically 2–4 rounds) → export with `render.mjs`. Deliverables are `fig.pdf`, `fig.png`, and the editable `fig.html` with `diagram-kit/`.

### Command line

| Script | Function | Example |
|---|---|---|
| `check.mjs` | Diagram layout checks; 300-dpi PNG | `node scripts/check.mjs output/fig.html` |
| `render.mjs` | PDF / PNG / SVG export at exact size | `node scripts/render.mjs output/fig.html --out output/fig --width-mm 183 --height-mm auto --formats pdf,png` |
| `validate.mjs` | Vega-Lite plot validation | `node scripts/validate.mjs --spec fig.vl.json --svg output/fig.svg` |
| `icons.py` | Icon search, recolouring and attribution | `python scripts/icons.py search "mass spectrometer"` |

Every script accepts `--help`. See [`references/icons.md`](references/icons.md) for full icon usage.

## Repository layout

```
SKILL.md                  skill instructions (main file read by the agent)
references/icons.md       icon library guide
references/data-plots.md  data-plot rules and templates
assets/diagram-kit/       component kit (diagram.css, diagram.js)
assets/icons/             icon library (icons.zip, index.tsv, licences)
assets/themes.json        Vega-Lite journal themes
examples/                 examples 11.1–11.9
scripts/                  check.mjs, render.mjs, validate.mjs, icons.py
docs/                     README previews
```

Every relative path in the repository is at most 30 characters, so the skill remains usable when an agent unpacks it into a deep directory under the Windows 260-character path limit.

`SKILL.md` and the reference documents are written in Chinese; agents read them and respond in the user's language. Text inside figures defaults to English.

## Icon library and licences

| Prefix | Source | Icons | Licence | Content |
|---|---|---:|---|---|
| `bio-` | [Bioicons](https://bioicons.com) | 1,988 | Per icon: CC0 / CC BY 3.0 / CC BY 4.0 / MIT / BSD | Biology, chemistry, laboratory equipment |
| `hi-` | [Health Icons](https://healthicons.org) | 479 | CC0 | Medicine, organs, clinical |
| `tb-` | [Tabler Icons](https://tabler.io/icons) | 1,275 | MIT | Devices, computing, mathematics, charts, weather, nature |
| `md-` | [Material Design Icons](https://pictogrammers.com/library/mdi/) | 847 | Apache-2.0 | Science, medical, mathematics, agriculture, GIS |
| `ph-` | [PhyloPic](https://www.phylopic.org) | 100 | CC0 / PDM / CC BY | Model-organism silhouettes |

Icons under CC BY require a credit in the figure caption stating the author, the licence and that the icon was modified. `icons.py cite` generates this statement, and `--no-credit` restricts searches to icons that need no credit. Versions, selection rules and licence links for each source are listed in [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md).

## Figure principles

`SKILL.md` sets the following principles, which the agent applies when drawing and self-checking:

- Text inside figures is in English by default; Chinese is used only on request or for Chinese-language publications.
- Colour encodes category, with no more than four hues per figure, explained in the caption or legend.
- No invented components, connections, values or mechanisms; inferred structure is stated in the caption.
- Schematic molecules, proteins, physical fields and heatmaps are labelled as schematic and never presented as results.
- Bar and area charts start at zero, axes are not truncated to exaggerate differences, and mean bars never hide small-sample distributions.

## Troubleshooting

**`playwright-core` or `vega` cannot be found.** Run `npm install` in `scripts/`, or `npm i playwright-core` in the working directory. The scripts search the working directory, the skill directory and `NODE_PATH` in that order.

**The agent reports that `node` is missing.** Some agent sandboxes rewrite `PATH`. `SKILL.md` lists common installation paths for the agent to probe; if Node.js is genuinely absent, the agent falls back to matplotlib with the same design rules.

**"Path not found" when copying files on Windows.** A deeply nested skill directory can exceed the path length limit. Copy with `robocopy`, or enable long-path support in Windows.

## Contributing

Bug reports and suggestions are welcome via [Issues](https://github.com/lyz9273/sci-web-figure/issues), and pull requests are welcome. Before submitting, please make sure that:

- every example passes `check.mjs` with no FAIL;
- new files keep relative paths within 30 characters;
- new icons include source and licence information, and no NC, SA or GPL material is added.

## Citation

If this project is useful in your work, please cite it as:

```bibtex
@software{sci_web_figure,
  author  = {lyz9273},
  title   = {sci-web-figure: An Agent Skill for Publication-Quality Research Figures},
  year    = {2026},
  version = {1.0.0},
  url     = {https://github.com/lyz9273/sci-web-figure}
}
```

## Licence

The code and documentation are released under the [MIT Licence](LICENSE). Icons in `assets/icons/` retain their own licences, listed in [`assets/icons/LICENSES.md`](assets/icons/LICENSES.md); please keep that file when redistributing them.
