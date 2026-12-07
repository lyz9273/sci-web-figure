---
name: sci-web-figure
description: Design publication-quality research figures with web technology (学术风格科研绘图): architecture, system/model and method diagrams, pipelines, flowcharts, swimlanes, mechanism schematics and graphical abstracts, built with an offline HTML/CSS component kit and auto-routed connectors. Styles: academic (default), conference method figure, journal illustration (wet-lab, omics, AI4S), modern. Includes 4,700 open-licence science icons (biology, medicine, chemistry, physics, earth science, computing; optional online search, auto attribution), Vega-Lite data plots, automatic layout checks and exact-millimetre vector PDF / 300-dpi PNG export. Use whenever the user wants an 架构图、流程图、框架图、模型结构图、方法图、技术路线图、示意图、机理图、图形摘要、论文配图 or 科研绘图, a figure for a paper, thesis, proposal, slide or poster, or says existing figures (matplotlib, PPT, Visio, draw.io) look ugly — even without mentioning HTML, SVG or Vega-Lite.
---

# 科研 Web 绘图

重点是**架构图、流程图、示意图**——数据图各家工具差别不大，结构类图最能拉开设计差距。
本技能由多个文件组成，结构图**不依赖网络**（以下路径均相对本技能目录）：组件库在 `assets/diagram-kit/`，9 个完整范例在 `examples/`，结构图自动检查脚本在 `scripts/check.mjs`，矢量 PDF / PNG 导出脚本在 `scripts/render.mjs`，开源科学图标库在 `assets/icons/`（约 4 700 个，覆盖生物、医学、化学、物理、地学、计算；检索/着色/署名脚本 `scripts/icons.py`，用法见 `references/icons.md`），数据图规范在 `references/data-plots.md`（校验脚本 `scripts/validate.mjs`）。先读完本文件，再按需读取其他文件。
适用于各学科的论文、学位论文、基金申请、汇报与海报配图；AI 模型用于分子、蛋白、材料、物理场、气象、生命科学等科学问题（AI4S）的配图先读第 4.5 节，机器学习模型方法图先读第 4.6 节。

**运行环境**：Node.js 18+ 和本机已安装的 Chrome / Edge（检查与导出用，不下载浏览器）；Python 3 标准库（图标脚本）。首次使用在本技能的 `scripts/` 目录运行一次 `npm install`（playwright-core、vega、vega-lite），或在工作目录 `npm i playwright-core`；脚本会依次在当前目录、本技能目录和 `NODE_PATH` 中查找依赖。找不到浏览器时用 `--browser <exe 路径>` 或环境变量 `SCI_WEB_FIGURE_BROWSER` 指定。

## 1. 分流

| 图的类型 | 做法 |
|---|---|
| 系统/软件架构、模型结构、技术路线、数据管线、流程图、泳道图、实验设计、机理图、图形摘要 | **diagram-kit**：HTML + 组件 + 自动连线（第 2–8 节） |
| 数据图（点、柱、线、箱线、热图、森林图） | Vega-Lite（见 `references/data-plots.md`）：`scripts/render.mjs` 离线导出 SVG/PDF/PNG，`scripts/validate.mjs` 校验；没有 Node 时用 matplotlib 套同一设计规范 |

## 2. 结构类图工作流

**图内语言默认英文**：节点、标签、图例和图注都用英文，图注以 "Figure 1." 开头，页面写 `<html lang="en">`。只有用户要求中文，或明确用于中文期刊、学位论文、中文汇报时，才用中文（`lang="zh"`、"图 1"、宋体）。用户用中文提问、给出中文资料时，图里也照样译成英文，术语用该领域的标准英文名称。范例 11.4、11.6、11.8、11.9 是英文；其余范例里的中文只是示例内容，套用时按本规则替换。交付时告诉用户：如需中文版可直接说明。

1. **想清楚要表达什么**：回答什么问题；列出实体、分组、关系；定主方向（左→右或上→下）。
2. **先定网格再写代码**：几行几列、每个节点在哪格、每条线走哪条通道（第 5 节）。这一步决定大部分美观度。
3. **复制组件库**：把本技能的 `assets/diagram-kit/diagram.css`、`assets/diagram-kit/diagram.js` 原样复制到 `output/diagram-kit/`（第 10 节），不要改写或凭记忆重写。
   - 本技能所在目录的路径可能很长（某些 agent 会把技能解压到很深的目录）：Windows 未开启长路径时，`copy` 遇到总长超过 260 字符的路径会报"系统找不到指定的路径"，即使 `dir` 能列出该文件。本技能的相对路径都已控制在 30 字符以内；仍遇到这个错误时，改用 `robocopy "<源目录>" "<目标目录>" <文件名>` 复制，不要因此跳过范例或改走其他方案。
