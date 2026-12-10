import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { themeInitScript } from "./components/ThemeToggle";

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

const SITE_URL = "https://kaloszer.github.io/WallUCalculator/";
const BASE_PATH = process.env.NODE_ENV === "production" ? "/WallUCalculator" : "";
const SITE_DESCRIPTION =
  "Calculate the U-value of a wall assembly per ISO 6946 and check it for interstitial condensation with the Glaser method (ISO 13788).";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Wall U-Value Calculator",
    template: "%s · Wall U-Value Calculator",
  },
  description: SITE_DESCRIPTION,
  icons: {
    icon: [
      { url: `${BASE_PATH}/favicon.ico`, sizes: "any", type: "image/x-icon" },
      { url: `${BASE_PATH}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${BASE_PATH}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${BASE_PATH}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "Wall U-Value Calculator",
    title: "Wall U-Value Calculator",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: "og.png", width: 1200, height: 630, alt: "Wall U-Value Calculator" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wall U-Value Calculator",
    description: SITE_DESCRIPTION,
    images: ["og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1020" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col antialiased`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
