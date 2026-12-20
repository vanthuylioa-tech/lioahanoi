"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { OPEN_EVENT, OpenAssistant } from "./open-button";
import { Robot } from "./robot";

// Khung chat chỉ tải khi khách bấm mở, không làm chậm trang
const AssistantPanel = dynamic(() => import("./assistant-panel"), { ssr: false });

/** Lời chào cạnh nút: hiện sau vài giây ở mọi trang; khách bấm tắt thì một lúc sau chào lại */
const HINT_DELAY_MS = 3000;
const HINT_AGAIN_MS = 60000;

/** Nút nổi và khung chat. Trên mobile nút nằm trên thanh đáy và luôn hiện, kể cả khi thanh đáy trượt đi. */
export function Assistant() {
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      setLoaded(true);
      setOpen(true);
      setHint(false);
      setShown(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  // Đang mở khung chat thì không chào; đóng khung chat hay tắt lời chào thì hẹn chào lại
  useEffect(() => {
    if (open || hint) return;
    const timer = window.setTimeout(() => setHint(true), shown ? HINT_AGAIN_MS : HINT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [open, hint, shown]);

  const closeHint = () => {
    setHint(false);
    setShown(true);
  };

  return (
    <>
      {hint && !open && (
        <div role="status" className="assistant-hint fixed right-3 bottom-[calc(74px+env(safe-area-inset-bottom)+66px)] z-30 flex max-w-[calc(100vw-24px)] items-center rounded-2xl rounded-br-sm border border-line bg-white shadow-float lg:right-6 lg:bottom-[calc(24px+66px)]">
          <OpenAssistant placement="hint" className="py-2.5 pr-1 pl-4 text-left text-[15px] leading-5 font-semibold text-ink">
            Bạn cần máy gì? <span className="text-action">Hỏi trợ lý AI nhé</span>
          </OpenAssistant>
          <button
            type="button"
            aria-label="Tắt lời chào"
            onClick={closeHint}
            className="mr-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      <OpenAssistant
        placement="floating"
        className="assistant-fab btn btn-primary fixed! right-3 bottom-[calc(74px+env(safe-area-inset-bottom))] z-30 h-14 rounded-full! text-[15px] shadow-float ring-2 ring-white lg:right-6 lg:bottom-6 lg:pr-5! lg:pl-2! lg:ring-0"
      >
        <Robot size={42} className="rounded-full ring-2 ring-white/70" />
        <span className="assistant-fab-label">
          Hỏi <span className="max-lg:hidden">trợ lý </span>AI
        </span>
      </OpenAssistant>
      {loaded && <AssistantPanel open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