4. **从范例改起**：默认学术风格（`class="dg academic"`）；AI4S 方法图从 11.6、研究闭环/图形摘要从 11.7、机器学习模型方法图（结构、训练/微调、部署）从 11.8 改起并先读第 4.6 节，技术路线图从 11.2（横向分阶段）或 11.3（竖向）的结构改起，其他以第 11 节最接近的范例为模板（先读取对应的 `examples/*.html` 全文），写 `output/fig.html`，引用 `diagram-kit/diagram.css` 和 `diagram-kit/diagram.js`。
5. **自动检查 + 看图自查**（每改一轮都做，通常 2–4 轮，**不要只生成一次就交付**）：
   - **先找到 node**：一些 agent 的沙箱会重写 PATH，`node` 报"不是内部或外部命令"**不代表没装**。Windows 依次试 `"%ProgramFiles%\nodejs\node.exe" --version`、`"%LOCALAPPDATA%\Programs\nodejs\node.exe" --version`、`dir /b "%APPDATA%\nvm"`（nvm 安装的版本目录）；macOS / Linux 试 `/usr/local/bin/node`、`/opt/homebrew/bin/node`、`~/.nvm/versions/node/*/bin/node`。找到后在同一条命令里把它所在目录加到 PATH 前面，例如 `set "PATH=%ProgramFiles%\nodejs;%PATH%" && npm i playwright-core && node ...`（每条命令都要带上，PATH 不会跨命令保留）。
   - 运行 `node <本技能目录>/scripts/check.mjs output/fig.html`（缺依赖时先在 `output/` 下 `npm i playwright-core`：它直接使用本机 Chrome / Edge，不下载浏览器）。它检查资源文件是否齐全、连线是否画完、图宽是否超过期刊版心、文字溢出方框、节点重叠、字号过小、区块标题压住内容、连线穿过节点、连线过短、色调数量，并导出 300 dpi 的 `output/fig.png`。
   - **确实找不到 node 时**：改用 matplotlib，套用同一套设计规范（配色取 `diagram.css` 里当前风格的令牌、宋体/Times、细边框、直角黑色细箭头），以毫米为坐标单位，输出 PDF/SVG + 300 dpi PNG；并用脚本逐项测量 check.mjs 的检查内容（文字是否超出方框、重叠、最小字号、色调数、**总宽 ≤ 89 / 183 mm**），在交付说明里写明"未能运行 check.mjs 的原因"和自测结果。
   - **FAIL 必须全部修复并重新运行，直到无 FAIL**；WARN 逐条判断，能改就改，不改的在交付说明里写明理由。
   - 再用看图工具打开 `fig.png`，按第 7 节清单检查脚本查不出的问题（留白失衡、对齐、语义是否清楚）。
   - 不要凭印象在清单上打勾：交付说明里贴出最后一次 check.mjs 的结果行。
6. **导出矢量 PDF**：`node <本技能目录>/scripts/render.mjs output/fig.html --out output/fig --width-mm 183 --height-mm auto --formats pdf,png`（宽度与 `.dg` 一致；字体嵌入，可直接投稿）。不能运行时告诉用户：浏览器打开 `fig.html` 后按 Ctrl+P →"另存为 PDF"→ 边距"无"，也能得到与图同尺寸的矢量 PDF（组件库已自动设置纸张尺寸）。
7. **交付**：`fig.pdf` + 300 dpi 的 `fig.png` + `fig.html` 和 `diagram-kit/` 文件夹（**保持这个目录结构**：`diagram.css`、`diagram.js` 必须在 `diagram-kit/` 子文件夹里，否则打开后样式和连线全部丢失；打包 zip 时也保留该文件夹；用了图标库还要带上 `icons/` 文件夹和 `cite` 生成的署名句）；附一句话说明颜色/线型含义。依据推断而非官方资料的结构，在副标题注明"依据…推断"。

