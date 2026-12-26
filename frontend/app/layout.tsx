import type { Metadata } from "next";
import { Fraunces, DM_Mono, IBM_Plex_Sans_Thai, IBM_Plex_Sans_Thai_Looped, Syne } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["opsz"],
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

// Syne and DM Mono have no Thai glyphs; these two cover Thai headings and reading text.
const thaiHeading = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["600", "700"],
  variable: "--font-thai-heading",
  display: "swap",
});

const body = IBM_Plex_Sans_Thai_Looped({
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PocketLinks",
  description: "Your personal knowledge graph",
};

// Runs before first paint so a light-mode user never sees a dark flash.
const themeScript = `var t;try{t=localStorage.getItem("pocket-theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmMono.variable} ${syne.variable} ${thaiHeading.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body style={{ height: "100dvh", overflow: "hidden" }}>
        {children}
      </body>
    </html>
  );
}
