import Link from "next/link";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { site } from "@/content/site";
import { BottomBar } from "./bottom-bar";

/**
 * Thanh đáy mobile: Gọi (nút chính, có số hotline) / Zalo / Báo giá, tự ẩn khi kéo xuống.
 * Nút trợ lý AI nổi ngay phía trên (components/assistant/assistant.tsx).
 */
export function ContactBar({ quoteHref = "/bao-gia" }: { quoteHref?: string }) {
  return (
    <BottomBar autoHide>
      <div className="mx-auto flex max-w-md items-center gap-2">
        <CallLink placement="bottom_bar" className="btn btn-primary h-12 flex-[1.7] gap-2.5 px-3!">
          <Icon name="phone" size={20} className="ring-phone shrink-0" />
          <span className="flex flex-col items-start">
            <span className="text-[15px] leading-5">Gọi ngay</span>
            <span className="text-xs leading-4 font-semibold text-white/85 tabular-nums">{site.hotline.display}</span>
          </span>
        </CallLink>
        <ZaloLink placement="bottom_bar" className="btn btn-zalo h-12 flex-1 gap-1.5 px-2! text-[15px]">
          <Icon name="chat" size={19} className="shrink-0" />
          Zalo
        </ZaloLink>
        <Link
          href={quoteHref}
          className="btn h-12 w-15 shrink-0 flex-col gap-0.5 border-[1.5px] border-line-strong bg-white px-0! text-[11px] leading-4 text-ink"
        >
          <Icon name="tag" size={19} className="shrink-0" />
          Báo giá
        </Link>
      </div>
    </BottomBar>
  );
}
