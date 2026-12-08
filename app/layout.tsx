import "./globals.css";

import { Inter, JetBrains_Mono } from "next/font/google";
import { themeEffect } from "./theme-effect";
import { Analytics } from "./analytics";
import { Header } from "./header";
import { Footer } from "./footer";
import { doge } from "./doge";

const inter = Inter({ subsets: ["latin"] });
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
      className={`${inter.className} ${mono.variable} antialiased`}
      suppressHydrationWarning={true}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(${themeEffect.toString()})();(${doge.toString()})();`,
          }}
        />
      </head>

      <body className="dark:text-gray-100 max-w-2xl m-auto min-h-screen flex flex-col">
        <main className="p-6 pt-3 md:pt-6 grow">
          <Header />
          {children}
        </main>

        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
