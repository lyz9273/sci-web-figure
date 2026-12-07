#!/usr/bin/env python3
"""Search, recolour and cite science icons for figures. Standard library only.

Offline library (assets/icons/icons.zip + index.tsv, ~4 700 icons): Bioicons, Health Icons, Tabler (devices, maths,
weather, nature...), Material Design Icons (science categories) and PhyloPic organism silhouettes.

  python scripts/icons.py search "mass spectrometer"          # ranked matches: id, licence, kind, source
  python scripts/icons.py search "zebrafish" --no-credit       # only icons that need no attribution
  python scripts/icons.py search "seismograph" --online        # also query Iconify / PhyloPic (needs network)
  python scripts/icons.py sheet id1 id2 id3 --out output/icons # contact sheet to compare candidates
  python scripts/icons.py get bio-tube-blood --tone rose --out output/icons
  python scripts/icons.py get iconify:iconoven:seismograph --out output/icons   # an online result
  python scripts/icons.py cite --out output/icons              # attribution sentence for the caption

get writes <out>/<id>.svg (recoloured copy), records it in <out>/ATTRIBUTION.tsv and prints the <img> line for an
.ill block. Modes: keep (original colours), tint (map colours onto the tone ramp, keep shading; default for colour
icons), mono (one colour; default for line glyphs and silhouettes).
"""
import argparse, csv, html, json, pathlib, re, sys, urllib.error, urllib.parse, urllib.request, zipfile

HERE = pathlib.Path(__file__).resolve().parent.parent
LIB = HERE / "assets" / "icons"
ZIP = LIB / "icons.zip"   # all SVGs in one archive: short paths (Windows 260-char limit) and a low file count
TONES = {  # illus palette of diagram-kit: (strong, mid, light)
    "blue": ("#2F6DB5", "#A9C6EA", "#E6F0FB"), "teal": ("#1E8C82", "#9ED9D2", "#E3F5F2"),
    "amber": ("#D9772B", "#F4C9A3", "#FDF0E4"), "rose": ("#C7475E", "#EDB3BE", "#FCEBEE"),
    "violet": ("#7457B3", "#CBBDEB", "#F1ECFA"), "green": ("#3F9145", "#B5DDB4", "#ECF7EC"),
    "slate": ("#556170", "#CDD3DB", "#F3F5F8"), "ink": ("#1D2430", "#8792A2", "#E8EBEF"),
}
NO_CREDIT = {"CC0-1.0", "PDM-1.0", "MIT", "BSD", "Apache-2.0", "ISC"}   # no credit needed in the figure itself
CREDIT = {"CC-BY-3.0": "CC BY 3.0", "CC-BY-4.0": "CC BY 4.0", "OFL-1.1": "SIL OFL 1.1"}
ONLINE_OK = NO_CREDIT | set(CREDIT) | {"BSD-2-Clause", "BSD-3-Clause"}   # never NC / SA / GPL
SYN = {  # query word -> extra words searched
    "ms": "mass spectrometer", "lc": "chromatography hplc", "lcms": "mass spectrometer chromatography",
    "elisa": "well plate antibody", "plate": "well", "cohort": "people group", "patients": "people patient",
    "blood": "blood tube syringe", "plasma": "blood tube", "serum": "blood tube", "digest": "enzyme scissors",
    "trypsin": "enzyme scissors", "protein": "protein antibody", "sequencing": "sequencer dna",
    "pcr": "pcr thermocycler", "computer": "computer laptop monitor device", "model": "neural network",
    "gpu": "cpu chip device", "server": "server database", "cluster": "server", "sensor": "sensor device",
    "robot": "robot arm", "satellite": "satellite antenna", "climate": "weather temperature", "rain": "rain cloud",
    "ocean": "wave water sea", "earthquake": "seismograph wave", "soil": "plant ground", "crop": "plant wheat agriculture",
    "magnet": "magnet magnetic", "laser": "laser light", "circuit": "electric circuit", "battery": "battery",
    "mouse": "mouse rodent", "fish": "fish zebrafish", "worm": "nematode worm", "fly": "fruit fly insect",
    "bacteria": "bacterium bacteria", "virus": "virus", "plant": "plant leaf", "microscopy": "microscope",
}
NAMED = {"black": "#000000", "white": "#FFFFFF", "red": "#FF0000", "green": "#008000", "blue": "#0000FF",
         "gray": "#808080", "grey": "#808080", "yellow": "#FFFF00", "orange": "#FFA500"}
SOURCE_NOTE = {"bioicons": "via Bioicons", "phylopic": "PhyloPic", "iconify": "via Iconify"}

