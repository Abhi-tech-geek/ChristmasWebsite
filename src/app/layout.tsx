import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Snow from "@/components/Snow";
import "./globals.css";

export const metadata: Metadata = {
  title: "Secret Santa",
  description: "Office Secret Santa",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#7a1020",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page dynamic, which the CSP nonce requires.
  await headers();
  return (
    <html lang="en">
      <body>
        <Snow />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <main id="main" className="page">
          {children}
        </main>
        <footer className="footer">Made with 🎄 for the team · Ho ho ho</footer>
      </body>
    </html>
  );
}
