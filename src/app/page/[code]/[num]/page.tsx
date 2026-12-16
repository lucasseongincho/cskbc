import type { Metadata } from "next";

import { findPost, PostPage, pageTitle, postParams } from "@/components/sites/cskbc/routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return postParams();
}

type Params = Promise<{ code: string; num: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code, num } = await params;
  return pageTitle(code, findPost(code, num)?.post.title);
}

export default async function Page({ params }: { params: Params }) {
  const { code, num } = await params;
  return <PostPage code={code} num={num} />;
}
