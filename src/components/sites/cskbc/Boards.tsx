/* eslint-disable @next/next/no-img-element -- static copies of the source's board images */
import { PAGE_BLOCK, PAGE_SIZE, pageCount } from "./site";
import type { AlbumPost, Board, TablePost, VodPost } from "./types";

export function listHref(code: string, page: number) {
  return page <= 1 ? `/page/${code}` : `/page/${code}/list/${page}`;
}

export function postHref(code: string, num: number) {
  return `/page/${code}/${num}`;
}

/** List page (1-based) that holds a post. */
export function pageOfPost(board: Board, num: number) {
  const i = board.posts.findIndex((p) => p.num === num);
  return Math.floor(Math.max(i, 0) / PAGE_SIZE) + 1;
}

function Pagination({ code, page }: { code: string; page: number }) {
  const total = pageCount(code);
  if (total <= 1) return null;
  const start = Math.floor((page - 1) / PAGE_BLOCK) * PAGE_BLOCK + 1;
  const end = Math.min(start + PAGE_BLOCK - 1, total);
  const nums = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  return (
    <nav className="md-paging" aria-label="페이지">
      {start > 1 ? (
        <>
          <a className="md-paging-text" href={listHref(code, 1)}>
            first
          </a>
          <a className="md-paging-box md-paging-arrow" href={listHref(code, start - 1)} aria-label="이전 페이지 묶음">
            &laquo;
          </a>
        </>
      ) : null}
      {page > 1 ? (
        <a className="md-paging-box md-paging-arrow" href={listHref(code, page - 1)} aria-label="이전 페이지">
          &lsaquo;
        </a>
      ) : null}
      {nums.map((n) =>
        n === page ? (
          <span key={n} className="md-paging-box md-paging-count" aria-current="page">
            {n}
          </span>
        ) : (
          <a key={n} className="md-paging-box" href={listHref(code, n)}>
            {n}
          </a>
        ),
      )}
      {page < total ? (
        <a className="md-paging-box md-paging-arrow" href={listHref(code, page + 1)} aria-label="다음 페이지">
          &rsaquo;
        </a>
      ) : null}
      {end < total ? (
        <>
          <a className="md-paging-box md-paging-arrow" href={listHref(code, end + 1)} aria-label="다음 페이지 묶음">
            &raquo;
          </a>
          <a className="md-paging-text" href={listHref(code, total)}>
            last
          </a>
        </>
      ) : null}
    </nav>
  );
}

function Empty() {
  return <p className="md-empty">등록된 게시물이 없습니다.</p>;
}

