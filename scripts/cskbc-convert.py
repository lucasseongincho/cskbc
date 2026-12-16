"""Convert cskbc.org awdDisplay layout data (P/T/M) into JSON for the Next.js clone.

Usage: python -I convert.py <srcdir> <outdir>
srcdir holds p.xml, t.xml, m.xml (home), sub_p.xml, sub_t.xml, sub_m.xml (inner-page frame),
menu.xml and awc/<pageCode>_<P|M>.xml (inner-page content); widget css / slide html is
fetched into srcdir/cache. Writes layout.json, frame.json and pages.json into outdir.
Every link to the old site is rewritten to a route of this app (see `local_route`).
"""
import hashlib
import json
import os
import re
import sys
import urllib.request

from bs4 import BeautifulSoup, NavigableString, Tag

ORIGIN = "http://www.cskbc.org"
SRC = sys.argv[1]
OUT = sys.argv[2]
from urllib.parse import parse_qs, urlsplit
CACHE = os.path.join(SRC, "cache")
os.makedirs(CACHE, exist_ok=True)
ASSETS: set[str] = set()


def fetch(path: str) -> str:
    key = hashlib.md5(path.encode()).hexdigest()
    fp = os.path.join(CACHE, key + ".txt")
    if not os.path.exists(fp):
        req = urllib.request.Request(ORIGIN + path, headers={"Referer": ORIGIN + "/main/main.html", "User-Agent": "Mozilla/5.0"})
        data = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
        with open(fp, "w", encoding="utf-8") as f:
            f.write(data)
    return open(fp, encoding="utf-8").read()


def style_map(s: str | None) -> dict[str, str]:
    out: dict[str, str] = {}
    for part in (s or "").split(";"):
        if ":" in part:
            k, v = part.split(":", 1)
            out[k.strip().lower()] = v.strip()
    return out


def px(v: str | None) -> float | None:
    if v is None:
        return None
    m = re.match(r"-?[\d.]+", v)
    return float(m.group(0)) if m else None


def num(v: float | None):
    if v is None:
        return None
    return int(v) if v == int(v) else v


def asset(url: str) -> str:
    url = re.sub(r"\?.*$", "", url.strip().strip("'\""))
    if url.startswith(ORIGIN):
        url = url[len(ORIGIN):]
    if url.startswith("/user/") or url.startswith("/core/"):
        ASSETS.add(url)
        return "/sites/cskbc" + url
    return url


# First page of each top-level menu (the old site's mstrCode landing pages).
MSTR_FIRST = {"1": "1", "2": "5", "4": "26", "11": "59", "5": "30", "6": "34"}
# Old pageCodes that redirect or no longer exist on the source site.
PAGE_ALIAS = {"4": "10", "25": "67", "11": "52"}
# Member pages (login / sign-up) are not part of the clone.
REMOVED_PAGES = {"10001", "10002", "10003"}


def local_route(href: str) -> str | None:
    """Map an old cskbc.org URL to this app's route; return other URLs unchanged."""
    u = urlsplit(href)
    host = (u.netloc or "").lower()
    if host and host not in ("www.cskbc.org", "cskbc.org"):
        return href
    path = u.path
    if path in ("", "/", "/main/main.html", "main.html", "/main/"):
        return "/"
    if path.endswith("sub.html"):
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if q.get("Mode") == "view" and q.get("num"):
            code = q.get("pageCode") or q.get("boardID", "").replace("www", "")
            return f"/page/{code}/{q['num']}"
        if q.get("pageCode"):
            code = PAGE_ALIAS.get(q["pageCode"], q["pageCode"])
            return None if code in REMOVED_PAGES else f"/page/{code}"
        if q.get("mstrCode") in MSTR_FIRST:
            return f"/page/{MSTR_FIRST[q['mstrCode']]}"
    return href


def link(href: str | None) -> str | None:
    if not href:
        return None
    href = href.strip().replace("\ufeff", "")
    m = re.match(r"javascript:pageMove\('(.*?)'\)", href)
    if m:
        href = m.group(1)
    if href.startswith("javascript:"):
        if "siteMapOpen" in href:
            return "#sitemap"
        if "privacy" in href:
            return "#privacy"
        if "emailRefusal" in href:
            return "#email-refusal"
        return None
    if href.startswith("mailto:"):
        return "mailto:" + href[7:].strip().rstrip(";")
    if href.startswith("tel:"):
        return href
    return local_route(href)


