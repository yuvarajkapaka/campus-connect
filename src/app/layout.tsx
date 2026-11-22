import type { Metadata } from "next";
import { Abhaya_Libre, Atma, Atomic_Age, IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Headings: a bookish serif with Sri Lankan roots, generous and calm at every size.
const serif = Abhaya_Libre({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif-face",
  display: "swap",
});

// Handwriting: what people scribble on sticky notes and polaroid borders.
const hand = Atma({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-hand-face",
  display: "swap",
});

// Display: the wordmark and the big numbers on event tickets. Nowhere else.
const display = Atomic_Age({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display-face",
  display: "swap",
});

// Body and UI: sturdy and readable at 13px.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans-face",
  display: "swap",
});

// Meta: timestamps, tags, counts.
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Campus Connect", template: "%s · Campus Connect" },
  description: "The campus notice board, online.",
};

// Runs before paint so the saved (or system) theme never flashes.
const themeScript = `(function(){try{var t=localStorage.getItem("cc-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-IN"
      className={`${serif.variable} ${hand.variable} ${display.variable} ${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
