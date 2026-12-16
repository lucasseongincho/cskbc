import type { Metadata } from "next";

import { ListPage, listParams, pageTitle } from "@/components/sites/cskbc/routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return listParams();
}

type Params = Promise<{ code: string; n: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code, n } = await params;
  return pageTitle(code, `${n}페이지`);
}

export default async function Page({ params }: { params: Params }) {
  const { code, n } = await params;
  return <ListPage code={code} n={n} />;
}
