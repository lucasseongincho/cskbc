"use client";

/* eslint-disable @next/next/no-img-element -- small source icons */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { MenuItem } from "./types";

/** Tablet/mobile breadcrumb bar with section and page pickers (source widget awd/headMenu/008). */
export function HeadMenu({ menu, group, item }: { menu: MenuItem[]; group: MenuItem; item: MenuItem }) {
  const [open, setOpen] = useState<"group" | "page" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  return (
    <div className="sub-headmenu" ref={ref}>
      <div className="sub-headmenu-bar">
        <Link href="/" className="sub-headmenu-home" aria-label="홈">
          <img src="/sites/cskbc/core/awd/headMenu/008/images/bul.png" alt="" />
        </Link>
        <img className="sub-headmenu-arrow" src="/sites/cskbc/core/awd/headMenu/008/images/arrow.png" alt="" />
        <div className="sub-headmenu-item">
          <button type="button" aria-expanded={open === "group"} onClick={() => setOpen(open === "group" ? null : "group")}>
            {group.name}
          </button>
          {open === "group" ? (
            <div className="sub-headmenu-layer">
              {menu.map((m) => (
                <a
                  key={m.name}
                  href={m.children?.[0]?.href ?? m.href ?? "#"}
                  target={m.target === "_blank" ? "_blank" : undefined}
                  rel={m.target === "_blank" ? "noopener" : undefined}
                >
                  {m.name}
                </a>
              ))}
            </div>
          ) : null}
        </div>
        <img className="sub-headmenu-arrow" src="/sites/cskbc/core/awd/headMenu/008/images/arrow.png" alt="" />
        <div className="sub-headmenu-item">
          <button type="button" aria-expanded={open === "page"} onClick={() => setOpen(open === "page" ? null : "page")}>
            {item.name}
          </button>
          {open === "page" ? (
            <div className="sub-headmenu-layer">
              {group.children?.map((c) => (
                <a key={c.name} href={c.href ?? "#"}>
                  {c.name}
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
