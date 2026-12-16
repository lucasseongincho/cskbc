/* eslint-disable @next/next/no-img-element -- small source icons */
import "./cskbc.css";
import "./sub.css";

import Link from "next/link";
import type { ReactNode } from "react";

import { CskbcClient, zoomScript } from "./CskbcClient";
import { DeviceSections } from "./DeviceSections";
import { HeadMenu } from "./HeadMenu";
import { codeOf, frame, menuPosition, site } from "./site";
import type { DeviceKey, MenuItem } from "./types";

const DEVICES: DeviceKey[] = ["P", "T", "M"];

function FrameSections({ part }: { part: "header" | "footer" }) {
  return (
    <>
      {DEVICES.map((d) => {
        const f = frame[d];
        return (
          <div key={d} className={`cskbc-device cskbc-device-${d} sub-${part}`}>
            <div className={`awd-page sub-${part}-page`} style={{ minWidth: f.width }}>
              <DeviceSections sections={f[part]} width={f.width} ctx={{ anims: f.anims, menu: site.menu }} />
            </div>
          </div>
        );
      })}
    </>
  );
}

function LeftMenu({ group, code }: { group: MenuItem; code: string }) {
  const first = group.children?.[0]?.href ?? "/";
  return (
    <nav className="sub-left" aria-label={group.name}>
      <a className="sub-left-top" href={first}>
        {group.name}
      </a>
      <ul className="sub-left-menu">
        {group.children?.map((c) => (
          <li key={c.name}>
            <a
              href={c.href ?? "#"}
              className={codeOf(c.href) === code ? "is-active" : undefined}
              aria-current={codeOf(c.href) === code ? "page" : undefined}
            >
              {c.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ConTitle({ group, item }: { group: MenuItem; item: MenuItem }) {
  return (
    <div className="sub-contitle">
      <div className="sub-contitle-loc">
        <Link href="/" aria-label="홈">
          <img src="/sites/cskbc/core/awd/conTitle/005/images/h.png" alt="" />
        </Link>
        <span>&gt;</span>
        <a href={group.children?.[0]?.href ?? "/"}>{group.name}</a>
        <span>&gt;</span>
        <a href={item.href ?? "#"}>{item.name}</a>
      </div>
      <h1 className="sub-contitle-tit">{item.name}</h1>
    </div>
  );
}

/**
 * Inner page of the site (source: /main/sub.html?pageCode=…): page-builder header and footer
 * per device, and the body — left menu + title bar on desktop, breadcrumb menu on tablet/mobile.
 */
export function SubPage({ code, children }: { code: string; children: ReactNode }) {
  const pos = menuPosition(code);
  if (!pos) return null;
  return (
    <div className="cskbc cskbc-sub">
      <script dangerouslySetInnerHTML={{ __html: zoomScript }} />
      <FrameSections part="header" />
      <div className="sub-body">
        <HeadMenu menu={site.menu} group={pos.group} item={pos.item} />
        <div className="sub-layout">
          <LeftMenu group={pos.group} code={code} />
          <div className="sub-main">
            <ConTitle group={pos.group} item={pos.item} />
            <div className="sub-content">{children}</div>
          </div>
        </div>
      </div>
      <FrameSections part="footer" />
      <noscript>
        <style>{"[data-reveal]{opacity:1!important}"}</style>
      </noscript>
      <CskbcClient menu={site.menu} />
    </div>
  );
}
