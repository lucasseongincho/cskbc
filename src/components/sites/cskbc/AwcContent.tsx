import { AwdNode } from "./AwdNode";
import { site } from "./site";
import type { AwcPage } from "./types";

function AwcBase({ page }: { page: AwcPage }) {
  const ctx = { anims: {}, menu: site.menu };
  return (
    <div className="awc-base" style={{ width: page.width, height: page.height }}>
      {page.bgs.map((b, i) => (
        <div
          key={i}
          className="awc-bg"
          style={{
            left: b.left,
            top: b.top,
            right: b.right,
            bottom: b.bottom,
            width: b.width,
            height: b.height,
            backgroundImage: `url("${b.image}")`,
            backgroundRepeat: b.repeat,
          }}
        />
      ))}
      {page.items.map((n, i) => (
        <AwdNode key={i} node={n} ctx={ctx} />
      ))}
    </div>
  );
}

/**
 * Content page made with the page builder (source: awcDisplay). Desktop data (800px) is used on
 * desktop and, scaled to 770px, on tablet; mobile data (400px) is scaled to 370px.
 */
export function AwcContent({ pages }: { pages: Partial<Record<"P" | "M", AwcPage>> }) {
  if (!pages.P) return <div className="awc-empty" />;
  return (
    <>
      <div className="awc-P">
        <AwcBase page={pages.P} />
      </div>
      <div className="awc-M">
        <AwcBase page={pages.M ?? pages.P} />
      </div>
    </>
  );
}
