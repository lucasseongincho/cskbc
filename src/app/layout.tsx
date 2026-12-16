import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "콜로라도스프링스한인침례교회",
  description: "콜로라도스프링스한인침례교회 홈페이지에 오신것을 환영합니다.",
  icons: { icon: "/sites/cskbc/favicon.ico" },
  openGraph: {
    type: "website",
    title: "콜로라도스프링스한인침례교회",
    description: "콜로라도스프링스한인침례교회 홈페이지에 오신것을 환영합니다.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
