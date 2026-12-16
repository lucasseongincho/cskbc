import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AwcContent } from "./AwcContent";
import { BoardList, PostView, VodView } from "./Boards";
import { Directions, Staff } from "./Modules";
import { allPageCodes, awcPages, boards, menuPosition, pageCount, pageKind, readPost } from "./site";
import { SubPage } from "./SubPage";
import type { AlbumPost, TablePost } from "./types";

const SITE_NAME = "콜로라도스프링스한인침례교회";

export function pageTitle(code: string, extra?: string): Metadata {
  const pos = menuPosition(code);
  const parts = [SITE_NAME, pos?.group.name, pos?.item.name, extra].filter(Boolean);
  return { title: parts.join(" / ") };
}

/** Static params for /page/[code]. */
export function pageParams() {
  return allPageCodes().map((code) => ({ code }));
}

/** Static params for /page/[code]/list/[n] (board list pages after the first). */
export function listParams() {
  return Object.keys(boards).flatMap((code) =>
    Array.from({ length: pageCount(code) - 1 }, (_, i) => ({ code, n: String(i + 2) })),
  );
}

/** Static params for /page/[code]/[num] (every copied post). */
export function postParams() {
  return Object.entries(boards).flatMap(([code, b]) => b.posts.map((p) => ({ code, num: String(p.num) })));
}

export function InfoPage({ code }: { code: string }) {
  const kind = pageKind(code);
  if (!kind || !menuPosition(code)) notFound();
  let body;
  if (kind === "content") body = <AwcContent pages={awcPages[code] ?? {}} />;
  else if (kind === "staff") body = <Staff />;
  else if (kind === "map") body = <Directions />;
  else body = <BoardList code={code} board={boards[code]} page={1} />;
  return <SubPage code={code}>{body}</SubPage>;
}

export function ListPage({ code, n }: { code: string; n: string }) {
  const board = boards[code];
  const page = Number(n);
  if (!board || !Number.isInteger(page) || page < 2 || page > pageCount(code)) notFound();
  return (
    <SubPage code={code}>
      <BoardList code={code} board={board} page={page} />
    </SubPage>
  );
}

export function findPost(code: string, num: string) {
  const board = boards[code];
  if (!board) return null;
  if (board.kind === "vod") {
    const post = board.posts.find((p) => String(p.num) === num);
    return post ? { board, post } : null;
  }
  const post = (board.posts as (TablePost | AlbumPost)[]).find((p) => String(p.num) === num);
  return post ? { board, post } : null;
}

export function PostPage({ code, num }: { code: string; num: string }) {
  const board = boards[code];
  if (board?.kind === "vod") {
    const post = board.posts.find((p) => String(p.num) === num);
    if (!post) notFound();
    return (
      <SubPage code={code}>
        <VodView code={code} board={board} post={post} />
      </SubPage>
    );
  }
  const found = findPost(code, num);
  if (!found || found.board.kind === "vod") notFound();
  const body = readPost(code, num);
  return (
    <SubPage code={code}>
      <PostView code={code} board={found.board} post={found.post as TablePost | AlbumPost} html={body?.html ?? ""} />
    </SubPage>
  );
}
