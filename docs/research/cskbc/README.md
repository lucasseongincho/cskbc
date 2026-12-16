# cskbc.org — page brief

Source: `http://www.cskbc.org/` (콜로라도스프링스한인침례교회). The root is a single full-screen
iframe of `/main/main.html`, a page built with the anyline "awdDisplay" page builder.

## Route map

| Source | Local | Owner |
| --- | --- | --- |
| `http://www.cskbc.org/` → `/main/main.html` | `/` | `src/app/page.tsx` → `src/components/sites/cskbc/CskbcHome.tsx` |

Every other page (`/main/sub.html?...`, board posts, login, join) is out of scope; links keep
pointing at the source site.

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

## Regenerating data and assets

1. Save the three layout responses as `p.xml`, `t.xml`, `m.xml`, and the `menu.xml.html` response (`action=getMenu`) as `menu.xml`, all in one folder.
2. Run `python -I scripts/cskbc-convert.py <folder> src/components/sites/cskbc/layout.json`. It fetches the widget CSS, slideshow and animation files, and lists the assets in `layout.json.assets`.
3. Download each path in `assets` from `http://www.cskbc.org<path>` to `public/sites/cskbc<path>`.
4. `scripts/cskbc-policy-pages.py <in.html> <out.html>` localizes `/core/public/privacy_2025.html` and `emailRefusal_2025.html`.

## Known differences

- Gallery tiles: the source picks a random photo per post on each load (see above).
- Sitemap: the source's sitemap iframe renders collapsed in Chrome, showing only the header bar. The clone shows the full menu list, which is what the source's own markup contains. On screens ≤1000px the clone shows a simplified 320px side panel in place of the source's `sitemapMobile.html`.
- The slideshow easing is approximated with CSS `ease-in-out`.
- The login and join icons link to the source site.