def load():
    with open(LIB / "index.tsv", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t", quoting=csv.QUOTE_NONE))

def words(s): return [w for w in re.split(r"[^a-z0-9]+", s.lower()) if w]

def search(q, rows, free=False, source=None, n=15):
    qw = words(q)
    extra = [w for t in qw for w in words(SYN.get(t, ""))]
    out = []
    for r in rows:
        if free and r["license"] not in NO_CREDIT: continue
        if source and r["source"] != source: continue
        kw = set(r["keywords"].split()); title = words(r["title"])
        sc = 0.0
        for w in qw:
            if w in title: sc += 3
            elif w in kw: sc += 2
            elif any(k.startswith(w) or (w.startswith(k) and len(k) > 3) for k in kw): sc += 1
        sc += 0.5 * sum(1 for w in extra if w in kw)
        if sc > 0:
            sc -= 0.002 * float(r["kb"] or 0)          # prefer lighter, simpler drawings on ties
            out.append((sc, r))
    out.sort(key=lambda x: -x[0])
    return [r for _, r in out[:n]]

# ---------- online sources (optional; the figure never depends on the network)
UA = {"User-Agent": "sci-web-figure (open-source figure skill)"}
def fetch(url, raw=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
        b = r.read()
    return b if raw else json.loads(b)

def iconify_search(q, n):
    d = fetch("https://api.iconify.design/search?" + urllib.parse.urlencode({"query": q, "limit": max(32, n * 3)}))
    cols = d.get("collections", {}); res = []
    for full in d.get("icons", []):
        prefix, name = full.split(":", 1); c = cols.get(prefix, {})
        lic = (c.get("license") or {}).get("spdx", "")
        if lic not in ONLINE_OK: continue
        res.append({"id": f"iconify:{prefix}:{name}", "title": name.replace("-", " "), "license": lic,
                    "author": (c.get("author") or {}).get("name", c.get("name", prefix)), "source": "iconify",
                    "kind": "mono", "category": c.get("name", prefix)})
        if len(res) >= n: break
    return res

PP = "https://api.phylopic.org"
PP_LIC = {"publicdomain/zero/1.0": "CC0-1.0", "publicdomain/mark/1.0": "PDM-1.0",
          "licenses/by/3.0": "CC-BY-3.0", "licenses/by/4.0": "CC-BY-4.0"}
def pp_lic(href): return next((v for k, v in PP_LIC.items() if k in href), None)

def phylopic_search(q, n):
    build = fetch(PP + "/")["build"]
    try:
        d = fetch(f"{PP}/nodes?build={build}&filter_name={urllib.parse.quote(q.lower())}&page=0")
    except urllib.error.HTTPError:
        return []
    items = d["_links"].get("items") or []
    if not items: return []
    uid = items[0]["href"].split("/")[2].split("?")[0]
    d = fetch(f"{PP}/images?build={build}&filter_clade={uid}&filter_license_nc=false&filter_license_sa=false&embed_items=true&page=0")
    res = []
    for img in d.get("_embedded", {}).get("items", []):
        lic = pp_lic(img["_links"]["license"]["href"])
        if not lic or not (img["_links"].get("vectorFile") or {}).get("href"): continue
        node = (img["_links"].get("nodes") or [{}])[0].get("title", q)
        res.append({"id": "phylopic:" + img["uuid"], "title": node, "license": lic, "source": "phylopic", "kind": "mono",
                    "author": (img.get("attribution") or (img["_links"].get("contributor") or {}).get("title") or "unknown"),
                    "category": "organism"})
        if len(res) >= n: break
    return res

def online_get(iid):
    """Return (svg text, row dict) for an iconify:prefix:name or phylopic:<uuid> id."""
    if iid.startswith("iconify:"):
        _, prefix, name = iid.split(":", 2)
        c = fetch("https://api.iconify.design/collections?prefixes=" + urllib.parse.quote(prefix)).get(prefix, {})
        lic = (c.get("license") or {}).get("spdx", "")
        if lic not in ONLINE_OK: raise SystemExit(f"{iid}: licence {lic or 'unknown'} is not allowed for figures")
        svg = fetch(f"https://api.iconify.design/{prefix}/{name}.svg", raw=True).decode("utf-8")
        row = {"title": name.replace("-", " "), "license": lic, "source": "iconify", "kind": "mono",
               "author": (c.get("author") or {}).get("name", c.get("name", prefix))}
        return svg, row, f"ic-{prefix}-{name}"
    if iid.startswith("phylopic:"):
        uuid = iid.split(":", 1)[1]
        build = fetch(PP + "/")["build"]
        img = fetch(f"{PP}/images/{uuid}?build={build}")
        lic = pp_lic(img["_links"]["license"]["href"])
        if not lic: raise SystemExit(f"{iid}: licence {img['_links']['license']['href']} is not allowed for figures")
        svg = fetch(img["_links"]["vectorFile"]["href"], raw=True).decode("utf-8")
        node = (img["_links"].get("nodes") or [{}])[0].get("title", "organism")
        row = {"title": node, "license": lic, "source": "phylopic", "kind": "mono",
               "author": img.get("attribution") or (img["_links"].get("contributor") or {}).get("title") or "unknown"}
        return svg, row, "pp-" + uuid[:8]
    raise SystemExit(f"unknown icon id: {iid}")

def sanitize(svg):
    """Light clean-up for online SVGs: drop scripts, foreign content, event handlers, external refs, animation."""
    svg = re.sub(r"<(script|foreignObject|iframe|image|animate\w*|set)\b.*?(</\1>|/>)", "", svg, flags=re.S | re.I)
    svg = re.sub(r"\son\w+\s*=\s*(\"[^\"]*\"|'[^']*')", "", svg, flags=re.I)
    svg = re.sub(r"\s(?:xlink:)?href\s*=\s*\"(?!#)[^\"]*\"", "", svg)
    return re.sub(r"<svg\b([^>]*?)\s(width|height)=\"[^\"]*\"", r"<svg\1", re.sub(r"<svg\b([^>]*?)\s(width|height)=\"[^\"]*\"", r"<svg\1", svg))

# ---------- colour handling
def hx(c):
    c = c.strip()
    if c.lower() in NAMED: return NAMED[c.lower()]
    m = re.fullmatch(r"#([0-9a-fA-F]{3})", c)
    if m: return "#" + "".join(ch * 2 for ch in m.group(1))
    if re.fullmatch(r"#[0-9a-fA-F]{6}", c): return c
    m = re.fullmatch(r"rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+).*\)", c)
    if m: return "#%02X%02X%02X" % tuple(int(x) for x in m.groups())
    return None

def rgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
def tohex(t): return "#%02X%02X%02X" % tuple(round(max(0, min(1, v)) * 255) for v in t)
def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))

