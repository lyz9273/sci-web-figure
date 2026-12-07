# 插画与图标：去哪找、怎么画、怎么署名

期刊插画风格（`dg illus`）的图靠"一眼认得出的实物"讲故事：采血管、质谱仪、96 孔板、火山图……内置插画不够时，**不要退化成纯文字方框，也不要写"此处缺图"**，按下面的顺序补齐。

## 1. 三级来源（按顺序尝试）

1. **组件库内置插画**（首选，风格最统一）：`<div class="ill t-blue" data-illus="名称">`。全部名称见 `assets/diagram-kit/diagram.js` 的 `ILLUS`，常用：
   - 实验/湿实验：tube（样本管）、pipette（移液器）、plate（孔板）、flask、microscope、scissors（酶切/剪切）、robot、droplet
   - 生物对象：cell cells tissue dna protein mouse human molecule
   - 仪器与数据：sequencer、spectrum（质谱图）、chromatogram（色谱图）、matrix（热图/矩阵）、volcano（火山图）、boxplot、roc、clusters、chart、checklist（质控/验证）、target（标志物/靶点）
   - AI4S：crystal atom earth field mesh mpnn pill battery chip network
2. **随附开源图标库** `assets/icons/`（全部打包在 `icons.zip` 里，不要解压，用脚本取用）。共 4 689 个 SVG，均为可商用的开放许可，已清洗去除脚本与外链。按 id 前缀区分来源：

   | 前缀 | 来源 | 数量 | 适合 | 风格 |
   |---|---|---|---|---|
   | `bio-` | Bioicons | 1 988 | 实验仪器、器皿、细胞、器官、分子、模式动物 | 写实彩绘 |
   | `hi-` | Health Icons | 479 | 医学、临床、人群、器官、药物 | 线性单色 |
   | `tb-` | Tabler | 1 275 | 设备、计算机、服务器、数据库、数学、图表、电气、天气、地图、自然 | 线性单色 |
   | `md-` | Material Design Icons | 847 | 科学、医学、数学、天气、农业、电池、工具、GIS | 实心单色 |
   | `ph-` | PhyloPic | 100 | 约 100 种模式生物与常见物种的剪影（小鼠、斑马鱼、果蝇、拟南芥、大肠杆菌……） | 剪影 |

   用 `scripts/icons.py` 检索和取用（只需 Python 标准库）：
   ```bash
   python <技能目录>/scripts/icons.py search "mass spectrometer"      # 按相关度列出 id、许可证、类型、来源
   python <技能目录>/scripts/icons.py search zebrafish --no-credit    # 只看无需署名的（CC0、公有领域、MIT、BSD、Apache-2.0）
   python <技能目录>/scripts/icons.py search seismograph --online     # 离线库不够时，再联网检索 Iconify 与 PhyloPic
   python <技能目录>/scripts/icons.py sheet id1 id2 id3 --out output/icons   # 生成候选对比页（keep/tint/mono 三种着色）
   python <技能目录>/scripts/icons.py get bio-tube-blood --tone rose --out output/icons
   python <技能目录>/scripts/icons.py get iconify:iconoven:seismograph --out output/icons   # 取联网检索到的图标
   python <技能目录>/scripts/icons.py cite --out output/icons         # 生成图注署名句
   ```
   - `--source bioicons|healthicons|tabler|mdi|phylopic` 可限定来源。
   - **联网检索是可选的**：只返回许可白名单内的图标（CC0、公有领域、MIT、BSD、Apache-2.0、CC BY；排除 NC、SA、GPL），取到后和离线图标一样存进 `output/icons/` 并登记署名，之后不再依赖网络。没有网络时会提示改用离线结果，照常继续即可。
   `get` 把着色后的副本写到 `output/icons/<id>.svg`、登记到 `output/icons/ATTRIBUTION.tsv`，并打印可直接粘贴的 `<img>`：
   ```html
   <div class="ill"><img src="icons/bio-tube-blood.svg" alt="blood tube"><span class="cap">Plasma</span></div>
   <div class="ill" style="--w:78px;--s:46px"><img src="icons/bio-mass-spectrometer-ms.svg" alt="mass spectrometer"><span class="cap">LC–MS/MS</span></div>
   ```
   - 默认尺寸 56 px 正方形；宽幅仪器用 `--w` 加宽（高度 `--s` 不变），不要把横长的图塞进正方形导致缩得太小。
   - 着色 `--mode`：`tint`（彩色图标默认，把所有颜色映射到所选色调的深浅梯度，保留明暗）、`mono`（线条图标 `hi-*`、`tb-*`、`md-*` 和剪影 `ph-*` 默认，单色）、`keep`（原色）。
   - **颜色有含义时别乱染**：血液、组织染色、荧光通道等应保持语义色（采血管用 `--tone rose` 或 `keep`，不要染成蓝色）。
   - 搜不到时换同义词或上位词（`plasma` → `blood`，`LC-MS` → `mass spectrometer` / `chromatography`），英文检索。
