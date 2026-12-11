import type { Metadata } from "next";
import { Press_Start_2P, VT323 } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const pressStart = Press_Start_2P({ variable: "--font-press-start", weight: "400", subsets: ["latin"] });
const vt323 = VT323({ variable: "--font-vt323", weight: "400", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  return { ...metadata, metadataBase: new URL(await siteUrl()) };
}

const metadata: Metadata = {
  title: "PIT WALL — your code is racing",
  description:
    "Turn your hackathon into a live race. Everyone pastes their public GitHub repo, every commit moves their car around the track (features open DRS, fixes are pit stops, reverts spin you out), and an AI commentator calls it on the big screen.",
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
