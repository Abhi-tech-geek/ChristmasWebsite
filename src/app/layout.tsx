import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import Snow from "@/components/Snow";
import Garland from "@/components/Garland";
import AmbientControls from "@/components/AmbientControls";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

// Self-hosted (no external requests), SIL Open Font License.
const fraunces = localFont({
  src: "../fonts/fraunces-latin-wght-normal.woff2",
  variable: "--font-fraunces",
  weight: "100 900",
  display: "swap",
});
const nunito = localFont({
  src: "../fonts/nunito-latin-wght-normal.woff2",
  variable: "--font-nunito",
  weight: "200 1000",
  display: "swap",
});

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
    <html lang="en" className={`${fraunces.variable} ${nunito.variable}`}>
      <body>
        <Snow />
        <a href="#main" className="skip-link">Skip to content</a>
        <Garland />
        <ToastProvider>
          <main id="main" className="page">{children}</main>
        </ToastProvider>
        <footer className="footer">Made with 🎄 for the team · Ho ho ho</footer>
        <AmbientControls />
      </body>
    </html>
  );
}
