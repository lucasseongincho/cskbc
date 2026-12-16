import "./cskbc.css";

import { AwdNode, type RenderContext } from "./AwdNode";
import { CskbcClient, zoomScript } from "./CskbcClient";
import rawData from "./layout.json";
import type { DeviceKey, SiteData } from "./types";

const data = rawData as unknown as SiteData;
const DEVICES: DeviceKey[] = ["P", "T", "M"];

function DeviceLayout({ device }: { device: DeviceKey }) {
  const layout = data[device];
  const ctx: RenderContext = { anims: layout.anims, menu: data.menu };
  return (
    <div className={`cskbc-device cskbc-device-${device}`}>
      <div className="awd-page" style={{ minWidth: layout.width }}>
        {layout.sections.map((s, i) => (
          <div key={i} className="awd-contain" style={{ minWidth: layout.width, minHeight: s.minHeight, backgroundColor: s.bg }}>
            <div className="awd-set-width" style={{ width: layout.width }}>
              {s.items.map((n, j) => (
                <AwdNode key={j} node={n} ctx={ctx} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Home page of 콜로라도스프링스한인침례교회 (cskbc.org) — desktop, tablet and mobile layouts. */
export function CskbcHome() {
  return (
    <div className="cskbc">
      <script dangerouslySetInnerHTML={{ __html: zoomScript }} />
      <h1 className="sr-only">콜로라도스프링스한인침례교회</h1>
      {DEVICES.map((d) => (
        <DeviceLayout key={d} device={d} />
      ))}
      <noscript>
        <style>{"[data-reveal]{opacity:1!important}"}</style>
      </noscript>
      <CskbcClient menu={data.menu} />
    </div>
  );
}
