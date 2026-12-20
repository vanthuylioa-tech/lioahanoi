"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { OPEN_EVENT, OpenAssistant } from "./open-button";
import { Robot } from "./robot";

// Khung chat chỉ tải khi khách bấm mở, không làm chậm trang
const AssistantPanel = dynamic(() => import("./assistant-panel"), { ssr: false });

/** Nút nổi và khung chat. Trên mobile nút nằm trên thanh đáy và luôn hiện, kể cả khi thanh đáy trượt đi. */
export function Assistant() {
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      setLoaded(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  return (
    <>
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
