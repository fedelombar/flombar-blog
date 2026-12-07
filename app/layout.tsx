import "./globals.css";

import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import { themeEffect } from "./theme-effect";
import { Analytics } from "./analytics";
import { Header } from "./header";
import { Footer } from "./footer";
import { doge } from "./doge";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  adjustFontFallback: false,
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata = {
  title: "Federico Lombardozzi's blog",
  description:
    "Federico Lombardozzi is a software engineer.",
  openGraph: {
    title: "Federico Lombardozzi's blog",
    description:
      "Federico Lombardozzi is a software engineer.",
    url: "https://lombar.io",
    siteName: "Federico Lombardozzi blog",
  },
  twitter: {
    card: "summary_large_image",
    site: "@lombarrr",
    creator: "@lombarrr",
  },
  metadataBase: new URL("https://lombar.io"),
};

export const viewport = {
  themeColor: "transparent",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${mono.variable} font-sans antialiased`}
      suppressHydrationWarning={true}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(${themeEffect.toString()})();(${doge.toString()})();`,
          }}
        />
      </head>

      <body className="bg-paper text-ink">
        <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col px-5 md:px-10">
          <Header />
          <main className="grow">{children}</main>
          <Footer />
        </div>
        <Analytics />
      </body>
    </html>
  );
}