def css_rules(css: str) -> dict[str, dict[str, str]]:
    rules: dict[str, dict[str, str]] = {}
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sel = re.sub(r"\s+", " ", m.group(1)).strip()
        rules.setdefault(sel, {}).update(style_map(m.group(2)))
    return rules


def text_runs(p: Tag) -> list:
    """Return a list of runs: strings, {'br':1}, {'b':text}, {'a':text,'href':..}."""
    runs: list = []

    def walk(node, bold=False):
        for c in node.children:
            if isinstance(c, NavigableString):
                t = str(c).replace("\r", "").replace("\n", "")
                if t:
                    runs.append({"b": t} if bold else t)
            elif isinstance(c, Tag):
                if c.name == "br":
                    runs.append({"br": 1})
                elif c.name == "b" or c.name == "strong":
                    walk(c, True)
                elif c.name == "a":
                    runs.append({"a": c.get_text(), "href": link(c.get("href"))})
                else:
                    walk(c, bold)

    walk(p)
    return runs


def text_style(st: dict[str, str]) -> dict:
    return {
        "font": st.get("font-family", "").strip("'\""),
        "size": px(st.get("font-size")),
        "weight": st.get("font-weight"),
        "ls": px(st.get("letter-spacing")),
        "lh": st.get("line-height"),
        "color": st.get("color"),
        "align": st.get("text-align", "left"),
    }