def ramp(tone):
    c, cb, ct = (rgb(x) for x in TONES[tone])
    return [(0.0, mix(c, (0, 0, 0), 0.35)), (0.30, c), (0.62, cb), (0.88, ct), (0.97, (1, 1, 1))]

def tint(h, tone):
    r, g, b = rgb(h)
    l = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if l >= 0.97: return h
    pts = ramp(tone)
    for (l0, c0), (l1, c1) in zip(pts, pts[1:]):
        if l <= l1: return tohex(mix(c0, c1, (l - l0) / (l1 - l0)))
    return h

COLOR = r"(#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)|\b(?:black|white|red|green|blue|gr[ae]y|yellow|orange)\b|currentColor)"

def recolor(svg, mode, tone):
    if mode == "keep": return svg
    strong = TONES[tone][0]
    def sub(m):
        tok = m.group(0)
        if tok == "currentColor": return strong
        h = hx(tok)
        if not h: return tok
        if mode == "mono": return tok if sum(rgb(h)) / 3 > 0.97 else strong
        return tint(h, tone)
    for pat in (r'((?:fill|stroke|stop-color|color)\s*=\s*")([^"]*)(")', r'(style\s*=\s*")([^"]*)(")'):
        svg = re.sub(pat, lambda m: m.group(1) + re.sub(COLOR, sub, m.group(2)) + m.group(3), svg)
    svg = re.sub(r"(<style[^>]*>)(.*?)(</style>)", lambda m: m.group(1) + re.sub(COLOR, sub, m.group(2)) + m.group(3), svg, flags=re.S)
    if mode == "mono" and not re.search(r"<svg[^>]*\sfill=", svg):
        svg = re.sub(r"<svg\b", f'<svg fill="{strong}"', svg, count=1)   # silhouettes that rely on default black fill
    return svg

# ---------- attribution
SITE = {"Servier": "Servier Medical Art (smart.servier.com)", "DBCLS": "DBCLS TogoTV (togotv.dbcls.jp)"}

