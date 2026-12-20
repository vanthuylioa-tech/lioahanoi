import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import type { InboxStatus } from "@/lib/types";
import { db } from "@/server/repositories";
import { inboxChatId, telegramStatus, webhookUrl } from "@/server/telegram";
import { connectTelegramAction, setInboxStatusAction } from "../../actions";
import { card, cell, vnTime } from "../../format";

export const metadata = { title: "Nhóm viết bài" };

const STATUS: Record<InboxStatus, string> = { moi: "Chờ viết", "da-viet": "Đã viết", bo: "Bỏ qua" };

export default async function TelegramInboxPage() {
  const [status, posts] = await Promise.all([telegramStatus(), db.inbox.list(undefined, 200)]);
  const hooked = status.webhook?.url === webhookUrl();
  const waiting = posts.filter((p) => p.status === "moi").length;
  const problems = [
    status.error,
    !inboxChatId() && "Chưa đặt TELEGRAM_INBOX_CHAT_ID: gõ /chatid trong nhóm viết bài để lấy số.",
    status.bot &&
      !status.bot.readsAllGroupMessages &&
      "Bot chỉ thấy tin nhắn nhắc tới nó. Đặt bot làm quản trị viên nhóm viết bài (hoặc @BotFather → /setprivacy → Disable) để bot thấy mọi tin.",
    status.bot && !hooked && "Bot chưa nối với web: bấm nút bên dưới.",
    status.webhook?.lastError && `Lỗi gần nhất Telegram báo: ${status.webhook.lastError}`,
  ].filter(Boolean);

  return (
    <>
      <h1 className="text-2xl font-extrabold">
        Nhóm Telegram viết bài <span className="text-base font-semibold text-body">· {waiting} máy chờ viết</span>
      </h1>
      <section className={card}>
        <p className="text-sm text-body">
          Kỹ thuật viên đăng máy vào nhóm: gửi nhiều ảnh một lần kèm chú thích (model, công suất, tình trạng, giá).
          Muốn bổ sung cho máy đã đăng thì trả lời (reply) vào tin đó. Web lưu ảnh lại, rồi Claude lấy về viết bài và
          thêm sản phẩm ở dạng ẩn để bạn duyệt.
        </p>
        <p className="text-sm">
          Bot: {status.bot ? <b>@{status.bot.username}</b> : "chưa có"} · Nối với web:{" "}
          <b className={hooked ? "text-success" : "text-action"}>{hooked ? "đã nối" : "chưa"}</b>
          {status.webhook && status.webhook.pending > 0 && ` · ${status.webhook.pending} tin đang chờ`}
        </p>
        {problems.length > 0 && (
          <ul className="list-disc rounded-xl bg-volt-50 py-3 pr-4 pl-8 text-sm text-volt-800">
            {problems.map((p) => (
              <li key={String(p)}>{p}</li>
            ))}
          </ul>
        )}
        {status.bot && (
          <ActionForm action={connectTelegramAction} submitLabel={hooked ? "Nối lại bot" : "Nối bot với web"} />
        )}
      </section>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-mist text-left text-xs text-body uppercase">
            <tr>
              <th className={cell}>#</th>
              <th className={cell}>Người đăng</th>
              <th className={cell}>Ảnh, video</th>
              <th className={cell}>Ghi chú</th>
              <th className={cell}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => {
              const media = p.items.flatMap((i) => (i.media ? [i.media] : []));
              const text = p.items
                .map((i) => i.text)
                .filter(Boolean)
                .join("\n");
              return (
                <tr key={p.id} className={p.status === "moi" ? "bg-volt-50/40" : ""}>
                  <td className={cell}>
                    <b>{p.id}</b>
                  </td>
                  <td className={cell}>
                    {p.authorName}
                    <div className="text-xs text-body">{vnTime(p.createdAt)}</div>
                  </td>
                  <td className={cell}>
                    <div className="flex max-w-[320px] flex-wrap gap-1.5">
                      {media.map((m) =>
                        m.kind === "image" ? (
                          <a key={m.src} href={m.src} target="_blank">
                            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tải lên, không qua next/image */}
                            <img src={m.src} alt="" className="size-14 rounded-lg bg-mist object-cover" />
                          </a>
                        ) : (
                          <a key={m.src} href={m.src} target="_blank" className="grid size-14 place-items-center rounded-lg bg-coal text-white">
                            ▶
                          </a>
                        ),
                      )}
                    </div>
                  </td>
                  <td className={`${cell} max-w-[360px] whitespace-pre-line`}>{text}</td>
                  <td className={cell}>
                    {p.productSlug && (
                      <Link href={`/quan-tri/san-pham/${p.productSlug}`} className="mb-2 block font-semibold text-link">
                        Xem bài →
                      </Link>
                    )}
                    {db.admin.writable ? (
                      <ActionForm action={setInboxStatusAction} className="flex flex-col items-start gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <select name="status" defaultValue={p.status} className="h-9 rounded-lg border border-line-strong px-2">
                          {Object.entries(STATUS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </ActionForm>
                    ) : (
                      STATUS[p.status]
                    )}
                  </td>
                </tr>
              );
            })}
            {posts.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-body">
                  Chưa có máy nào được đăng trong nhóm.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
