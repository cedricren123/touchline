import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://touchline-mu-seven.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Touchline — Every codebase has a story. Watch it as a match.",
    template: "%s · Touchline",
  },
  description:
    "Paste any public GitHub repo and watch its commit history replayed as a football match, with live British-style AI commentary.",
  openGraph: { siteName: "Touchline", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="stadium min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
