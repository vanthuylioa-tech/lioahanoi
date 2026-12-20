"use client";

import type { ReactNode } from "react";
import { site } from "@/content/site";
import { track } from "@/lib/tracking";

interface Props {
  /** Vị trí nút trên trang, gửi kèm sự kiện để biết nút nào ra khách */
  placement: string;
  className?: string;
  children?: ReactNode;
}

export function CallLink({ placement, className, children }: Props) {
  return (
    <a href={`tel:${site.hotline.tel}`} className={className} onClick={() => track("click_call", { placement })}>
      {children ?? site.hotline.display}
    </a>
  );
}

export function ZaloLink({ placement, className, children }: Props) {
  return (
    <a
      href={site.zaloUrl}
      target="_blank"
      rel="noopener"
      className={className}
      onClick={() => track("click_zalo", { placement })}
    >
      {children ?? "Chat Zalo"}
    </a>
  );
}
