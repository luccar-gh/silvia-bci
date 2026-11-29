import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { Providers } from "@/components/chrome/Providers";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Switzer Black (hero + wordmark) is its own family so it is the only display
// weight preloaded; the section-title weights load when they scroll into use.
const switzerHeavy = localFont({
  variable: "--font-switzer-heavy",
  display: "swap",
  src: [{ path: "./fonts/Switzer-900.woff2", weight: "900", style: "normal" }],
});
const switzer = localFont({
  variable: "--font-switzer",
  display: "swap",
  preload: false,
  src: [
    { path: "./fonts/Switzer-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Switzer-800.woff2", weight: "800", style: "normal" },
    { path: "./fonts/Switzer-800i.woff2", weight: "800", style: "italic" },
  ],
});

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Silvia: software for setting up brain-computer interface sessions",
  description:
    "For BCI researchers and developers. Connect brain headsets from any maker, train a model for each person, and turn their brain signals into commands for apps, robots and VR.",
  openGraph: {
    title: "Silvia: software for setting up brain-computer interface sessions",
    description: "For BCI researchers and developers: connect any brain headset, train a model for each person, and turn their signals into commands for apps, robots and VR.",
    type: "website",
  },
};

export const viewport: Viewport = {
  // dark is the default; lib/theme.ts (and the head script) switch it for light
  themeColor: "#000000",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${switzer.variable} ${switzerHeavy.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* before first paint: the theme (light unless dark was chosen) and the motion choice apply at once */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body id="top">
        {/* the landing's chrome lives in app/(site)/layout.tsx; app/poster prints without it */}
        <Providers>{children}</Providers>
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
