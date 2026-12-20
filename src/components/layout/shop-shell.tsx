import type { ReactNode } from "react";
import { Assistant } from "@/components/assistant/assistant";
import { RevealOnScroll } from "@/components/ui/reveal-on-scroll";
import { ContactBar } from "./contact-bar";
import { Footer } from "./footer";
import { Header, type MobileHeader } from "./header";

/** Khung chung của mọi trang cửa hàng (landing và giỏ hàng có khung riêng) */
export function ShopShell({
  mobileHeader = { kind: "full" },
  bottomBar = <ContactBar />,
  children,
}: {
  mobileHeader?: MobileHeader;
  bottomBar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <Header mobile={mobileHeader} />
      {children}
      <Footer />
      {bottomBar}
      <Assistant />
      <RevealOnScroll />
    </>
  );
}
