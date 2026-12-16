import { staff } from "./site";

const NO_PHOTO = "/sites/cskbc/core/module/people/skin002/images/noimg.jpg";

/** 섬기는 분들 (source: people module skin002). */
export function Staff() {
  return (
    <div className="md-people">
      <nav className="md-people-category" aria-label="분류">
        {staff.map((c, i) => (
          <span key={c.name}>
            {i > 0 ? <span className="md-people-bar" aria-hidden /> : null}
            <a href={`#people-${i}`}>{c.name}</a>
          </span>
        ))}
      </nav>
      {staff.map((c, i) => (
        <section key={c.name} aria-labelledby={`people-${i}`}>
          <h2 className="md-people-cat" id={`people-${i}`}>
            <span className="md-people-bullet" aria-hidden />
            {c.name}
          </h2>
          {c.people.map((p) => (
            <div key={p.name + p.info} className="md-person">
              <div className="md-person-photo">
                <p style={{ backgroundImage: `url("${p.photo ?? NO_PHOTO}")` }} />
              </div>
              <div className="md-person-info">
                <p className="md-person-name">{p.name}</p>
                <p className="md-person-etc">{p.info}</p>
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

const MAP_SRC =
  "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d777.0681867792222!2d-104.760389!3d38.826214!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8713442ef09db99d%3A0xc6d82c60f442dbc6!2s3740%20Airport%20Rd%2C%20Colorado%20Springs%2C%20CO%2080910%20%EB%AF%B8%EA%B5%AD!5e0!3m2!1sko!2skr!4v1639716783647!5m2!1sko!2skr";

const ICONS = "/sites/cskbc/core/module/map/skin001/images/C02";

/** 찾아 오는 길 (source: map module skin001). */
export function Directions() {
  const rows = [
    { icon: "icon_location.png", title: "주소", text: "3740 Airport Rd. Colorado Springs, CO 80910" },
    { icon: "icon_tel.png", title: "전화", text: "719)573-2598", href: "tel:719-573-2598" },
    { icon: "icon_mail.png", title: "이메일", text: "cskbc1984@gmail.com", href: "mailto:cskbc1984@gmail.com" },
  ];
  return (
    <div className="md-location">
      <div className="md-map">
        <iframe src={MAP_SRC} title="교회 위치 지도" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      </div>
      {rows.map((r) => (
        <div key={r.title} className="md-map-row">
          <div className="md-map-tit" style={{ backgroundImage: `url("${ICONS}/${r.icon}")` }}>
            <p>{r.title}</p>
          </div>
          <div className="md-map-con">
            {r.href ? (
              <a href={r.href}>
                <p>{r.text}</p>
              </a>
            ) : (
              <p>{r.text}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
