import type { Metadata } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";

const pressStart = Press_Start_2P({ variable: "--font-press-start", weight: "400", subsets: ["latin"] });
const vt323 = VT323({ variable: "--font-vt323", weight: "400", subsets: ["latin"] });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://touchline-mu-seven.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "PIT WALL — your code is racing",
  description:
    "A live hackathon race where your code is the car. Paste your public GitHub repo: every commit you push moves your car around the track (features open DRS, fixes are pit stops, reverts spin you out), with live AI F1 commentary and fan boosts from friends.",
  openGraph: {
    title: "PIT WALL — your code is racing",
    description: "Every commit moves your car. Join the grid and push code to overtake.",
    siteName: "PIT WALL",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "PIT WALL — your code is racing" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${pressStart.variable} ${vt323.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