function TableList({ code, posts }: { code: string; posts: TablePost[] }) {
  const views = posts.some((p) => p.views !== undefined);
  return (
    <table className="jmboardskin1">
      <colgroup>
        <col className="jNum" />
        <col />
        <col className="jWriter" />
        <col className="jDate" />
        {views ? <col className="jView" /> : null}
      </colgroup>
      <thead>
        <tr>
          <th className="jNum">번호</th>
          <th>제목</th>
          <th className="jWriter">작성자</th>
          <th className="jDate">등록일</th>
          {views ? <th className="jView">조회수</th> : null}
        </tr>
      </thead>
      <tbody>
        {posts.map((p) => (
          <tr key={p.num}>
            <td className="jNum">{p.no}</td>
            <td className="jSubject">
              <a href={postHref(code, p.num)}>{p.title}</a>
              <p className="jMobileMeta">
                <span>{p.author}</span>
                <i>|</i>
                <span>{p.date}</span>
                {views ? (
                  <>
                    <i>|</i>
                    <span>조회 {p.views}</span>
                  </>
                ) : null}
              </p>
            </td>
            <td className="jWriter">{p.author}</td>
            <td className="jDate">{p.date}</td>
            {views ? <td className="jView">{p.views}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const NO_IMAGE = "/sites/cskbc/core/public/images/noimg_main.gif";

function AlbumList({ code, posts }: { code: string; posts: AlbumPost[] }) {
  return (
    <div className="md-album-wrap">
      {posts.map((p) => (
        <div key={p.num} className="md-album-cell">
          <a className="md-photo-area" href={postHref(code, p.num)}>
            <span
              className="md-photo-image"
              style={{ backgroundImage: `url("${p.thumb ?? NO_IMAGE}")` }}
            />
            <span className="md-photo-caption">
              {p.author}
              <br />
              등록일 {p.date}
            </span>
          </a>
          <a className="md-photo-sbj" href={postHref(code, p.num)}>
            {p.title}
          </a>
        </div>
      ))}
    </div>
  );
}

function WebzineList({ code, posts }: { code: string; posts: AlbumPost[] }) {
  return (
    <div className="md-webzine-wrap">
      {posts.map((p) => (
        <div key={p.num} className="md-webzine-con">
          <a className="md-webzine-photo" href={postHref(code, p.num)}>
            <span style={{ backgroundImage: `url("${p.thumb ?? NO_IMAGE}")`, backgroundSize: p.thumb ? "cover" : "auto" }} />
          </a>
          <div className="md-webzine-text">
            <p className="md-webzine-sbj">
              <a href={postHref(code, p.num)}>{p.title}</a>
            </p>
            <p className="md-wz-ssbj">
              작성자 : {p.author} | 등록일 : {p.date}
            </p>
            <p className="md-webzine-excerpt">
              <a href={postHref(code, p.num)}>{p.excerpt}</a>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function VodList({ code, posts }: { code: string; posts: VodPost[] }) {
  return (
    <div className="jm-vod-list">
      <table>
        <thead>
          <tr>
            <th className="thNum">번호</th>
            <th>제목</th>
            <th className="jmHidden1">본문</th>
            <th className="jmHidden2">설교자</th>
            <th className="jmHidden3">날짜</th>
            <th className="jmHidden5">보기</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.num}>
              <td className="tdNum">{p.no}</td>
              <td className="jmBroadSubject">
                <a href={postHref(code, p.num)}>{p.title}</a>
                <div className="jmUnhidden">
                  <p>{p.word}</p>
                  <p>{p.preacher}</p>
                  <p>{p.date}</p>
                </div>
              </td>
              <td className="jmHidden1">{p.word}</td>
              <td className="jmHidden2">
                <p>{p.preacher}</p>
              </td>
              <td className="jmHidden3">
                <p>{p.date}</p>
              </td>
              <td className="jmHidden5">
                <a href={postHref(code, p.num)} title="영상보기">
                  <img src="/sites/cskbc/core/module/vod/skin004/images/public/fileType01.png" alt="영상보기" />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Board list page (source: anyboard skin001 / vod skin004). */
export function BoardList({ code, board, page }: { code: string; board: Board; page: number }) {
  const slice = <T,>(posts: T[]) => posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  let list;
  if (!board.posts.length) list = <Empty />;
  else if (board.kind === "vod") list = <VodList code={code} posts={slice(board.posts)} />;
  else if (board.kind === "table") list = <TableList code={code} posts={slice(board.posts)} />;
  else if (board.kind === "album") list = <AlbumList code={code} posts={slice(board.posts)} />;
  else list = <WebzineList code={code} posts={slice(board.posts)} />;
  return (
    <div className={`md-board md-board-${board.kind}`}>
      {board.kind !== "vod" ? (
        <p className="md-board-total">새글 0/{board.posts.length}</p>
      ) : null}
      {list}
      <Pagination code={code} page={page} />
    </div>
  );
}

function Neighbors({ code, board, num }: { code: string; board: Board; num: number }) {
  const i = board.posts.findIndex((p) => p.num === num);
  const newer = i > 0 ? board.posts[i - 1] : null;
  const older = i >= 0 && i < board.posts.length - 1 ? board.posts[i + 1] : null;
  return (
    <div className="md-view-nav">
      <p>
        <span>이전글</span>
        {older ? <a href={postHref(code, older.num)}>{older.title}</a> : <em>이전글이 없습니다.</em>}
      </p>
      <p>
        <span>다음글</span>
        {newer ? <a href={postHref(code, newer.num)}>{newer.title}</a> : <em>다음글이 없습니다.</em>}
      </p>
    </div>
  );
}

/** Board post (source: anyboard view). `html` is the post body copied from the source. */
export function PostView({ code, board, post, html }: { code: string; board: Board; post: TablePost | AlbumPost; html: string }) {
  const views = "views" in post && post.views !== undefined ? post.views : null;
  return (
    <article className="md-view">
      <h2 className="md-view-sbj">{post.title}</h2>
      <p className="md-view-date">
        {post.author}
        <span className="md-view-line">|</span>등록일 : {post.date}
        {views !== null ? (
          <>
            <span className="md-view-line">|</span>조회 : {views}
          </>
        ) : null}
      </p>
      <div className="md-view-cont" dangerouslySetInnerHTML={{ __html: html }} />
      <Neighbors code={code} board={board} num={post.num} />
      <p className="md-view-btns">
        <a className="md-btn" href={listHref(code, pageOfPost(board, post.num))}>
          목록
        </a>
      </p>
    </article>
  );
}

/** Sermon / video post (source: vod skin004 view) with a YouTube player and the list beside it. */
export function VodView({ code, board, post }: { code: string; board: Extract<Board, { kind: "vod" }>; post: VodPost }) {
  const page = pageOfPost(board, post.num);
  const nearby = board.posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const i = board.posts.findIndex((p) => p.num === post.num);
  const older = board.posts[i + 1];
  return (
    <div className="jm-vod-view">
      <div className="jm-vod-top">
        <div className="jm-vod-player">
          {post.youtube ? (
            <iframe
              src={`https://www.youtube.com/embed/${post.youtube}`}
              title={post.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : post.video ? (
            <iframe src={post.video} title={post.title} allowFullScreen />
          ) : post.thumb ? (
            <img src={post.thumb} alt="" />
          ) : null}
        </div>
        <div className="jm-vod-right">
          <p>목록</p>
          <ul>
            {nearby.map((p) => (
              <li key={p.num} className={p.num === post.num ? "is-active" : undefined}>
                <a href={postHref(code, p.num)}>
                  {p.thumb ? <img src={p.thumb} alt="" loading="lazy" /> : <span className="jm-vod-nothumb" />}
                  <span>
                    <b>{p.title}</b>
                    {p.word}
                    <br />
                    {p.preacher}
                    <br />[{p.date.replaceAll("-", ".")}]
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="jm-vod-info">
        <h2>{post.title}</h2>
        <p>
          설교자 : {post.preacher}
          <br />
          본문 : {post.word}
          <br />
          날짜 : {post.date.replaceAll("-", ".")}
        </p>
      </div>
      <p className="jm-vod-btns">
        {older ? (
          <a href={postHref(code, older.num)} aria-label="이전 영상">
            <img src="/sites/cskbc/core/module/vod/skin004/images/public/btn_prev.png" alt="" />
          </a>
        ) : null}
        <a href={listHref(code, page)} aria-label="목록">
          <img src="/sites/cskbc/core/module/vod/skin004/images/public/btn_list.png" alt="" />
        </a>
      </p>
    </div>
  );
}
