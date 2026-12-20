import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import { site } from "@/content/site";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-be-vietnam",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Ổn áp LIOA chính hãng, giá thanh lý | LIOA Cũ", template: "%s | LIOA Cũ" },
  description: site.description,
  openGraph: { siteName: site.name, locale: "vi_VN", type: "website" },
};

export const viewport: Viewport = { themeColor: "#c9332f" };

// Bản build production mặc định dùng container của lioacu.com; đặt NEXT_PUBLIC_GTM_ID="" để tắt
const gtmId = process.env.NEXT_PUBLIC_GTM_ID ?? (process.env.NODE_ENV === "production" ? "GTM-T4JJR73" : undefined);

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body>
        {children}
        {gtmId && (
          <>
            <Script id="gtm" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});`}
            </Script>
            <Script src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`} strategy="afterInteractive" />
          </>
        )}
      </body>
    </html>
  );
}
