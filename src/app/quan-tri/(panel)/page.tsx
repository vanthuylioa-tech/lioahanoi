import { ActionForm } from "@/components/admin/action-form";
import { site } from "@/content/site";
import { formatVnd } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { db } from "@/server/repositories";
import { setOrderStatusAction } from "../actions";
import { cell, vnTime } from "../format";

export const metadata = { title: "Đơn hàng" };

const STATUS: Record<OrderStatus, string> = {
  moi: "Mới",
  "da-xac-nhan": "Đã xác nhận",
  "dang-giao": "Đang giao",
  "hoan-tat": "Hoàn tất",
  "da-huy": "Đã huỷ",
};
const STORES = Object.fromEntries(site.stores.map((s) => [s.id, s.name]));

export default async function OrdersPage() {
  const orders = await db.admin.listOrders(300);
  const fresh = orders.filter((o) => o.status === "moi").length;
  return (
    <>
      <h1 className="text-2xl font-extrabold">
        Đơn hàng <span className="text-base font-semibold text-body">· {fresh} đơn mới</span>
      </h1>
      <p className="text-sm text-body">Huỷ đơn thì máy trong đơn được cộng lại vào tồn kho. Đơn đã huỷ không mở lại được.</p>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-mist text-left text-xs text-body uppercase">
            <tr>
              <th className={cell}>Mã · giờ</th>
              <th className={cell}>Khách</th>
              <th className={cell}>Máy</th>
              <th className={cell}>Tổng</th>
              <th className={cell}>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.code} className={o.status === "moi" ? "bg-volt-50/40" : ""}>
                <td className={cell}>
                  <b className="font-mono">{o.code}</b>
                  <div className="text-xs text-body">{vnTime(o.createdAt)}</div>
                </td>
                <td className={cell}>
                  <b>{o.customer.name}</b>
                  <div>
                    <a href={`tel:${o.customer.phone}`} className="text-link">
                      {o.customer.phone}
                    </a>
                  </div>
                  <div className="text-xs text-body">
                    {o.fulfilment.method === "pickup"
                      ? `Nhận tại ${STORES[o.fulfilment.storeId ?? ""] ?? o.fulfilment.storeId}`
                      : `${o.customer.address}, ${o.customer.province}`}
                  </div>
                  {o.customer.note && <div className="text-xs">Ghi chú: {o.customer.note}</div>}
                  {o.invoice && (
                    <div className="text-xs">
                      Hoá đơn: {o.invoice.companyName} · MST {o.invoice.taxCode}
                    </div>
                  )}
                </td>
                <td className={cell}>
                  {o.lines.map((l) => (
                    <div key={l.sku}>
                      {l.qty} × {l.name} <span className="text-xs text-body">({l.sku})</span>
                    </div>
                  ))}
                </td>
                <td className={`${cell} whitespace-nowrap`}>
                  <b>{formatVnd(o.total)}</b>
                  <div className="text-xs text-body">{o.payment === "bank" ? "Chuyển khoản" : "Tiền mặt"}</div>
                  {o.discount > 0 && <div className="text-xs text-body">Giảm {formatVnd(o.discount)} ({o.coupon})</div>}
                </td>
                <td className={cell}>
                  {o.status === "da-huy" || !db.admin.writable ? (
                    STATUS[o.status]
                  ) : (
                    <ActionForm action={setOrderStatusAction} className="flex flex-col items-start gap-2">
                      <input type="hidden" name="code" value={o.code} />
                      <select name="status" defaultValue={o.status} className="h-9 rounded-lg border border-line-strong px-2">
                        {Object.entries(STATUS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </ActionForm>
                  )}
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-body">
                  Chưa có đơn nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
