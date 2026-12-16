import { AwdNode, type RenderContext } from "./AwdNode";
import type { Section } from "./types";

/** Full-width page-builder sections (awd_contain) with their items laid out in a fixed-width stage. */
export function DeviceSections({ sections, width, ctx }: { sections: Section[]; width: number; ctx: RenderContext }) {
  return (
    <>
      {sections.map((s, i) => (
        <div key={i} className="awd-contain" style={{ minWidth: width, minHeight: s.minHeight, backgroundColor: s.bg }}>
          <div className="awd-set-width" style={{ width }}>
            {s.items.map((n, j) => (
              <AwdNode key={j} node={n} ctx={ctx} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