def leaf_content(inner: Tag, anim_cls: str | None):
    """inner = the .defaultDiv inside a leaf elementDiv."""
    # widgets
    imp = inner.find("style")
    imp_txt = imp.get_text() if imp else ""
    m = re.search(r'@import url\("(/core/aw[sd]/(vod|board|homeLink)/(\d+)/css/css\.html\?[^"]+)"\)', imp_txt)
    if m:
        kind = m.group(2)
        rules = css_rules(fetch(m.group(1)))
        item = re.search(r"itemNum=(\d+)", m.group(1)).group(1)
        if kind == "vod":
            a = inner.find("a")
            span = a.find("span")
            p = a.find("p")
            sfx = f"awd{item}"
            pr = rules.get(f".vodTextWrap2_{sfx} a > p", {})
            sr = rules.get(f".vodTextWrap2_{sfx} a > span", {})
            return {
                "type": "vod",
                "href": link(a.get("href")),
                "label": span.get_text().replace(":", "").strip() if span else None,
                "text": p.get_text().strip() if p else "",
                "style": {"font": pr.get("font-family", "").strip("'\""), "size": px(pr.get("font-size")), "color": pr.get("color"), "lh": pr.get("line-height"), "ellipsis": pr.get("white-space") == "nowrap"},
                "labelStyle": {"font": sr.get("font-family", "").strip("'\""), "size": px(sr.get("font-size")), "color": sr.get("color")} if span else None,
            }
        if kind == "board":
            sfx = f"awd{item}"
            wrap = rules.get(f".aws_boardWrap_{sfx}", {})
            box = rules.get(f".aws_boardBox_{sfx}", {})
            subj = rules.get(f".aws_boardSubject_{sfx}", {})
            date = rules.get(f".aws_boardDate_{sfx}", {})
            cover = rules.get(f".aws_boardCover_{sfx}", {})
            items = []
            for b in inner.select(f".aws_boardBox_{sfx}"):
                st = style_map(b.get("style"))
                bg = re.search(r"url\((.*?)\)", st.get("background", ""))
                items.append({
                    "img": asset(bg.group(1)) if bg else None,
                    "href": link(re.search(r"pageMove\('(.*?)'\)", b.get("onclick", "")).group(1)),
                    "subject": b.select_one(f".aws_boardSubject_{sfx}").get_text().strip(),
                    "date": b.select_one(f".aws_boardDate_{sfx}").get_text().strip(),
                    "ml": px(st.get("margin-left")),
                    "mt": px(st.get("margin-top")),
                })
            ASSETS.add("/core/aws/board/023/images/view.png")
            ASSETS.add("/core/aws/board/023/images/noimg.jpg")
            return {
                "type": "board",
                "wrapWidth": px(wrap.get("width")),
                "cell": {"w": px(box.get("width")), "h": px(box.get("height")), "ml": px(box.get("margin-left")), "mt": px(box.get("margin-top"))},
                "cover": cover.get("background-color"),
                "subjectSize": px(subj.get("font-size")),
                "dateSize": px(date.get("font-size")),
                "subjectWidth": px(subj.get("width")),
                "items": items,
            }
        if kind == "homeLink":
            sfx = item
            btn = rules.get(f".awd_hLink_Btn_{sfx}", {})
            wrap = rules.get(f".awd_hLink_Wrap_{sfx}", {})
            win = inner.select_one(f".awd_hLink_Window_{sfx}")
            links = []
            for a in inner.select(f".awd_hLink_Wrap_{sfx} a"):
                img = a.find("img")
                if link(a.get("href")) is None and "siteMapOpen" not in (a.get("href") or ""):
                    continue  # 로그인 / 회원가입 (member pages are not cloned)
                links.append({"href": link(a.get("href")), "icon": asset(img.get("src")) if img else None, "label": a.get_text().strip()})
            return {
                "type": "homeLink",
                "align": style_map(win.get("style")).get("text-align", "right") if win else "right",
                "height": px(wrap.get("height")),
                "fontSize": px(btn.get("font-size")),
                "color": btn.get("color"),
                "marginLeft": px(btn.get("margin-left")),
                "links": links,
            }
    if inner.find(class_=re.compile(r"^menu_\d+")):
        return {"type": "menu"}
    ifr = inner.find("iframe")
    if ifr:
        src = ifr.get("src", "")
        if "youtube.com" in src:
            return {"type": "youtube", "src": re.sub(r"\?.*$", "", src)}
        m = re.search(r"slide\.html\?itemNum=(\d+)", src)
        if m:
            return slide(m.group(1))
    img = inner.find("img")
    p = inner.find("p")
    if img and not p:
        if re.sub(r"\?.*$", "", img.get("src", "")).endswith("/"):
            return None  # empty image slot
        a = inner.find("a")
        return {"type": "image", "src": asset(img.get("src")), "href": link(a.get("href")) if a else None, "target": a.get("target") if a else None}
    if p:
        a = inner.find("a")
        wrap_link = a if a and a.find("p") else None
        return {
            "type": "text",
            "style": text_style(style_map(p.get("style"))),
            "runs": text_runs(p),
            "href": link(wrap_link.get("href")) if wrap_link else None,
            "target": wrap_link.get("target") if wrap_link else None,
        }
    return None


def slide(item: str) -> dict:
    html = fetch(f"/core/awd/slide/slide.html?itemNum={item}")
    imgs = re.findall(r"\{image : '([^']+)'", html)
    tr = re.search(r"transition : (\d+)", html)
    iv = re.search(r"slide_interval\s*:\s*([\d*]+)", html)
    sp = re.search(r"transition_speed : ([\d*]+)", html)
    ev = lambda s: eval(s, {"__builtins__": {}}) if s and re.fullmatch(r"[\d*]+", s) else None  # noqa: E731
    return {
        "type": "slide",
        "item": item,
        "images": [asset(i) for i in imgs],
        "transition": int(tr.group(1)) if tr else 1,
        "interval": ev(iv.group(1)) if iv else 5000,
        "speed": ev(sp.group(1)) if sp else 1000,
        "arrows": 'id="prevslide"' in html,
        **slide_dots(html),
    }


def slide_dots(html: str) -> dict:
    if 'id="slide-list"' not in html:
        return {}
    m = re.search(r'href="(/core/aws/slide/\d+/css/css\.html\?[^"]+)"', html)
    css = fetch(m.group(1)) if m else ""
    w = re.search(r"#controls-wrapper\s*\{([^}]*)\}", css)
    st = style_map(w.group(1)) if w else {}
    top = (px(st.get("top")) or 0) + (px(st.get("margin-top")) or 0) + 15
    return {"dotsTop": num(top)}


