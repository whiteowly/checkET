import "@fontsource-variable/archivo";
import "@fontsource/noto-sans-ethiopic/400.css";
import "@fontsource/noto-sans-ethiopic/700.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ethiopian company profiles",
  description: "Look up an Ethiopian company in Amharic or English. Every fact links to its source.",
};
export const viewport: Viewport = { themeColor: "#0b4a3d" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top"><div className="wrap"><Link href="/">Ethiopian company profiles</Link></div></header>
        {children}
        <footer className="foot">Public sources only. “Not found” means we looked and did not find it. It does not mean the answer is no.</footer>
      </body>
    </html>
  );
}