def cite_line(rows):
    need = [r for r in rows if r["license"] in CREDIT]
    if not need: return "(All icons used need no attribution: CC0 / public domain / MIT / BSD / Apache-2.0.)"
    groups = {}
    for r in need: groups.setdefault(r["source"], []).append(r)
    parts = []
    for src, rs in groups.items():
        items = "; ".join(f'{r["title"]} by {SITE.get(r["author"], r["author"])}, {CREDIT[r["license"]]}' for r in rs)
        note = SOURCE_NOTE.get(src)
        parts.append(items + (f" ({note}; recoloured)" if note else " (recoloured)"))
    return "Icons: " + "; ".join(parts) + "."

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["search", "get", "cite", "sheet"])
    ap.add_argument("args", nargs="*")
    ap.add_argument("--tone", default="blue", choices=sorted(TONES))
    ap.add_argument("--mode", choices=["keep", "tint", "mono"])
    ap.add_argument("--out", default="output/icons")
    ap.add_argument("--no-credit", "--cc0", dest="free", action="store_true", help="only icons that need no attribution")
    ap.add_argument("--source", choices=["bioicons", "healthicons", "tabler", "mdi", "phylopic"])
    ap.add_argument("--online", action="store_true", help="also search Iconify and PhyloPic (needs network)")
    ap.add_argument("-n", type=int, default=15)
    a = ap.parse_args()
    rows = load(); byid = {r["id"]: r for r in rows}
    out = pathlib.Path(a.out)

    if a.cmd == "search":
        q = " ".join(a.args)
        res = search(q, rows, a.free, a.source, a.n)
        for r in res:
            print(f'{r["id"]:<42} {r["license"]:<10} {r["kind"]:<5} {r["source"]:<11} {r["category"]}')
        if a.online:
            try:
                extra = phylopic_search(q, 3) + iconify_search(q, a.n)
                if a.free: extra = [r for r in extra if r["license"] in NO_CREDIT]
                for r in extra: print(f'{r["id"]:<42} {r["license"]:<10} {r["kind"]:<5} {r["source"]:<11} {r["category"]}  [online]')
                if not extra: print("(online: no results with an allowed licence)")
            except (urllib.error.URLError, OSError, ValueError) as e:
                print(f"(online search unavailable: {e}; use the offline results above)")
        if not res and not a.online:
            print("No match. Try a synonym or broader word, add --online if the network is available, "
                  "or draw it yourself (references/icons.md).")
        else:
            print("Next: run `sheet <id> <id> ...` to compare candidates side by side and pick one that reads at a glance.")
    elif a.cmd in ("get", "sheet"):
        out.mkdir(parents=True, exist_ok=True)
        cells = []
        z = zipfile.ZipFile(ZIP)
        for iid in a.args:
            if ":" in iid:
                try: svg, r, fid = online_get(iid)
                except (urllib.error.URLError, OSError) as e: print(f"{iid}: network error {e}", file=sys.stderr); continue
                svg = sanitize(svg); r = dict(r, id=fid)
            else:
                r = byid.get(iid)
                if not r: print(f"unknown icon id: {iid}", file=sys.stderr); continue
                svg = z.read(r["file"]).decode("utf-8"); fid = iid
            mode = a.mode or ("mono" if r["kind"] == "mono" else "tint")
            if a.cmd == "get":
                (out / f"{fid}.svg").write_text(recolor(svg, mode, a.tone), encoding="utf-8")
                att = out / "ATTRIBUTION.tsv"
                have = att.read_text(encoding="utf-8").splitlines() if att.exists() else []
                if not any(l.split("\t")[0] == fid for l in have):
                    with open(att, "a", encoding="utf-8") as f:
                        f.write("\t".join([fid, r["title"], r["author"], r["license"], r["source"]]) + "\n")
                print(f'<img src="icons/{fid}.svg" alt="{html.escape(r["title"])}">   ({r["license"]}, mode={mode}, tone={a.tone})')
            else:
                for m in ("keep", "tint", "mono"):
                    p = out / f"_sheet_{fid}_{m}.svg"; p.write_text(recolor(svg, m, a.tone), encoding="utf-8")
                    cells.append(f'<figure><img src="{p.name}"><figcaption>{fid}<br>{m} · {r["license"]}</figcaption></figure>')
        if a.cmd == "sheet":
            page = out / "_sheet.html"
            page.write_text('<!doctype html><html lang="en" data-diagram="ready"><meta charset="utf-8"><style>'
                            '.dg{font:11px sans-serif;width:640px;display:grid;grid-template-columns:repeat(6,1fr);gap:8px}'
                            'img{width:100%;height:90px;object-fit:contain;background:#fafafa}figure{margin:0;text-align:center}'
                            '</style><div class="dg">' + "".join(cells) + "</div>", encoding="utf-8")
            print(f"Contact sheet: {page}  (screenshot it, e.g. node scripts/check.mjs {page} --max-width-mm 400, "
                  "then view the PNG; delete _sheet_* afterwards)")
    elif a.cmd == "cite":
        att = out / "ATTRIBUTION.tsv"
        if not att.exists(): print("No icons fetched yet (use get first)."); return
        used = []
        for l in att.read_text(encoding="utf-8").splitlines():
            f = l.split("\t")
            if len(f) >= 5: used.append({"id": f[0], "title": f[1], "author": f[2], "license": f[3], "source": f[4]})
        print(cite_line(used))

if __name__ == "__main__":
    main()
