import type { MenuItem } from "./types";

/** Header navigation (source widget awd/menu/003): hover reveals a translucent dropdown. */
export function MainMenu({ items }: { items: MenuItem[] }) {
  return (
    <nav className="awd-menu" aria-label="주메뉴">
      {items.map((m) => (
        <div key={m.name}>
          <a href={m.href ?? "#"} target={m.target === "_blank" ? "_blank" : undefined} rel="noopener">
            {m.name}
          </a>
          {m.children?.length ? (
            <div>
              <ul>
                {m.children.map((c) => (
                  <li key={c.name}>
                    <a href={c.href ?? "#"} target={c.target === "_blank" ? "_blank" : undefined} rel="noopener">
                      {c.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ))}
    </nav>
  );
}
