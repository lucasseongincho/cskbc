"use client";

import { useEffect, useState } from "react";

import type { MenuItem } from "./types";

/**
 * Inline script for the document head: sets the tablet/mobile zoom before first paint,
 * mirroring awdDisplay.js (page width 800 / 400 scaled to the screen width).
 */
export const zoomScript = `(function(){function z(){var w=document.documentElement.clientWidth,s=document.documentElement.style;s.setProperty('--cskbc-zoom-t',String(w/800));s.setProperty('--cskbc-zoom-m',String(w/400));}z();window.addEventListener('resize',z);if(window.ResizeObserver)new ResizeObserver(z).observe(document.documentElement);})();`;

/**
 * Scroll reveal (source: aws/animation/animation.js). An element animates in once its top
 * (+ up to 100px of its height) enters the viewport, and resets when it drops back below it.
 */
function useScrollReveal() {
  useEffect(() => {
    const check = () => {
      const vh = window.innerHeight;
      const bodyH = document.documentElement.scrollHeight;
      const sy = window.scrollY;
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        if (el.offsetParent === null) return; // hidden device layout
        const rect = el.getBoundingClientRect();
        const top = rect.top + sy;
        const h = Math.min(rect.height, 100);
        if (top + h <= sy + vh || top + h > bodyH - 15) el.classList.add("is-revealed");
        if (top > sy + vh) el.classList.remove("is-revealed");
      });
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
}

type LayerKind = "sitemap" | "privacy" | "email-refusal";

function Sitemap({ menu, onClose }: { menu: MenuItem[]; onClose: () => void }) {
  return (
    <div className="md-sitemap cskbc-fade-in" role="dialog" aria-modal="true" aria-label="사이트맵">
      <div className="md-sitemap-wrap">
        <div className="md-sitemap-top">
          <span className="md-sitemap-tit">사이트맵</span>
          <span className="md-sitemap-txt">홈페이지에 오신것을 진심으로 환영합니다. 메뉴를 클릭하시면 해당페이지로 이동합니다.</span>
          <button type="button" className="md-sitemap-close" aria-label="닫기" onClick={onClose} />
        </div>
        <div className="md-sitemap-con">
          {menu.map((m) => (
            <div key={m.name} className="md-sitemap-box">
              <a href={m.href ?? "#"} target={m.target === "_blank" ? "_blank" : undefined} rel="noopener">
                <p className="md-sitemap-d1">{m.name}</p>
              </a>
              {m.children?.map((c) => (
                <a key={c.name} href={c.href ?? "#"} target={c.target === "_blank" ? "_blank" : undefined} rel="noopener">
                  <p className="md-sitemap-d2">{c.name}</p>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Popup layers opened by `#sitemap`, `#privacy` and `#email-refusal` links (source: openLayer.js). */
function Layers({ menu }: { menu: MenuItem[] }) {
  const [layer, setLayer] = useState<LayerKind | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='#']");
      const hash = a?.getAttribute("href")?.slice(1);
      if (hash === "sitemap" || hash === "privacy" || hash === "email-refusal") {
        e.preventDefault();
        if (hash === "sitemap") window.scrollTo(0, 0);
        setLayer(hash);
      }
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data === "cskbc:close-layer") setLayer(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLayer(null);
    };
    document.addEventListener("click", onClick);
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!layer) return null;
  const close = () => setLayer(null);
  return (
    <>
      <div className="cskbc-shadow" onClick={close} aria-hidden="true" />
      {layer === "sitemap" ? (
        <Sitemap menu={menu} onClose={close} />
      ) : (
        <div className="cskbc-layer-frame cskbc-fade-in" onClick={close}>
          <iframe
            title={layer === "privacy" ? "개인정보처리방침" : "이메일무단수집거부"}
            src={layer === "privacy" ? "/sites/cskbc/core/public/privacy.html" : "/sites/cskbc/core/public/emailRefusal.html"}
          />
        </div>
      )}
    </>
  );
}

export function CskbcClient({ menu }: { menu: MenuItem[] }) {
  useScrollReveal();
  return <Layers menu={menu} />;
}
