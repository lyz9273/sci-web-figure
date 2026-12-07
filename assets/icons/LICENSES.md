# Icon library: sources and licences

`icons.zip` bundles 4 689 open-licence icons for scientific figures. Each icon keeps its own licence; `index.tsv` lists the id, title, author, source and licence of every icon, and `sources.json` pins the upstream versions.

| Prefix | Source | Version | Icons | Licence |
|---|---|---|---|---|
| `bio-` | Bioicons — https://github.com/duerrsimon/bioicons | commit 30f1dd7 | 1 988 | per icon: CC0-1.0 (426), CC-BY-3.0 (1 188), CC-BY-4.0 (332), MIT (39), BSD (3) |
| `hi-` | Health Icons — https://github.com/resolvetosavelives/healthicons | commit df98bb1 | 479 | CC0-1.0 |
| `tb-` | Tabler Icons — https://github.com/tabler/tabler-icons | 3.55.0 | 1 275 | MIT |
| `md-` | Material Design Icons (Pictogrammers) — https://github.com/Templarian/MaterialDesign, via @iconify-json/mdi | 1.2.3 | 847 | Apache-2.0 |
| `ph-` | PhyloPic — https://www.phylopic.org | build 564 | 100 | per image: CC0-1.0 (84), PDM-1.0 (5), CC-BY-4.0 (7), CC-BY-3.0 (4) |

Selection:
- Bioicons: icons under CC BY-SA, and any icon with an embedded raster image, are excluded.
- Health Icons: the vehicles, places, symbols, typography, emotions, animals, nutrition and agriculture categories are excluded.
- Tabler: only the Devices, Computers, Database, Development, Math, Charts, Electrical, Logic, Health, Weather, Nature, Animals and Map categories (outline style).
- MDI: only the Science, Medical / Hospital, Math, Weather, Nature, Agriculture, Animal, Battery, Device / Tech, Hardware / Tools, Database and Geographic Information System categories.
- PhyloPic: one silhouette for each of about 100 model and common organisms. Only CC0, Public Domain Mark and CC BY images are included; NC and SA images are excluded.

## Changes made to the original files

- Removed scripts, event handlers, external references, metadata, titles and animation elements.
- Removed fixed width / height, added a `viewBox` where one was missing, and rounded coordinates to 3 decimal places.
- `scripts/icons.py get` writes a recoloured copy (modes `tint` and `mono`).

## Attribution in figures

- CC0, Public Domain Mark, MIT, BSD and Apache-2.0 icons need no credit in the figure.
- CC BY 3.0 / 4.0 icons (Servier Medical Art, https://smart.servier.com/; DBCLS TogoTV, https://togotv.dbcls.jp/en/pics.html; some Bioicons and PhyloPic contributors) need credit to the author, the licence name and a note that the icon was modified. `python scripts/icons.py cite` writes this sentence for the icons you used, for example:
  `Icons: tube blood by Helicase 11, CC BY 4.0 (via Bioicons; recoloured).`
- Redistributing this folder: keep this file. MIT and Apache-2.0 require keeping their licence notices, so the licence texts are linked below.

Licence texts:
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
- Public Domain Mark 1.0: https://creativecommons.org/publicdomain/mark/1.0/
- CC BY 3.0: https://creativecommons.org/licenses/by/3.0/
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
- MIT (Tabler Icons, Copyright (c) 2020-2026 Paweł Kuna): https://github.com/tabler/tabler-icons/blob/main/LICENSE
- Apache 2.0 (Material Design Icons, Pictogrammers): https://github.com/Templarian/MaterialDesign/blob/master/LICENSE
- BSD 3-Clause: https://opensource.org/licenses/BSD-3-Clause