## 3. 页面骨架

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Figure title</title>
<link rel="stylesheet" href="diagram-kit/diagram.css">
<style>
  body { margin: 0; }
  .dg { width: 183mm; }        /* 期刊双栏；单栏 89mm；汇报 254mm */
  /* 本图专用的网格布局写在这里 */
</style></head><body>
<div class="dg academic">
  ... 区块与节点 ...
  <div class="caption"><b>Figure 1.</b>&#160;&#160;What the figure shows, its source, and the meaning of line styles / colours.</div>
  <!-- 中文版：lang="zh"，图注写 <b>图 1</b>　…… -->
  <script type="application/json" class="dg-edges-data"> [ ...连线... ] </script>
</div>
<script src="diagram-kit/diagram.js"></script>
</body></html>
```

## 4. 风格、组件与连线

**四种风格**：
| 风格 | 写法 | 适合 |
|---|---|---|
| 学术（默认） | `class="dg academic"` | 学位论文、基金申请、常规期刊插图 |
| 顶会方法图 | `class="dg conf"` | CVPR/NeurIPS/ICLR 方法图：3D 张量、内嵌热图/token、核心模块高亮、分色数据流、英文标注 |
| 期刊插画 | `class="dg illus"` | Nature/Cell 图形摘要、实验流程：扁平科学插画、大色区叙事 |
| 现代 | `class="dg"` | 产品文档、汇报 |

用户嫌图"普通、不亮眼"时改用 conf 或 illus——亮眼来自有信息的视觉元素，不是装饰。

**实验类流程默认用期刊插画**：湿实验、样本处理、组学（蛋白质组、代谢组、单细胞、测序）、临床队列、动物实验、表征测试这类"有实物、有仪器"的流程图和图形摘要，用户没指定风格时默认 `dg illus`，每个步骤配一个可辨认的插画；软件架构、模型结构、算法流程仍默认学术风格。

**顶会元件**：3D 张量 `<div class="cube t-amber" style="--w:18px;--h:44px;--d:22px"></div>`（连线接在它的外层容器上，否则箭头被立体侧面挡住）；注意力热图 `<div class="heat" data-rows="7" data-cols="7" data-seed="4" data-tone="violet" style="--cell:4px"></div>`（图注注明示意）；token 序列 `<div class="toks" data-n="7" data-tone="amber" data-first="rose"></div>`；核心模块高亮 `<div class="hl t-blue"><span class="hl-title">…</span><span class="hl-tag">Ours</span>…</div>`；编号阶段 `<span class="step t-blue">1</span>`。

**期刊插画元件**：`<div class="ill t-rose" data-illus="tissue"><span class="cap">组织样本<span class="sub">说明</span></span></div>`，可用插画：cell cells tissue droplet sequencer matrix clusters celltypes dna microscope flask mouse molecule network chart human chip，实验与数据类：tube pipette plate scissors spectrum chromatogram volcano boxplot roc checklist target，AI4S 类：protein crystal atom earth field robot pill battery mesh mpnn。**缺插画时**按 `references/icons.md` 的顺序补：随附图标库（`scripts/icons.py search` 检索，`get` 着色取用）→ 按规范在 `.ill` 里自绘内联 SVG → 最后才用文字节点，并在交付说明里写明哪些步骤没有插画。阶段用无边框色区，阶段间粗灰箭头（`"width": 2.2`），插画说明要短；首尾相接的闭环用同侧绕线（`"fromSide": "b", "toSide": "b", "loop": 18`）。

**机器学习元件**（各风格通用）：冻结/训练徽标 `<span class="badge frz"></span>` / `<span class="badge trn"></span>`（放在模块内，显示在右上角）；冻结模块 `.node.frozen`；特征/嵌入向量 `<div class="vec" data-n="6" data-tone="amber" data-seed="3"></div>`（`.vec.h` 横向，多个放进 `.bank`，色块为示意）；结论标签 `<span class="pill pass">PASS</span>`、`.pill.fail`、`.pill.warn`；张量形状 `<span class="shape">B×N×D</span>`。连线标签是纯文本，上标用 Unicode（hᵗ⁺¹），不要写 `<sup>`。


**默认学术风格**（论文、学位论文、基金申请书、学术报告都用它；用户没说用途时也用它）：
- 英文图用 Times New Roman，中文图用宋体 + Times New Roman（`class="dg academic sans"` 改 Helvetica/Arial）；图内不放大标题，用图下 `.caption` 写 "Figure 1. …"（中文图写"图 1 ……"），并在图注里说明线型/颜色含义。
- 模块是浅色矩形 + 同色系细边框，文字居中，不用图标；分组用虚线框（`.tinted` 浅底）；强调用加粗边框 `.key`；泳道用细横线分隔，不涂色块。
- 黑色细线、实心三角箭头；彩色线用配色的边框色。学术配色（浅底/边框）：蓝 #DAE8FC/#6C8EBF、绿 #D5E8D4/#82B366、橙 #FFE6CC/#D79B00、红 #F8CECC/#B85450、紫 #E1D5E7/#9673A6、黄 #FFF2CC/#D6B656、灰 #F5F5F5/#666666，对应 `t-blue/t-teal/t-amber/t-rose/t-violet/t-yellow/t-slate`，`t-white` 为白底黑框。
- **中文永远不用斜体**；拉丁文名称、变量用 `<span class="it">Renderer</span>` 或 `<span class="m">a</span><sub>0</sub>`。
- 论文图元素：运算符 `<span class="op">⊕</span>`、重复模块 `<div class="repeat" data-n="×N">`、特征图堆叠 `<div class="fmap t-blue" style="--w:30px;--h:40px">`、面板标签 `<span class="panel-label">(a)</span>`。
- 现代风格（去掉 `academic`：白卡片 + 图标 + 圆角 + 图内标题）只用于产品文档、博客、路演幻灯片。


色调类：`t-blue / t-teal / t-green / t-violet / t-amber / t-rose / t-slate`（学术风格另有 `t-yellow`、`t-white`），加在组件或父级上。

**自定义类名不要和组件库重名**：组件库已占用 `row col grid stack store chips center inline grow light filled hollow side sub cap k h m s it` 等短类名（完整列表见 `diagram.css`），而且选择器带 `.dg` 前缀、优先级更高，同名时你写的样式会被静默覆盖（例如自定义 `.col { gap: 24px }` 不生效）。本图专用的布局类一律加前缀，如 `.f-col`、`.f-stage`。

| 组件 | 写法 | 用途 |
|---|---|---|
| 区块 | `<div class="zone t-blue" id="z1"><div class="zone-head"><i data-icon="window"></i>名称 <span class="meta">补充</span></div>…</div>` | 层、进程、阶段；`.plain` 中性底，`.dashed` 外部/云端 |
| 节点 | `<div class="node" id="n1"><span class="ic"><i data-icon="database"></i></span><span class="tx"><span class="nm">名称</span><span class="ds">一行说明</span></span></div>` | 主要构件 |
| 强调 | `.node.key.t-violet`；`.node.solid`（反白，全图最多一个） | 关键模块 |
| 外部/可选 | `.node.ghost` | 第三方、托管组件 |
| 其他 | `.node.compact` 紧凑、`.node.vertical` 竖排、`<div class="stack">` 堆叠、`<div class="store">` 数据库 | |
| 判断 | `<div class="decision t-amber" id="d1"><span class="nm">有警告？</span></div>` | 流程分支（菱形） |
| 起止/步骤 | `<div class="terminal">开始</div>`、`<span class="step">1</span>` | |
| 胶囊/注释 | `<span class="pill t-rose">标签</span>`、`<div class="note">说明</div>` | |
| 图例 | `<div class="legend"><span class="k"><svg viewBox="0 0 26 8">…</svg>含义</span></div>` | |

图标 `<i data-icon="名称">`：`user users monitor window server cpu cloud database file files search sparkles brain shield lock code terminal layers box plug globe flask chart gear check x alert refresh arrowRight message book image key zap dna cell`。

连线写在 `dg-edges-data` 里（JSON 数组）：
- `{"from": "a", "to": "b", "label": "请求", "tone": "violet"}`——直角圆角走线，标签在中点白底胶囊上（`labelAt` 调位置）。
- `fromSide/toSide`：`l/r/t/b`，复杂图建议都显式写；`fromAt/toAt`（0–1）沿边位置；`mid`（0–1）转折位置。
- 扇出用**相同的 `fromAt`**，多条线会合并为一条主干再分叉（总线），最干净。
- 两端在连接方向上重叠时**自动拉直**（不出现小折弯）；`"snap": false` 关闭。
- 残差/跳连/回路：同侧进出（`"fromSide": "l", "toSide": "l"`）向外绕 `loop` 像素，标签默认落在拐角，用 `"labelAt": 0.3` 之类挪到直线段上；分叉点用 `<span class="dot" id="j1"></span>`，分叉点上方那段写 `"arrow": "none", "gap": 0`。
- 其他：文字端点 `<div class="lbl" id="out">Class</div>`；上下标叠放 `<span class="m">x</span><span class="ss"><sup>i</sup><sub>p</sub></span>`；连线需穿过区块顶部时用竖排侧边标题 `<div class="zone-head side">`；区块内边距用变量覆盖 `--zone-pad: 10px 30px 8px 26px;`（直接写 padding 会被主题覆盖）。
- 模型结构/方法图：沿用论文惯例自下而上；(a) 整体流程、(b) 关键模块内部结构，两面板高度接近；同构 token 用等宽网格列；示意输入用 CSS 渐变画抽象图像，不放受版权保护的图片。
- `style`: `solid/dashed/dotted`；`arrow`: `end/start/both/none`；区块也可作端点（给 zone 加 id）。

## 4.5 AI4S 配图指南

**常见图型**：
| 图 | 风格 | 起步范例 |
|---|---|---|
| AI 模型方法图：科学对象 → 表示（图 / 序列 / 网格 / 点云）→ 模型核心 → 科学量 | 顶会 `dg conf` | 11.6（MPNN 分子性质预测） |
| 图形摘要、研究闭环（设计–合成–表征–学习、自驱动实验室、计算–实验迭代） | 期刊插画 `dg illus` | 11.7（自驱动实验室） |
| 多尺度示意（原子 → 分子 → 材料 → 器件；基因 → 细胞 → 组织） | 期刊插画，一行色区由小到大 | 11.5 的结构 |
| 数据与模型管线（数据库 → 清洗 → 训练 → 筛选 → 实验验证） | 学术 `dg academic` | 11.2 的泳道结构 |
| 预测 vs 真值（parity plot）、误差随训练集规模（学习曲线） | Vega-Lite | 见下 |

**科学对象 → 插画**：分子 molecule、图神经网络 mpnn / network、蛋白 protein、晶体/材料 crystal、量子/原子 atom、气象/地球系统 earth、PDE/流场/温度场 field + mesh、药物 pill、储能 battery、自动化实验 robot + flask + microscope、单细胞 cells + clusters + celltypes、测序 sequencer + dna、组学矩阵 matrix。

**AI4S 方法图要点**：
- 左端画"科学对象"（插画），中间画"表示与模型"（向量、token、热图、高亮核心模块），右端落到"科学量"（性质、结构、场、轨迹），并写出物理量和单位（eV、Å、K、kcal/mol）。
- 模型核心用 `.hl` 高亮，里面放一个说明机制的小插画（如 mpnn）和一两行公式；迭代次数写 `× T`。
- 等变 / 对称性、物理约束、守恒律等设计点，用一个标签或公式写在核心模块里，不要只写在正文。
- 图注写明依据的文献或代码版本、数据集名称（QM9、PDB、Materials Project、ERA5 等），示意性的结构、场、热图注明"示意"，**不要把示意画成真实预测结果**。

**预测 vs 真值（parity plot）规格要点**：`point` 层（`x: 真值`、`y: 预测`，`opacity 0.5`、`size 8`）+ 一层两点数据的 `line` 画 y = x（虚线，灰色）；x、y 用同一 `domain`，绘图区要正方形（用 `render.mjs` 导出时规格里的 `width/height` 会被 `--width-mm/--height-mm` 覆盖，89 mm 宽时 `--height-mm` 取 85–87，看 PNG 微调）；左上角 `text` 层写 MAE、R² 与 n；点很多（> 5000）时改用 `rect` + `bin` 的二维密度。参考线所在图层要带自己的数据和字段，否则会继承父级字段而整层消失。

## 4.6 机器学习模型方法图指南

适用：模型结构、训练 / 微调范式（LoRA、adapter、蒸馏、预训练–微调）、推理与部署方式。AI4S 论文的"模型"部分同样适用。默认用顶会风格 `dg conf`，从 11.8（LoRA）改起。

**先规划内容，再画**。一张合格的方法图要让读者不读正文就能回答：

1. 输入、输出是什么，形状 / 维度多少？
2. 哪些参数被训练、哪些冻结？
3. 核心创新在哪里，它在结构上和基线有什么不同？
4. 训练和推理（部署）有什么不同？

信息量足够时分成 2–3 个面板：(a) 整体流程（各阶段谁训练、谁冻结）；(b) 核心模块内部（张量形状、维度变化、公式）；(c) 推理 / 部署方式（如合并权重、按任务切换）。只画一条前向通路通常不够。

**视觉约定**：
- **维度变化要画出来**：降维 / 升维、编码 / 解码、瓶颈用梯形表示（窄端 = 低维），见 11.8 中的 `.trap`（内联 SVG 梯形）；不要把 r×k 和 d×k 的矩阵画成同样大的方框。
- **激活 / 特征**用 `.vec`（横排 `.vec.h`），旁边写形状（如 x ∈ ℝᵏ），色块为示意并在图注注明。
- **冻结 / 训练**：冻结模块 `.node.frozen`（斜纹）+ `.badge.frz`；训练的模块 + `.badge.trn`；在面板副标题写明"哪些参数被训练"。
- **颜色表达类别，固定语义**：冻结的主干 / 预训练权重 = blue；新增的可训练部分 = rose；数据 / 激活 = teal；条件 / 辅助输入 = amber；基线、中性元素 = slate。除 slate 外不超过 4 种，并在图注写明每种颜色的含义。
- **步骤编号**：流程面板的节点可以加编号圆点；关键步骤（如"只训练 A、B"）用实色填充强调，其他用浅色。
- **数学记号**：变量用 `<span class="m">`（斜体），下标 `<sub>`；连线标签是纯文本，上标用 Unicode（hᵗ⁺¹）。

**图注**：写明依据的论文 / 代码版本；给一个具体数值例子让读者感受量级（如 d = k = 4096、r = 8 时可训练参数约占 0.39%）；示意性的色块、矩阵注明"示意"。

## 5. 布局方法（决定美观的关键）

- **一个 CSS Grid 承载全图**：分层架构每层一行，外部服务单列并与对应层同行；泳道图每条泳道一行、每步一列，泳道名竖排放第一列（`writing-mode: vertical-rl`）。
- 跨行的大背景框（"本机""云端"）作为网格项 `grid-row: 1 / 4` 放在最前；**内容项必须显式写 `grid-row`**，否则会被自动排到背景框下方的新行。
- 列用 `repeat(n, minmax(0, 1fr))`；某列内容特别高时让它跨行（`grid-row: 2 / 4`），避免把同行区块撑出大块空白。
- 竖向连线只走中间和右侧的列（区块标题在左上角，左侧下穿会压字）；主流程沿一个方向；回路用虚线走外侧短路径；尽量零交叉，交叉时优先调节点顺序。
- 节点名 2–6 字、说明一行，都不换行；放不下就缩短文字或加宽列。间距用 8 px 的倍数，保留留白。

## 6. 视觉语言

- 颜色承担语义，全图 2–4 个色调（例：蓝=界面、灰=基础设施、青=计算/工具、紫=云端/AI、琥珀=审核、玫红=问题/回路），在副标题或图例说明。
- 层级三级：白底细框（大多数）→ 区块浅色底 → 每层最多一个 `.key`；全图最多一个 `.solid`。
- 线宽默认 1.25 px，主数据流可在连线里加 `"width": 1.6`；颜色跟随语义。
- 默认字体 Segoe UI / 微软雅黑 UI；期刊要求 Arial 时在页面样式里写 `.dg { --font: Arial, "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; }`。
- 不加阴影、发光、伪 3D、渐变；不编造组件、连接、数值或机制。

## 7. 自查清单（每轮预览都过一遍）

第 1、2、3、6 项和字号、资源文件由 `scripts/check.mjs` 自动检查，以脚本结果为准；其余各项看 `fig.png` 判断。

1. 内容是否超出 `.dg` 宽度被裁？
2. 连线是否穿过文字、标题或其他节点？
3. 是否有意外换行（单字掉行）或文字溢出框外？
4. 是否有区块被同行高元素撑出大块空白？
5. 同类元素是否对齐、等宽、等距？
6. 色调是否 ≤ 4 个，强调是否只给关键元素？
7. 图例是否覆盖所有线型/颜色？
8. 学术风格：中文是否出现斜体？是否残留大标题、图标、胶囊等产品界面元素？
9. 自由放置的文字是否被背景框盖住？（自定义容器加 `position: relative; z-index: 1`）

## 8. 纯 SVG（备选）

需要单个可编辑 SVG 或插画式自由构图时手写 SVG：`viewBox` 按物理尺寸（89×55 mm → `0 0 356 220`，1 单位 = 0.25 mm，7 pt ≈ 9.9 单位）；颜色/线宽/字号沿用第 6 节；箭头用 `<marker>`；每个语义部分一个 `<g id>`；坐标取网格整数倍。

## 9. 数据图（Vega-Lite）

流程：统计在 Python 里完成 → 干净的长表 `output/data.csv` → 写 `output/fig.vl.json`（`"usermeta": {"theme": "nature"}`，中文加 `"lang": "zh"`）→ 导出 `node <本技能目录>/scripts/render.mjs output/fig.vl.json --out output/fig --width-mm 89 --height-mm 65`（离线输出 SVG/PDF/PNG/HTML，主题在 `assets/themes.json`）→ 校验 `node <本技能目录>/scripts/validate.mjs --spec output/fig.vl.json --svg output/fig.svg`（零基线、隐藏筛选、字段、配色、最小字号；有 FAIL 必须修）。设计规范、常用规格模板、Python 校验函数 `check_figure`、CDN 版 HTML 模板和 matplotlib 回退方案都在 **`references/data-plots.md`**，画数据图前先读取该文件。

## 10. 组件库（`assets/diagram-kit/`）

`diagram.css`（设计令牌与组件）和 `diagram.js`（图标、科学插画、判断菱形、自动直角连线）。使用时原样复制到输出目录（shell 的 `cp` / `copy` 也可以），例如用 Python：

```python
import pathlib, shutil
SKILL = pathlib.Path("<本技能目录>")          # 替换为本技能的实际路径
kit = pathlib.Path("output/diagram-kit"); kit.mkdir(parents=True, exist_ok=True)
for f in ("diagram.css", "diagram.js"):
    shutil.copy(SKILL / "assets/diagram-kit" / f, kit / f)
```

需要查组件写法、图标或插画名称时，直接读取这两个文件。

## 11. 范例（`examples/`，复制后改内容）

范例都引用 `diagram-kit/diagram.css` 和 `diagram-kit/diagram.js`，放在 `output/` 下即可直接预览。11.4、11.6、11.8、11.9 为英文范例，其余为中文示例内容（按第 2 节语言规则替换）。范例均无 FAIL；中文范例会报一项语言 WARN（预期如此），11.3 另有 1 项色调 WARN（按层类型区分颜色，属有意设计）。

| 编号 | 文件 | 内容 |
|---|---|---|
| 11.1 | `examples/11.1.html` | 学术 · 分层系统架构（科研数据分析平台：前端 / 应用服务 / 计算集群 + 外部服务） |
| 11.2 | `examples/11.2.html` | 学术 · 泳道流程图 |
| 11.3 | `examples/11.3.html` | 学术 · 模型结构/方法图（ViT 竖版） |
| 11.4 | `examples/11.4.html` | 顶会 · 方法图（ViT 横版：3D 张量、热图、高亮编码器） |
| 11.5 | `examples/11.5.html` | 期刊插画 · 图形摘要（单细胞测序流程） |
| 11.6 | `examples/11.6.html` | AI4S · 顶会方法图（MPNN 分子性质预测：分子 → 图 → 消息传递 × T → 读出） |
| 11.7 | `examples/11.7.html` | AI4S · 期刊插画闭环（自驱动实验室：设计—合成—表征—学习） |
| 11.8 | `examples/11.8.html` | 顶会 · 机器学习方法图（LoRA：微调流程 + 低秩层内部 + 部署合并 / 切换） |
| 11.9 | `examples/11.9.html` | 期刊插画 · 实验流程（血浆蛋白质组学标志物发现：内置插画 + 图标库 `<img>`，图注署名；所用图标在 `examples/icons/`，复制范例时一并复制） |

## 12. 红线

即使用户要求"好看点"也不做，坚持时说明风险并保留可审查版本：柱/面积图不从零开始；装饰性 3D、渐变、阴影；截断坐标轴、隐藏离群点、用均值柱遮盖小样本分布；彩虹色阶表示有序数值、仅靠红绿区分关键组；只给星号不给效应量、误差与 n 的定义；示意图编造数值、标志或机制；AI4S 图把示意性的分子、蛋白、物理场或热图画成真实预测结果，或不注明依据的文献与数据集；使用 CC BY 图标却不在图注署名。
