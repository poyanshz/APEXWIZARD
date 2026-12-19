import type { Metadata, Viewport } from "next";
import { Fragment_Mono, Schibsted_Grotesk, Syne } from "next/font/google";
import "./globals.css";
import NoctilucaClient from "@/components/NoctilucaClient";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-syne",
});

const grotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
});

const fragmentMono = Fragment_Mono({
  subsets: ["latin"],
  weight: "400",
  preload: false,
  variable: "--font-fragment",
});

export const metadata: Metadata = {
  title: "Noctiluca — a house made of moving light",
  description:
    "Six rooms in a 1912 pumping station on the Tagus, each tuned to a light the sky only makes for minutes. Lisbon. Tue–Sun 10:00–20:00.",
};

export const viewport: Viewport = {
  themeColor: "#07060B",
};

const MODE_SCRIPT = `(function(){try{var m=window.matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)').matches;document.documentElement.dataset.nlMode=m?'corridor':'flow'}catch(e){document.documentElement.dataset.nlMode='flow'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${syne.variable} ${grotesk.variable} ${fragmentMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
      <body>
        <a className="nl-skip" href="#nl-foyer">
          Skip to the foyer
        </a>
        {children}
      </body>
    </html>
  );
}
