import { readFileSync } from "node:fs";
import path from "node:path";

import boardsData from "@/content/cskbc/boards.json";
import staffData from "@/content/cskbc/staff.json";

import frameData from "./frame.json";
import layoutData from "./layout.json";
import pagesData from "./pages.json";
import type { AwcPage, BoardIndex, Frame, MenuItem, SiteData, StaffCategory } from "./types";

export const site = layoutData as unknown as SiteData;
export const frame = frameData as unknown as Record<"P" | "T" | "M", Frame>;
export const awcPages = pagesData as unknown as Record<string, Partial<Record<"P" | "M", AwcPage>>>;
export const boards = boardsData as unknown as BoardIndex;
export const staff = staffData as unknown as StaffCategory[];

/** Posts per list page and page links per pagination block, as on the source site. */
export const PAGE_SIZE = 15;
export const PAGE_BLOCK = 8;

/** Page codes that are content pages rendered from page-builder data (some are empty on the source too). */
const CONTENT_PAGES = ["1", "2", "3", "5", "74", "17", "16", "59", "60", "61", "62", "63", "67", "30"];

export type PageKind = "content" | "staff" | "map" | "board";

export function pageKind(code: string): PageKind | null {
  if (code === "10") return "staff";
  if (code === "18") return "map";
  if (boards[code]) return "board";
  if (CONTENT_PAGES.includes(code)) return "content";
  return null;
}

export function codeOf(href: string | null | undefined): string | null {
  const m = href?.match(/^\/page\/(\d+)$/);
  return m ? m[1] : null;
}

export interface MenuPosition {
  group: MenuItem;
  item: MenuItem;
}

/**
 * The top-level menu and item for a page. Searches from the end so a page
 * listed twice (교회소개 > 섬기는 분들 also appears under English as "Staffs")
 * resolves to its main section.
 */
export function menuPosition(code: string): MenuPosition | null {
  for (const group of [...site.menu].reverse()) {
    const item = group.children?.find((c) => codeOf(c.href) === code);
    if (item) return { group, item };
  }
  return null;
}

export function allPageCodes(): string[] {
  const codes = new Set<string>();
  for (const g of site.menu) for (const c of g.children ?? []) {
    const code = codeOf(c.href);
    if (code && pageKind(code)) codes.add(code);
  }
  return [...codes];
}

export function pageCount(code: string): number {
  return Math.max(1, Math.ceil((boards[code]?.posts.length ?? 0) / PAGE_SIZE));
}

export interface PostBody {
  html: string;
}

export function readPost(code: string, num: string): PostBody | null {
  try {
    const file = path.join(process.cwd(), "src", "content", "cskbc", "posts", code, `${num}.json`);
    return JSON.parse(readFileSync(file, "utf8")) as PostBody;
  } catch {
    return null;
  }
}
