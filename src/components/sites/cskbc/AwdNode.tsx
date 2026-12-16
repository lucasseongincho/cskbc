/* eslint-disable @next/next/no-img-element -- absolute page-builder layout: images keep their exact source boxes */
import type { CSSProperties, ReactNode } from "react";

import { MainMenu } from "./MainMenu";
import { Slideshow } from "./Slideshow";
import type {
  Anim,
  BoardNode,
  BoxStyle,
  HomeLinkNode,
  LayoutNode,
  MenuItem,
  TextNode,
  TextStyle,
  VodNode,
} from "./types";

export interface RenderContext {
  anims: Record<string, Anim>;
  menu: MenuItem[];
}

type RevealStyle = CSSProperties & Record<`--${string}`, string>;

function revealProps(id: string | undefined, ctx: RenderContext) {
  const a = id ? ctx.anims[id] : undefined;
  if (!a) return { style: {} as RevealStyle };
  const style: RevealStyle = {
    "--rv-dur": `${a.dur}s`,
    "--rv-delay": `${a.delay}s`,
    "--rv-o": String(a.opacity ?? 0.15),
    "--rv-t": a.from ?? "none",
  };
  return { "data-reveal": "", style };
}

function boxCss(box: BoxStyle | undefined): CSSProperties {
  if (!box) return {};
  return {
    backgroundColor: box.bg,
    backgroundImage: box.bgImage ? `url("${box.bgImage}")` : undefined,
    backgroundSize: box.bgSize,
    backgroundPosition: box.bgPos,
    backgroundRepeat: box.bgRepeat,
    borderRadius: box.radius ? box.radius.map((r) => `${r}px`).join(" ") : undefined,
    boxShadow: box.shadow,
    opacity: box.opacity,
  };
}

function textCss(s: TextStyle): CSSProperties {
  return {
    fontFamily: s.font ? `"${s.font}"` : undefined,
    fontSize: s.size ?? undefined,
    fontWeight: s.weight,
    letterSpacing: s.ls ?? undefined,
    lineHeight: s.lh,
    color: s.color,
    textAlign: (s.align as CSSProperties["textAlign"]) ?? "left",
  };
}

function isExternal(href: string) {
  return /^https?:/.test(href);
}

/** Plain links: every page is a full load, as on the source site (reveal and zoom scripts run per page). */
export function Anchor({
  href,
  target,
  children,
  className,
  style,
}: {
  href: string;
  target?: string | null;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const t = target === "_blank" ? "_blank" : undefined;
  return (
    <a
      href={href}
      target={t}
      rel={t || isExternal(href) ? "noopener" : undefined}
      className={className}
      style={style}
    >
      {children}
    </a>
  );
}

function TextContent({ node }: { node: TextNode }) {
  const p = (
    <p style={textCss(node.style)}>
      {node.runs.map((r, i) => {
        if (typeof r === "string") return r;
        if ("br" in r) return <br key={i} />;
        if ("b" in r) return <b key={i}>{r.b}</b>;
        return r.href ? (
          <Anchor key={i} href={r.href} target="_blank" style={{ color: node.style.color }}>
            {r.a}
          </Anchor>
        ) : (
          r.a
        );
      })}
    </p>
  );
  return node.href ? (
    <Anchor href={node.href} target={node.target}>
      {p}
    </Anchor>
  ) : (
    p
  );
}

function VodContent({ node }: { node: VodNode }) {
  const s = node.style;
  const inner = (
    <>
      {node.label && node.labelStyle ? (
        <span
          style={{
            fontFamily: `"${node.labelStyle.font}"`,
            fontSize: node.labelStyle.size ?? undefined,
            color: node.labelStyle.color,
          }}
        >
          {node.label} <i>:</i>
        </span>
      ) : null}
      <p
        style={{
          fontFamily: `"${s.font}"`,
          fontSize: s.size ?? undefined,
          color: s.color,
          ...(s.ellipsis ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } : {}),
        }}
      >
        {node.text}
      </p>
    </>
  );
  return (
    <div className="awd-vod" style={{ width: node.w ?? undefined }}>
      {node.href ? <Anchor href={node.href}>{inner}</Anchor> : <a>{inner}</a>}
    </div>
  );
}

