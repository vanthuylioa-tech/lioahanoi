import { ActionForm } from "@/components/admin/action-form";
import type { QuoteStatus } from "@/lib/types";
import { db } from "@/server/repositories";
import { setQuoteStatusAction } from "../../actions";
import { cell, vnTime } from "../../format";

export const metadata = { title: "Báo giá" };

const STATUS: Record<QuoteStatus, string> = { moi: "Mới", "da-goi": "Đã gọi", chot: "Chốt đơn", bo: "Bỏ" };
const KIND = { "bao-gia": "Báo giá", "goi-lai": "Gọi lại", "thu-mua": "Thu mua", "sua-chua": "Sửa chữa" } as const;

export default async function QuotesPage() {
  const quotes = await db.admin.listQuotes(300);
  return (
    <>
      <h1 className="text-2xl font-extrabold">Yêu cầu báo giá, gọi lại, thu mua</h1>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-mist text-left text-xs text-body uppercase">
            <tr>
              <th className={cell}>Giờ · loại</th>
              <th className={cell}>Khách</th>
              <th className={cell}>Nhu cầu</th>
              <th className={cell}>Nguồn</th>
              <th className={cell}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id} className={q.status === "moi" ? "bg-volt-50/40" : ""}>
                <td className={cell}>
                  <b>{KIND[q.kind]}</b>
                  <div className="text-xs text-body">{vnTime(q.createdAt)}</div>
                </td>
                <td className={cell}>
                  <a href={`tel:${q.phone}`} className="font-bold text-link">
                    {q.phone}
                  </a>
                  {q.name && <div>{q.name}</div>}
                  {q.province && <div className="text-xs text-body">{q.province}</div>}
                </td>
                <td className={cell}>
                  {[q.phase && `${q.phase} pha`, q.capacity, q.productSku].filter(Boolean).join(" · ")}
                  {q.note && <div className="text-xs">{q.note}</div>}
                </td>
                <td className={`${cell} max-w-[220px] text-xs break-all text-body`}>{q.source}</td>
                <td className={cell}>
                  {db.admin.writable ? (
                    <ActionForm action={setQuoteStatusAction} className="flex flex-col items-start gap-2">
                      <input type="hidden" name="id" value={q.id} />
                      <select name="status" defaultValue={q.status} className="h-9 rounded-lg border border-line-strong px-2">
                        {Object.entries(STATUS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </ActionForm>
                  ) : (
                    STATUS[q.status]
                  )}
                </td>
              </tr>
            ))}
            {quotes.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-body">
                  Chưa có yêu cầu nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