3. **自己画**（库里也没有，或风格差太远时）：按第 2 节规范直接在 `.ill` 里写内联 SVG。
4. **最后才退回文字**：确实画不出可辨认的形象（抽象概念）时用文字节点，并在交付说明里写明哪几个步骤没有插画、原因是什么。

**风格统一**：同一张图里，内置插画是扁平线稿风，`bio-*` 多为写实彩绘风，`hi-`/`tb-`/`md-` 是线性或实心单色图标，`ph-` 是剪影。以内置插画为主、库图标只用于少数"非它不可"的仪器时，用 `tint` 统一到所在色区的色调；一行里不要扁平与写实各占一半。

## 2. 自绘插画规范

直接写在 `.ill` 里，组件库的 CSS 会处理尺寸与配色：

```html
<div class="ill t-teal">
  <svg viewBox="0 0 64 64">
    <rect class="fw s" x="10" y="12" width="44" height="40" rx="4"/>   <!-- 白底 + 色调描边 -->
    <path class="f2" d="..."/>                                          <!-- 中间色块 -->
    <circle class="f1" cx="32" cy="30" r="4"/>                          <!-- 强调点 -->
  </svg>
  <span class="cap">Enrichment<span class="sub">beads</span></span>
</div>
```

- **画布**：`viewBox="0 0 64 64"`，主体占 6–58 之间，留 4–6 单位边距；坐标取整数或 .5。
- **只用这五个绘制类**，不写颜色值，换色调只改外层 `t-*`：
  - `f1` 色调强色（最关键的部位，面积最小）、`f2` 中间色、`f3` 浅底色、`fw` 白色
  - `s` 描边（2 单位、圆角端点）；可组合：`class="fw s"`、`class="f3 s"`
  - 细辅助线：`class="s" style="stroke-width:1;stroke:var(--cb)"`；虚线加 `stroke-dasharray:2 2`
- **扁平**：不用渐变、阴影、滤镜、透视 3D、文字；一个插画 3–12 个图元，抓住最有辨识度的轮廓（试管 = 圆底长管 + 盖子 + 液面）。
- **一个插画只用一个色调**；色区之间用不同色调区分阶段（全图 ≤ 4 个色调）。
- 数据类小图（火山图、ROC、曲线）是**示意图标**，不带刻度和数值；真实结果用第 9 节数据图另画。
- 画完必须渲染看图：`check.mjs` 导出 PNG 后放大检查插画是否认得出、是否和内置插画粗细一致。认不出就简化或换成库里的图标，不要保留"像个方块"的插画。
- 复用：同一插画用多次时，把 `<svg>` 内容复制即可（不要改 `diagram.js`，它需要原样复制）。

## 3. 署名与许可

- `assets/icons/index.tsv` 每行记录了 id、标题、作者、许可证；`sources.json` 记录了来源仓库版本与许可证链接。
- **CC0、公有领域标记、MIT、BSD、Apache-2.0**：无需在图中署名（Health Icons、Tabler、MDI 全部属于这一类）。
- **CC BY 3.0 / 4.0**（Bioicons 中 Servier Medical Art、DBCLS 等作者的图标，以及少数 PhyloPic 剪影）：必须署名并说明做过修改。用 `icons.py cite` 生成，放在图注末尾，例如：
  `Icons: tube blood by Helicase 11, CC BY 4.0 (via Bioicons; recoloured).`
- 不想署名时，搜索加 `--no-credit` 只选无需署名的图标。
- 自绘插画与内置插画无需署名。
- 交付时把 `output/icons/` 文件夹连同 HTML 一起给用户（HTML 通过相对路径引用这些 SVG）。
