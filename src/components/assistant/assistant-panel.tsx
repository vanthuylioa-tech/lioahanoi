"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LeadForm } from "@/components/forms/lead-form";
import { CallLink, ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { greeting, startSuggestions } from "@/content/assistant";
import { ApiError, postJson } from "@/lib/api";
import { maskPrivate, type ChatReply } from "@/lib/assistant";
import { conditions } from "@/lib/conditions";
import { formatVnd } from "@/lib/format";
import { track } from "@/lib/tracking";
import type { ListingItem } from "@/lib/types";
import { Robot } from "./robot";

type Message = { role: "user"; text: string } | ({ role: "assistant" } & ChatReply);

const STORE_KEY = "lioa-chat";
const LINK = "self-start py-1 text-sm font-semibold text-link underline";
const hello: Message = {
  role: "assistant",
  text: greeting,
  items: [],
  links: [],
  suggestions: startSuggestions,
  source: "shop",
  askPhone: false,
  contact: false,
};

/** Giữ cuộc chat khi khách bấm sang trang máy; đóng tab là mất */
function restore(): Message[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "null");
    return Array.isArray(saved) && saved.length > 0 ? saved : [hello];
  } catch {
    return [hello];
  }
}

export default function AssistantPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [messages, setMessages] = useState<Message[]>(restore);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const question = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Trình duyệt chặn lưu thì chat vẫn chạy, chỉ không giữ được khi sang trang khác
    }
  }, [messages]);

  useEffect(() => {
    // Câu vừa hỏi nằm trên cùng để đọc câu trả lời từ đầu, không bị cuộn quá
    if (open) question.current?.scrollIntoView({ block: "start" });
  }, [messages, waiting, error, open]);

  async function ask(text: string) {
    const question = text.trim();
    if (!question || waiting) return;
    const next: Message[] = [...messages, { role: "user", text: question }];
    setMessages(next);
    setDraft("");
    setError(null);
    setWaiting(true);
    try {
      const reply = await postJson<ChatReply>("/api/chat", {
        messages: next.slice(-9).map(({ role, text }) => ({ role, text })),
        productSlug: pathname.match(/^\/san-pham\/([^/]+)/)?.[1] ?? null,
        source: (window.location.pathname + window.location.search).slice(0, 500),
      });
      setMessages([...next, { role: "assistant", ...reply }]);
      track("ask_assistant", { answered_by: reply.source });
      if (reply.savedPhone) track("submit_quote", { form_kind: "chat", phone: reply.savedPhone });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setWaiting(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(draft);
  }

  const lastQuestion = messages.findLastIndex((m) => m.role === "user");
  const asked = messages.filter((m) => m.role === "user").map((m) => maskPrivate(m.text));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Trợ lý AI LIOA"
      icon={<Robot size={40} />}
      footer={
        <form onSubmit={onSubmit} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={500}
              aria-label="Câu hỏi về ổn áp LIOA"
              placeholder="Hỏi về ổn áp LIOA…"
              autoComplete="off"
              enterKeyHint="send"
              className="field flex-1"
            />
            <button aria-label="Gửi câu hỏi" disabled={waiting || !draft.trim()} className="btn btn-primary h-[50px] px-4! disabled:opacity-50">
              <Icon name="send" size={20} />
            </button>
          </div>
          <p className="text-[11px] leading-4 text-muted">
            Muốn nhân viên liên hệ lại, bạn nhắn số điện thoại hoặc Zalo vào đây.
          </p>
        </form>
      }
    >
      <div role="log" aria-live="polite" className="flex min-h-[56dvh] flex-col gap-3">
        {messages.map((message, i) =>
          message.role === "user" ? (
            <p
              key={i}
              ref={i === lastQuestion ? question : undefined}
              className="max-w-[85%] scroll-mt-1 self-end rounded-2xl rounded-br-md bg-action px-3.5 py-2.5 text-[15px] leading-[22px] wrap-anywhere text-white"
            >
              {message.text}
            </p>
          ) : (
            <Answer key={i} reply={message} last={i === messages.length - 1} onAsk={ask} onClose={onClose} note={asked.slice(-4).join(" / ")} />
          ),
        )}
        {waiting && (
          <div className="flex items-end gap-2 self-start">
            <Robot size={28} />
            <p className="rounded-2xl rounded-bl-md bg-mist-200 px-3.5 py-2.5 text-[15px] text-muted">Đang xem…</p>
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-hot-50 p-3 text-sm font-medium text-hot-700">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

function Answer({
  reply,
  last,
  note,
  onAsk,
  onClose,
}: {
  reply: ChatReply;
  last: boolean;
  note: string;
  onAsk: (text: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2 self-start">
        <Robot size={28} />
        <div className="min-w-0 rounded-2xl rounded-bl-md bg-mist-200 px-3.5 py-2.5 text-[15px] leading-[23px] wrap-anywhere whitespace-pre-line">
          {reply.text}
          {reply.source === "ai" && <span className="mt-1.5 block text-xs text-muted">Để biết thêm thông tin chi tiết, bạn gọi cho nhân viên nhé.</span>}
        </div>
      </div>
      {reply.items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {reply.items.map((item) => (
            <MachineRow key={item.sku} item={item} onClose={onClose} />
          ))}
        </ul>
      )}
      {reply.links.map((link) =>
        // Link sang lioacu.com mở tab mới để khách không mất cuộc chat
        link.href.startsWith("http") ? (
          <a key={link.href} href={link.href} target="_blank" rel="noopener" className={LINK}>
            {link.label} ↗
          </a>
        ) : (
          <Link key={link.href} href={link.href} onClick={onClose} className={LINK}>
            {link.label}
          </Link>
        ),
      )}
      {reply.contact && (
        <div className="flex gap-2">
          <CallLink placement="assistant" className="btn btn-primary h-11 flex-1 px-2! text-sm">
            <Icon name="phone" size={17} />
            Gọi ngay
          </CallLink>
          <ZaloLink placement="assistant" className="btn btn-zalo h-11 flex-1 px-2! text-sm">
            <Icon name="chat" size={17} />
            Zalo
          </ZaloLink>
        </div>
      )}
      {last && reply.askPhone && (
        <div className="relative overflow-hidden rounded-2xl border border-line p-3.5">
          <LeadForm kind="goi-lai" submitLabel="Gọi lại cho tôi" context={note && `Từ khung chat: ${note}`} />
        </div>
      )}
      {last && reply.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {reply.suggestions.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => onAsk(text)}
              className="min-h-10 rounded-2xl border-[1.5px] border-line-strong bg-white px-3 py-2 text-left text-sm leading-5 font-semibold transition-colors hover:border-action hover:text-action-700"
            >
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MachineRow({ item, onClose }: { item: ListingItem; onClose: () => void }) {
  return (
    <li>
      <Link
        href={item.href}
        onClick={onClose}
        className="flex items-center gap-3 rounded-xl border border-line p-2 text-ink no-underline transition-colors hover:border-action"
      >
        <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-mist-200">
          {item.image && <Image src={item.image.src} alt="" fill sizes="64px" className="object-cover" />}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm leading-[19px] font-bold">{item.shortName}</span>
          <span className="text-xs text-body">{conditions[item.condition].short}</span>
          <b className="text-[15px] text-hot tabular-nums">{formatVnd(item.price)}</b>
        </span>
      </Link>
    </li>
  );
}
