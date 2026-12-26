import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import { isHanoiSite, site } from "@/content/site";
import { WebMcpTools } from "@/components/webmcp-tools";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-be-vietnam",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: isHanoiSite
      ? `Ổn áp LIOA tại Hà Nội, hàng mới 100% | ${site.name}`
      : `Ổn áp LIOA chính hãng, hàng mới 100% | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: { siteName: site.name, locale: "vi_VN", type: "website" },
};

export const viewport: Viewport = { themeColor: "#1b54a8" };

// Chỉ tải GTM khi đặt NEXT_PUBLIC_GTM_ID (container riêng của web này, không dùng chung với lioacu.com)
const gtmId = process.env.NEXT_PUBLIC_GTM_ID || undefined;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body>
        {children}
        <WebMcpTools />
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