function BoardContent({ node }: { node: BoardNode }) {
  return (
    <div className="awd-board" style={{ width: node.wrapWidth ?? undefined }}>
      {node.items.map((it, i) => (
        <div
          key={i}
          className="awd-board-cell"
          style={{
            width: node.cell.w ?? undefined,
            height: node.cell.h ?? undefined,
            marginLeft: it.ml ?? node.cell.ml ?? 0,
            marginTop: it.mt ?? node.cell.mt ?? 0,
            backgroundImage: it.img ? `url("${it.img}")` : undefined,
          }}
        >
          <div className="awd-board-cover" style={{ backgroundColor: node.cover }}>
            <Anchor href={it.href ?? "#"}>
              <img src="/sites/cskbc/core/aws/board/023/images/view.png" alt="" />
              <br />
              <span
                className="awd-board-subject"
                style={{ fontSize: node.subjectSize ?? undefined, width: node.subjectWidth ?? undefined }}
              >
                {it.subject}
              </span>
              <span
                className="awd-board-date"
                style={{ fontSize: node.dateSize ?? undefined, width: node.subjectWidth ?? undefined }}
              >
                {it.date}
              </span>
            </Anchor>
          </div>
        </div>
      ))}
    </div>
  );
}

function HomeLinkContent({ node }: { node: HomeLinkNode }) {
  return (
    <div style={{ textAlign: node.align as CSSProperties["textAlign"] }}>
      <div
        className="awd-hlink-wrap"
        style={{ height: node.height ?? undefined, lineHeight: node.height ? `${node.height}px` : undefined }}
      >
        {node.links.map((l) => [
          " ",
          <a key={l.label} href={l.href ?? "#"} aria-label={l.label}>
            <p
              className="awd-hlink-btn"
              style={{ fontSize: node.fontSize ?? undefined, color: node.color, marginLeft: node.marginLeft ?? 0 }}
            >
              {l.icon ? <img src={l.icon} alt="" width={30} height={35} /> : null}
              <br />
              {l.label}
            </p>
          </a>,
        ])}
      </div>
    </div>
  );
}

function LeafContent({ node, ctx }: { node: LayoutNode; ctx: RenderContext }) {
  switch (node.type) {
    case "text":
      return <TextContent node={node} />;
    case "image": {
      const img = <img src={node.src} alt="" loading="lazy" />;
      return node.href ? (
        <Anchor href={node.href} target={node.target}>
          {img}
        </Anchor>
      ) : (
        img
      );
    }
    case "vod":
      return <VodContent node={node} />;
    case "board":
      return <BoardContent node={node} />;
    case "homeLink":
      return <HomeLinkContent node={node} />;
    case "menu":
      return <MainMenu items={ctx.menu} />;
    case "youtube":
      return (
        <iframe
          src={node.src}
          width={node.w ?? undefined}
          height={node.h ?? undefined}
          title="YouTube video player"
          allow="autoplay; encrypted-media"
          allowFullScreen
          loading="lazy"
          style={{ border: 0 }}
        />
      );
    case "slide":
      return <Slideshow node={node} />;
    default:
      return null;
  }
}

export function AwdNode({ node, ctx }: { node: LayoutNode; ctx: RenderContext }) {
  const reveal = revealProps(node.anim, ctx);
  const pos: CSSProperties = { top: node.y, left: node.x, zIndex: node.z };

  if (node.type === "group") {
    return (
      <div {...reveal} className="awd-el" style={{ ...pos, width: node.w ?? undefined, height: node.h ?? undefined, ...reveal.style }}>
        <div
          className={node.hover ? "awd-hover" : undefined}
          style={{ position: "absolute", top: 0, left: 0, width: node.w ?? undefined, height: node.h ?? undefined, zIndex: node.z }}
        >
          {node.href ? (
            <Anchor href={node.href} target={node.target} className="awd-overlay-link">
              <span className="sr-only">
                {node.children
                  .filter((c): c is TextNode => c.type === "text")
                  .map((c) => c.runs.filter((r): r is string => typeof r === "string").join(" "))
                  .join(" ")}
              </span>
            </Anchor>
          ) : null}
          {node.children.map((c, i) => (
            <AwdNode key={i} node={c} ctx={ctx} />
          ))}
        </div>
      </div>
    );
  }

  const autoSize = node.type === "board" || node.type === "menu";
  return (
    <div {...reveal} className="awd-el" style={{ ...pos, ...reveal.style }}>
      <div
        className="awd-leaf"
        style={{
          width: autoSize ? "auto" : (node.w ?? undefined),
          height: autoSize ? "auto" : (node.h ?? undefined),
          overflow: autoSize ? undefined : "hidden",
          ...boxCss(node.box),
        }}
      >
        <LeafContent node={node} ctx={ctx} />
      </div>
    </div>
  );
}
