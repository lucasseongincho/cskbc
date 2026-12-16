"""Build a one-time static copy of cskbc.org's boards (posts, albums, sermons).

Usage: python -I cskbc-boards.py <crawldir> <imgdir> <repo>

crawldir: list_<code>_<page>.html, view_<code>_<num>.html and vod_<code>_<num>.xml
          saved from the source site, plus authors.txt and staff.json (author and
          staff names are encrypted in the HTML; they were read from the decoded page).
imgdir:   the source's /user/saveDir tree (board images, video thumbnails, staff photos).
repo:     project root. Writes src/content/cskbc/{boards,staff}.json,
          src/content/cskbc/posts/<code>/<num>.json and WebP images under
          public/sites/cskbc/user/saveDir/.
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

from bs4 import BeautifulSoup, Comment
from PIL import Image, ImageFile, ImageOps

# A few source JPEGs are cut short by a few bytes; browsers show them, so decode what is there.
ImageFile.LOAD_TRUNCATED_IMAGES = True

CRAWL, IMGS, REPO = sys.argv[1:4]
OUT = os.path.join(REPO, "src", "content", "cskbc")
PUB = os.path.join(REPO, "public", "sites", "cskbc")
os.makedirs(os.path.join(OUT, "posts"), exist_ok=True)


BOARDS = {
    # code: (kind, boardID)
    "31": ("table", "www31"),
    "34": ("table", "www34"),
    "52": ("table", "www52"),
    "36": ("album", "www36"),
    "46": ("webzine", "www46"),
    "32": ("table", "www32"),
    "33": ("table", "www33"),
    "65": ("table", "www65"),
    "66": ("table", "www66"),
}
VODS = ["26", "53", "55", "56", "57", "58", "39"]
BODY_MAX_W = 800
THUMB_MAX_W = 480
MISSING: list[str] = []


# ---------------------------------------------------------------- links
MSTR_FIRST = {"1": "1", "2": "5", "4": "26", "11": "59", "5": "30", "6": "34"}
PAGE_ALIAS = {"4": "10", "25": "67", "11": "52"}


def local_route(href: str) -> str:
    from urllib.parse import parse_qs, urlsplit

    u = urlsplit(href.strip())
    host = (u.netloc or "").lower()
    if host and host not in ("www.cskbc.org", "cskbc.org"):
        return href
    if not host and not u.path.startswith("/"):
        return href
    if u.path in ("", "/", "/main/main.html"):
        return "/"
    if u.path.endswith("sub.html"):
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if q.get("Mode") == "view" and q.get("num"):
            code = q.get("pageCode") or q.get("boardID", "").replace("www", "")
            return f"/page/{code}/{q['num']}"
        if q.get("pageCode"):
            return f"/page/{PAGE_ALIAS.get(q['pageCode'], q['pageCode'])}"
        if q.get("mstrCode") in MSTR_FIRST:
            return f"/page/{MSTR_FIRST[q['mstrCode']]}"
    return href


# ---------------------------------------------------------------- images
def image(src: str, max_w: int) -> str | None:
    """Convert a /user/saveDir/... image to WebP under public/; return its URL."""
    src = re.sub(r"^https?://(www\.)?cskbc\.org", "", src.strip()).split("?")[0]
    if not src.startswith("/user/saveDir/"):
        return None
    rel = src.lstrip("/")
    base, _ = os.path.splitext(rel)
    out_rel = base + ".webp"
    out = os.path.join(PUB, out_rel.replace("/", os.sep))
    if os.path.exists(out):
        return "/sites/cskbc/" + out_rel
    fp = os.path.join(IMGS, rel.replace("/", os.sep))
    if not os.path.exists(fp):
        MISSING.append(src)
        return None
    try:
        im = Image.open(fp)
        im = ImageOps.exif_transpose(im)
    except Exception:  # noqa: BLE001 - unreadable (e.g. HEIC) images are skipped
        MISSING.append(src)
        return None
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if "transparency" in im.info or im.mode in ("LA", "P") else "RGB")
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, "WEBP", quality=78, method=4)
    return "/sites/cskbc/" + out_rel


# ---------------------------------------------------------------- helpers
def read(fn: str) -> str:
    return open(os.path.join(CRAWL, fn), encoding="utf-8").read()


def list_pages(code: str) -> list[str]:
    out, p = [], 1
    while os.path.exists(os.path.join(CRAWL, f"list_{code}_{p}.html")):
        out.append(read(f"list_{code}_{p}.html"))
        p += 1
    return out


def authors() -> dict[str, str]:
    """authors.txt: names line, then runs 'code nameIdx count firstNum lastNum' in list order."""
    lines = read("authors.txt").strip().splitlines()
    names = lines[0].split(",")
    runs = [r.split() for r in lines[1].split(";")]
    order: dict[str, list[str]] = {}
    out: dict[str, str] = {}
    for code, idx, count, first, last in runs:
        if code not in order:
            order[code] = [n for n in board_nums(code)]
        nums = order[code]
        i = nums.index(first)
        for n in nums[i:i + int(count)]:
            out[f"{code}_{n}"] = names[int(idx)]
        assert nums[i + int(count) - 1] == last, (code, first, last)
    return out


_NUMS: dict[str, list[str]] = {}


def board_nums(code: str) -> list[str]:
    if code not in _NUMS:
        nums: list[str] = []
        for h in list_pages(code):
            for n in re.findall(r"Mode=view&(?:amp;)?boardID=www\d+&(?:amp;)?num=(\d+)", h):
                if n not in nums:
                    nums.append(n)
        _NUMS[code] = nums
    return _NUMS[code]


def clean_text(t: str) -> str:
    return re.sub(r"\s+", " ", t).strip()


def body_html(view: str, code: str, num: str) -> str:
    soup = BeautifulSoup(view, "lxml")
    div = soup.select_one("#lightgallery")
    if div is None:
        return ""
    for t in div.find_all(["script", "style", "iframe", "object", "embed", "form", "input"]):
        if t.name == "iframe" and "youtube" in (t.get("src") or ""):
            t["src"] = t["src"].replace("http://", "https://")
            continue
        t.decompose()
    for c in div.find_all(string=lambda s: isinstance(s, Comment)):
        c.extract()
    for t in div.find_all(True):
        for a in list(t.attrs):
            if a.startswith("on") or a in ("id", "orgwidth", "orgheight", "class"):
                del t[a]
        if t.name == "img":
            src = image(t.get("src", ""), BODY_MAX_W)
            if src is None:
                if (t.get("src") or "").startswith(("http://", "https://")) and "cskbc.org" not in t["src"]:
                    t["loading"] = "lazy"
                    continue
                t.decompose()
                continue
            t["src"] = src
            t["loading"] = "lazy"
            t["alt"] = t.get("alt", "")
            for a in ("width", "height"):
                if a in t.attrs and not str(t[a]).endswith("%"):
                    del t[a]
        if t.name == "a" and t.get("href"):
            href = t["href"]
            if href.startswith("javascript:"):
                del t["href"]
            else:
                t["href"] = local_route(href)
                if t["href"].startswith("http"):
                    t["target"] = "_blank"
                    t["rel"] = "noopener noreferrer"
    html = div.decode_contents().strip()
    return re.sub(r"\n{3,}", "\n\n", html)


def write_post(code: str, num: str, data: dict) -> None:
    d = os.path.join(OUT, "posts", code)
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, f"{num}.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)


# ---------------------------------------------------------------- boards
def table_board(code: str, names: dict[str, str]) -> list[dict]:
    posts = []
    for h in list_pages(code):
        soup = BeautifulSoup(h, "lxml")
        for tr in soup.select("table.jmboardskin1 tr"):
            a = tr.select_one("td.jSubject a[href*='Mode=view']")
            if not a:
                continue
            num = re.search(r"num=(\d+)", a["href"]).group(1)
            views = tr.select_one("td.jView")
            posts.append({
                "num": int(num),
                "no": clean_text(tr.select_one("td.jNum").get_text()),
                "title": clean_text(a.get_text()),
                "author": names.get(f"{code}_{num}", ""),
                "date": clean_text(tr.select_one("td.jDate").get_text()),
                **({"views": int(clean_text(views.get_text()) or 0)} if views else {}),
            })
    return posts


def album_board(code: str, names: dict[str, str]) -> list[dict]:
    posts = []
    for h in list_pages(code):
        soup = BeautifulSoup(h, "lxml")
        for box in soup.select(".mdBoardPhotoWrap"):
            a = box.select_one(".mdPhoto_sbj a")
            num = re.search(r"num=(\d+)", a["href"]).group(1)
            bg = re.search(r"url\((.*?)\)", box.select_one("p.photoimage").get("style", ""))
            date = re.search(r"등록일\s*([\d.]+)", box.get_text())
            posts.append({
                "num": int(num),
                "title": clean_text(a.get_text()),
                "author": names.get(f"{code}_{num}", ""),
                "date": date.group(1) if date else "",
                "thumb": image(bg.group(1), THUMB_MAX_W) if bg else None,
            })
    return posts


def webzine_board(code: str, names: dict[str, str]) -> list[dict]:
    posts = []
    for h in list_pages(code):
        soup = BeautifulSoup(h, "lxml")
        for box in soup.select(".mdWebzinecon"):
            a = box.select_one(".mdWebzineSbj a")
            num = re.search(r"num=(\d+)", a["href"]).group(1)
            ph = box.select_one(".mdWebzinePhoto p")
            bg = re.search(r"url\((.*?)\)", ph.get("style", "")) if ph else None
            date = re.search(r"등록일\s*:\s*([\d.]+)", box.get_text())
            con = box.select_one(".mdWebzineCon")
            posts.append({
                "num": int(num),
                "title": clean_text(a.get_text()),
                "author": names.get(f"{code}_{num}", ""),
                "date": date.group(1) if date else "",
                "thumb": image(bg.group(1), THUMB_MAX_W) if bg else None,
                "excerpt": clean_text(con.get_text()) if con else "",
            })
    return posts


def vod_board(code: str) -> list[dict]:
    nums: list[str] = []
    for h in list_pages(code):
        for n in re.findall(r"num=(\d+)&(?:amp;)?pageCode=", h):
            if n not in nums:
                nums.append(n)
    posts = []
    for i, n in enumerate(nums):
        root = ET.fromstring(read(f"vod_{code}_{n}.xml"))
        v = root.find("data/vodInfo")
        g = lambda k: (v.findtext(k) or "").strip()  # noqa: E731
        src = g("vodFile")
        m = re.search(r"(?:youtube\.com/embed/|youtu\.be/|v=)([\w-]{11})", src)
        posts.append({
            "num": int(n),
            "no": str(len(nums) - i),
            "title": g("subject"),
            "word": g("word"),
            "preacher": g("preacher"),
            "date": g("date"),
            "youtube": m.group(1) if m else None,
            "video": None if m else src,
            "thumb": image(g("thumbFile"), THUMB_MAX_W) if g("thumbFileExist") == "Y" else None,
        })
    return posts


def main() -> None:
    names = authors()
    index: dict = {}
    for code, (kind, _bid) in BOARDS.items():
        if kind == "table":
            posts = table_board(code, names)
        elif kind == "album":
            posts = album_board(code, names)
        else:
            posts = webzine_board(code, names)
        # A list page past the end repeats the last page; keep each post once.
        seen: set[int] = set()
        posts = [p for p in posts if not (p["num"] in seen or seen.add(p["num"]))]
        for p in posts:
            fn = f"view_{code}_{p['num']}.html"
            if os.path.exists(os.path.join(CRAWL, fn)):
                write_post(code, str(p["num"]), {"html": body_html(read(fn), code, str(p["num"]))})
        index[code] = {"kind": kind, "posts": posts}
        print(code, kind, len(posts), flush=True)
    for code in VODS:
        posts = vod_board(code)
        index[code] = {"kind": "vod", "posts": posts}
        print(code, "vod", len(posts), flush=True)
    with open(os.path.join(OUT, "boards.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=0)

    staff = json.loads(read("staff.json"))
    for cat in staff:
        cat["people"] = [
            {"photo": image("/user/saveDir/people/" + p[0], 320) if p[0] else None, "name": p[1], "info": p[2]}
            for p in cat.pop("p")
        ]
        cat["name"] = cat.pop("c")
    with open(os.path.join(OUT, "staff.json"), "w", encoding="utf-8") as f:
        json.dump(staff, f, ensure_ascii=False, indent=1)
    print("missing images", len(MISSING))
    for m in MISSING[:30]:
        print("  ", m)


main()