def box_style(st: dict[str, str]) -> dict:
    out: dict = {}
    if st.get("background-color"):
        out["bg"] = st["background-color"]
    m = re.search(r"url\((.*?)\)", st.get("background-image", ""))
    if m:
        out["bgImage"] = asset(m.group(1))
        out["bgSize"] = st.get("background-size", "auto")
        out["bgPos"] = st.get("background-position", "0 0")
        out["bgRepeat"] = st.get("background-repeat", "repeat")
    r = [px(st.get(f"border-{k}-radius")) for k in ("top-left", "top-right", "bottom-right", "bottom-left")]
    if any(r):
        out["radius"] = [num(x or 0) for x in r]
    sh = st.get("box-shadow")
    if sh and not re.match(r"0px 0px 0px", sh):
        out["shadow"] = sh
    if st.get("opacity") and st["opacity"] != "1":
        out["opacity"] = float(st["opacity"])
    return out


def element(div: Tag) -> dict | None:
    st = style_map(div.get("style"))
    anim = None
    for c in div.get("class", []):
        m = re.match(r"animation_awd_(\d+)$", c)
        if m:
            anim = m.group(1)
    node: dict = {"x": num(px(st.get("left"))), "y": num(px(st.get("top"))), "z": int(st.get("z-index", 0))}
    if anim:
        node["anim"] = anim
    kids = [k for k in div.children if isinstance(k, Tag)]
    first = kids[0] if kids else None
    if first is not None and first.name == "div" and "defaultDiv" not in (first.get("class") or []):
        # group
        gst = style_map(first.get("style"))
        node["w"] = num(px(st.get("width")) or px(gst.get("width")))
        node["h"] = num(px(st.get("height")) or px(gst.get("height")))
        if any(re.match(r"animation_awd_over_\d+", c) for c in first.get("class", [])):
            node["hover"] = "scale"
        children = []
        for c in first.children:
            if not isinstance(c, Tag):
                continue
            if "awd_elementDiv" in (c.get("class") or []) or (c.name == "div" and "top:" in (c.get("style") or "") and not c.find("a", recursive=False)):
                e = element(c)
                if e:
                    children.append(e)
            elif c.name == "div" and c.find("a"):
                node["href"] = link(c.find("a").get("href"))
                node["target"] = c.find("a").get("target")
        node["type"] = "group"
        node["children"] = children
        return node
    inner = first
    if inner is None:
        return None
    ist = style_map(inner.get("style"))
    node["w"] = num(px(ist.get("width")))
    node["h"] = num(px(ist.get("height")))
    node["box"] = box_style(ist)
    content = leaf_content(inner, anim)
    node["type"] = "box" if content is None else content.pop("type")
    if content:
        node.update(content)
    if not node["box"]:
        del node["box"]
    return node


def sections_of(html: str) -> list:
    soup = BeautifulSoup(html, "lxml")
    sections = []
    for c in soup.select("div.awd_contain"):
        st = style_map(c.get("style"))
        sw = c.select_one(".awd_setWidth")
        items = []
        for e in sw.find_all("div", class_="awd_elementDiv", recursive=False):
            el = element(e)
            if el:
                items.append(el)
        sec = {"minHeight": num(px(st.get("min-height"))), "items": items}
        if st.get("background-color"):
            sec["bg"] = st["background-color"]
        sections.append(sec)
    return sections


def page_width(html: str) -> int:
    m = re.search(r'class="awd_setWidth" style="[^"]*width:\s*(\d+)px', html)
    return int(m.group(1))


def layout(path: str) -> dict:
    raw = open(path, encoding="utf-8").read()
    _, main_html = raw.split("===--BG--===", 1)
    return {"width": page_width(main_html), "sections": sections_of(main_html)}


def frame(path: str) -> dict:
    """Inner-page frame: sections above and below the ===--SUB--=== body slot."""
    raw = open(path, encoding="utf-8").read()
    _, main_html = raw.split("===--BG--===", 1)
    parts = main_html.split("===--SUB--===")
    return {"width": page_width(main_html), "header": sections_of(parts[0]), "footer": sections_of(parts[-1])}


