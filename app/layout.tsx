import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AppBar from "@/components/AppBar";
import { AuthProvider } from "@/components/AuthProvider";
import MobileNav from "@/components/MobileNav";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "阳光学苑 · 阳光学院三栋楼",
  description:
    "刚健笃实，辉光日新——在 3D 校园里逛博学楼、笃行楼与辉光苑，读一所民办高校从 2001 年走到今天的故事。",
  appleWebApp: {
    capable: true,
    title: "阳光学苑",
    statusBarStyle: "default",
  },
  icons: {
    icon: `${process.env.NEXT_PUBLIC_BASE_PATH}/icon.svg`,
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH}/icon.svg`,
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f3ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-[#f7f3ea] text-slate-800 antialiased`}
      >
        <AuthProvider>
          <AppBar />
          {/* pb 防手机底栏遮挡内容（sm 以下生效，桌面无底栏） */}
          <div className="pb-16 sm:pb-0">{children}</div>
          <MobileNav />
        </AuthProvider>
      </body>
    </html>
  );
}