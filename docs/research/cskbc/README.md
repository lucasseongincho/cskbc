# cskbc.org — page brief

Source: `http://www.cskbc.org/` (콜로라도스프링스한인침례교회). The root is a single full-screen
iframe of `/main/main.html`, a page built with the anyline "awdDisplay" page builder.

## Route map

| Source | Local | Owner |
| --- | --- | --- |
| `http://www.cskbc.org/` → `/main/main.html` | `/` | `src/app/page.tsx` → `CskbcHome.tsx` |
| `/main/sub.html?pageCode=N` | `/page/N` | `src/app/page/[code]/page.tsx` → `routes.tsx` / `SubPage.tsx` |
| `/main/sub.html?pageCode=N&page=P` (board lists) | `/page/N/list/P` | `src/app/page/[code]/list/[n]/page.tsx` |
| `…Mode=view&boardID=wwwN&num=M`, `…pageCode=N&num=M&Mode=view` | `/page/N/M` | `src/app/page/[code]/[num]/page.tsx` |
| `/main/sub.html?mstrCode=X` | first page of that section | link rewrite in `scripts/cskbc-convert.py` (`MSTR_FIRST`) |

Old page codes that redirect or fail on the source are mapped: 4 → 10 (Staffs), 25 → 67 (목장모임),
11 → 52 (주일학교). Member pages (로그인 10001, 회원가입 10003) are not cloned and their icons are removed.
No link points at cskbc.org any more; the only remaining mentions are plain text (a heading on the
home page and the domain named in the privacy policy).

Page kinds (`site.ts` → `pageKind`):

- **content** (page builder, `pages.json`): 1, 2, 3, 5, 16, 17, 30. Pages 74, 59–63 and 67 are empty on the source too.
- **staff** 10 (people module), **map** 18 (Google Maps embed + address rows).
- **boards** (one-time copy, `src/content/cskbc/boards.json` + `posts/<code>/<num>.json`):
  table 31, 34, 52 (32, 33, 65, 66 are empty), album 36, webzine 46.
- **sermons / videos** (YouTube embeds): 26, 53, 55, 56, 57, 39 (58 is empty).

## How the source renders

- `main.html` POSTs to `/core/xml/awd/awdDisplay.xml.html` (`action=getXML&pageKey=0&pageType=main&deviceType=P|T|M`)
  and injects absolute-positioned HTML. Three layouts:
  - **P** 1200px, used when the screen is wider than 1020px. It stays fixed-width and is clipped by an `overflow:hidden` wrapper with `min-width:1200px`.
  - **T** 800px for 481–1020px, and **M** 400px for ≤480px, both scaled to the screen width (`transform/zoom = screenW / pageWidth`).
- Scroll reveal (`/core/aws/animation/animation.js.html`): an element gets its animation class when
  `top + min(height, 100) <= scrollY + innerHeight`, and loses it (re-hides) when `top > scrollY + innerHeight`.
  The keyframes are `opacity .15 → 1` with a translate (±60px) or a `scale(1.1) → 1`. Durations and delays are stored per element.
- Card groups have a hover zoom: `transform: scale(1.1)`, `transition: all .2s`.
- Slideshows are supersized 3.2.7 inside iframes. Transition 1 is a fade, 6 is a carousel. They advance every 5s with a 1s transition. The arrow and dot sprites are copied locally.
- Menu `awd/menu/003`: GyeonggiTitleM 20px white; on hover the item turns #FFA801 and shows a dropdown (white at 0.9 opacity, 4px #FFA801 top border).
- Gallery `aws/board/023`: 110px tiles with 14px gaps. Hover shows an rgba(0,0,0,.6) cover with a view icon, title and date.
  **The source picks a random photo from each post on every load**, so tiles differ between loads.
- Popups (`openLayer.js`): a sitemap (970px, `#4b89dc`), plus privacy and email-refusal pages in a fixed iframe. The page behind is dimmed with a 30% black overlay.

## Fonts

From `https://f.anyline.co.kr/webfonts/`, copied to `public/sites/cskbc/fonts/`:
GyeonggiTitleM (single face, so heavier weights are synthesized), SpoqaHanSans 300/400/700, Nanum Gothic 400/700,
NotoSansKrRegular 400/500/700, and Pretendard for the policy popups.

## Colors

Blue `#3560A2`, orange `#FFA801`, tan `#DAB774`, navy `#2D4363`, text `#3B3B3B`, rule lines `#CED0D2` / `#CFCFCF`.

## Inner pages on the source

- `sub.html` calls `awdDisplay("0","sub",1200)`: the same layout endpoint with `pageType=sub` returns the
  header and footer sections around a `===--SUB--===` slot. Desktop body: left menu (365px, widget
  leftMenu/024) + content (835px) with a title bar (conTitle/005). Tablet/mobile replace both with an
  orange breadcrumb bar (headMenu/008).
- Content pages POST `/core/xml/awc/awcDisplay.xml.html` (`action=getXML&pageKey=0&pageCode=N&deviceType=P|M`).
  Tablet uses the desktop data scaled to 770px; mobile data is scaled to 370px.
- Sermon details come from `/core/xml/vod/vodInfo.xml.html` (`pageCode, num, vodType=1`): YouTube URL,
  title, scripture, preacher, date, thumbnail.
- Author names and staff details are encrypted in the HTML (anySecure) and decoded in the browser, so they
  were read from the rendered pages (`authors.txt`, `staff.json`).

## Regenerating data and assets

1. Save the three layout responses as `p.xml`, `t.xml`, `m.xml`, the `pageType=sub` responses as `sub_p.xml`,
   `sub_t.xml`, `sub_m.xml`, content pages as `awc/<code>_<P|M>.xml`, and the `menu.xml.html` response
   (`action=getMenu`) as `menu.xml`, all in one folder.
2. Run `python -I scripts/cskbc-convert.py <folder> src/components/sites/cskbc`. It writes `layout.json`,
   `frame.json` and `pages.json`, fetches the widget CSS, slideshow and animation files, and lists the assets in `layout.json.assets`.
3. Download each path in `assets` from `http://www.cskbc.org<path>` to `public/sites/cskbc<path>`.
4. Boards: save every list page (`list_<code>_<page>.html`), post (`view_<code>_<num>.html`) and sermon info
   (`vod_<code>_<num>.xml`), download the `/user/saveDir` images they reference, then run
   `python -I scripts/cskbc-boards.py <crawl> <images> .`. Images are resized (posts ≤800px, thumbnails ≤480px) and saved as WebP.
5. `scripts/cskbc-policy-pages.py <in.html> <out.html>` localizes `/core/public/privacy_2025.html` and `emailRefusal_2025.html`.

## Known differences

- Gallery tiles: the source picks a random photo per post on each load (see above).
- Sitemap: the source's sitemap iframe renders collapsed in Chrome, showing only the header bar. The clone shows the full menu list, which is what the source's own markup contains. On screens ≤1000px the clone shows a simplified 320px side panel in place of the source's `sitemapMobile.html`.
- The slideshow easing is approximated with CSS `ease-in-out`.
- Board and sermon search boxes, list-style toggles, comments, 추천, SNS share buttons and attachment
  downloads are left out (the copy is static; attachments were not downloadable for visitors anyway).
- Post images are resized to 800px wide WebP to keep the repository small.
