import type { Metadata, Viewport } from "next";
import { Fragment_Mono, Syne, Vazirmatn } from "next/font/google";
import "./globals.css";
import NoctilucaClient from "@/components/NoctilucaClient";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-syne",
});

const vazir = Vazirmatn({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-vazir",
});

const fragmentMono = Fragment_Mono({
  subsets: ["latin"],
  weight: "400",
  preload: false,
  variable: "--font-fragment",
});

export const metadata: Metadata = {
  title: "APEX INT. — کارت ویزیت NFC و تبلیغات دیجیتال در شیراز",
  description:
    "کارت ویزیت NFC، تبلیغات دیجیتال، ساخت سایت و فروشگاه، لندینگ پیج، QR کد اختصاصی، اپلیکیشن، ایجنت‌های هوشمند و ویزاکارت در شیراز. مجتمع خلیج فارس، برج تجاری ۲.",
  openGraph: {
    title: "APEX INT. — کارت ویزیت NFC و تبلیغات دیجیتال در شیراز",
    description:
      "کارت ویزیت NFC، سایت و فروشگاه، ویزاکارت ارزی و کمپین تخفیف — مجتمع خلیج فارس، شیراز.",
    images: ["https://poyanshz.github.io/APEXWIZARD/apex/og.jpg"],
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07060B",
};

const MODE_SCRIPT = `(function(){try{var m=window.matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)').matches;document.documentElement.dataset.nlMode=m?'corridor':'flow'}catch(e){document.documentElement.dataset.nlMode='flow'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${syne.variable} ${vazir.variable} ${fragmentMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
      <body>
        <a className="nl-skip" href="#nl-foyer">
          پرش به ورودی
        </a>
        {children}
      </body>
    </html>
  );
}
