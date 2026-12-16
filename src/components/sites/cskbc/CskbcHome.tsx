import "./cskbc.css";

import { CskbcClient, zoomScript } from "./CskbcClient";
import { DeviceSections } from "./DeviceSections";
import { site } from "./site";
import type { DeviceKey } from "./types";

const DEVICES: DeviceKey[] = ["P", "T", "M"];

/** Home page of 콜로라도스프링스한인침례교회 — desktop, tablet and mobile layouts. */
export function CskbcHome() {
  return (
    <div className="cskbc">
      <script dangerouslySetInnerHTML={{ __html: zoomScript }} />
      <h1 className="sr-only">콜로라도스프링스한인침례교회</h1>
      {DEVICES.map((d) => {
        const layout = site[d];
        return (
          <div key={d} className={`cskbc-device cskbc-device-${d}`}>
            <div className="awd-page" style={{ minWidth: layout.width }}>
              <DeviceSections sections={layout.sections} width={layout.width} ctx={{ anims: layout.anims, menu: site.menu }} />
            </div>
          </div>
        );
      })}
      <noscript>
        <style>{"[data-reveal]{opacity:1!important}"}</style>
      </noscript>
      <CskbcClient menu={site.menu} />
    </div>
  );
}
