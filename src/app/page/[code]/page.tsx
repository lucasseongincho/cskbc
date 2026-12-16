import type { Metadata } from "next";

import { InfoPage, pageParams, pageTitle } from "@/components/sites/cskbc/routes";

export const dynamicParams = false;

export function generateStaticParams() {
  return pageParams();
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  return pageTitle(code);
}

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <InfoPage code={code} />;
}