def awc_page(path: str) -> dict | None:
    raw = open(path, encoding="utf-8").read()
    soup = BeautifulSoup(raw, "lxml")
    base = soup.select_one(".awcBaseLayer")
    st = style_map(base.get("style"))
    if px(st.get("height")) is None:
        return None
    items, bgs = [], []
    for c in base.find_all("div", recursive=False):
        cs = style_map(c.get("style"))
        if "background-image" in cs and cs.get("z-index") == "0":
            m = re.search(r"url\((.*?)\)", cs["background-image"])
            bgs.append({k: cs[k] for k in ("left", "top", "right", "bottom", "width", "height") if k in cs} | {"image": asset(m.group(1)), "repeat": cs.get("background-repeat", "repeat")})
            continue
        el = element(c)
        if el:
            items.append(el)
    return {"width": num(px(st.get("width"))), "height": num(px(st.get("height"))), "bgs": bgs, "items": items}


data = {k: layout(os.path.join(SRC, f"{k.lower()}.xml")) for k in ("P", "T", "M")}
frames = {k: frame(os.path.join(SRC, f"sub_{k.lower()}.xml")) for k in ("P", "T", "M")}
pages: dict = {}
for fn in sorted(os.listdir(os.path.join(SRC, "awc"))):
    code, dev = fn[:-4].split("_")
    pg = awc_page(os.path.join(SRC, "awc", fn))
    if pg:
        pages.setdefault(code, {})[dev] = pg
for k in ("P", "T", "M"):
    print(k, data[k]["width"], [(s["minHeight"], len(s["items"])) for s in data[k]["sections"]])
    print(" frame", [(s["minHeight"], len(s["items"])) for s in frames[k]["header"]], [(s["minHeight"], len(s["items"])) for s in frames[k]["footer"]])
print("pages", {c: list(v) for c, v in pages.items()})


# ---- animations, menu ----
import base64
from urllib.parse import unquote


def anims(fn: str) -> dict:
    raw = open(os.path.join(SRC, fn), encoding="utf-8").read()
    m = re.search(r'(/core/aws/animation/animation\.css\.html\?[^"]+)"', raw)
    css = fetch(m.group(1))
    out = {}
    for m in re.finditer(r"\n\.animation_awd_(\d+)\{(.*?)\}", css, re.S):
        b = m.group(2)
        d = re.search(r"\n\s*animation-duration:\s*([\d.]+)s", b)
        dl = re.search(r"\n\s*animation-delay:\s*([\d.]+)s", b)
        out[m.group(1)] = {"dur": float(d.group(1)) if d else 0.6, "delay": float(dl.group(1)) if dl else 0}
    for m in re.finditer(r"\n@keyframes animation_awd_(\d+)\s*\{\s*from\s*\{(.*?)\}", css, re.S):
        st = style_map(m.group(2))
        if m.group(1) in out:
            out[m.group(1)]["from"] = st.get("transform", "none")
            out[m.group(1)]["opacity"] = float(st.get("opacity", "1"))
    return out


def menu_tree() -> list:
    soup = BeautifulSoup(open(os.path.join(SRC, "menu.xml"), encoding="utf-8").read(), "xml")
    dec = lambda s: base64.b64decode(s).decode("utf-8")  # noqa: E731

    def node(e):
        n = {"name": dec(e["name"]), "href": link(unquote(e["link"])), "target": e.get("target") or "_self"}
        kids = [node(c) for c in e.find_all(recursive=False) if c.name and c.name.startswith("depth") and c.get("isDisplay") != "N"]
        if kids:
            n["children"] = kids
        return n

    return [node(d) for d in soup.find_all("depth1") if d.get("isDisplay") != "N" and int(d["mstrCode"]) <= 1000]



for dev in ("P", "T", "M"):
    data[dev]["anims"] = anims(f"{dev.lower()}.xml")
    frames[dev]["anims"] = anims(f"sub_{dev.lower()}.xml")
data["menu"] = menu_tree()
data["assets"] = sorted(ASSETS)
print("assets", len(ASSETS))
for name, obj in (("layout", data), ("frame", frames), ("pages", pages)):
    with open(os.path.join(OUT, f"{name}.json"), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
print("menu", [(m["name"], len(m.get("children", []))) for m in data["menu"]])
