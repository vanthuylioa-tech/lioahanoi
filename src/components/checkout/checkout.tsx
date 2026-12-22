"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { BottomBar } from "@/components/layout/bottom-bar";
import { QtyStepper } from "@/components/product/buy-box";
import { ConditionBadge } from "@/components/product/condition-badge";
import { ProductPhoto } from "@/components/product/product-photo";
import { CallLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import { provinceOptions } from "@/content/options";
import { shippingText, site, storeAddress, vatText } from "@/content/site";
import { ApiError, postJson } from "@/lib/api";
import { cart, useCart } from "@/lib/cart-store";
import { conditions } from "@/lib/conditions";
import { formatVnd } from "@/lib/format";
import { track } from "@/lib/tracking";
import type { Order, PricedCart } from "@/lib/types";

interface Confirmation {
  code: string;
  total: number;
  payment: Order["payment"];
}

const FORM_ID = "checkout-form";

/** Máy vừa hết hoặc còn ít hơn số khách chọn: bỏ khỏi giỏ, trả câu báo cho khách. Giỏ không đổi thì trả null. */
function syncCart(result: PricedCart) {
  if (!result.unavailable.length && !result.adjusted.length) return null;
  cart.replace(result.lines.map(({ sku, qty }) => ({ sku, qty })));
  return result.unavailable.length
    ? "Một số máy không còn bán nên đã bỏ khỏi giỏ."
    : "Số lượng đã giảm theo số máy còn trong kho.";
}

export function Checkout() {
  const items = useCart();
  const [priced, setPriced] = useState<PricedCart | null>(null);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [payment, setPayment] = useState<Order["payment"]>("cod");
  const [invoice, setInvoice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!items || items.length === 0) return;
    const controller = new AbortController();
    // Bật cờ "đang tính giá" cho đúng lần gọi API này; tắt lại khi có kết quả
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    postJson<PricedCart>("/api/cart", { items, coupon }, controller.signal)
      .then((result) => {
        setPriced(result);
        setError(null);
        setLoading(false);
        const changed = syncCart(result);
        if (changed) setNotice(changed);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setLoading(false);
        setError(e instanceof ApiError ? e.message : "Không tải được giỏ hàng.");
      });
    return () => controller.abort();
  }, [items, coupon, attempt]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items || !priced) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setSending(true);
    setError(null);
    setFieldErrors({});
    try {
      const result = await postJson<Confirmation>("/api/orders", {
        items,
        coupon,
        expectedTotal: priced.total,
        name: data.name,
        phone: data.phone,
        address: data.address,
        province: method === "pickup" ? "Hà Nội" : data.province,
        note: data.note,
        method,
        storeId: method === "pickup" ? data.storeId : null,
        payment,
        invoice: invoice ? { companyName: data.companyName, taxCode: data.taxCode } : null,
      });
      track("purchase", {
        phone: data.phone,
        ecommerce: {
          transaction_id: result.code,
          currency: "VND",
          value: result.total,
          items: priced.lines.map((l) => ({
            item_id: l.sku,
            item_name: l.name,
            item_variant: conditions[l.condition].short,
            price: l.unitPrice,
            quantity: l.qty,
          })),
        },
      });
      setConfirmation(result);
      cart.clear();
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErrors(e.fieldErrors);
        if (e.status === 409) {
          const fresh = e.payload.cart as PricedCart;
          setPriced(fresh);
          // Phải sửa cả giỏ đã lưu, không thì bấm đặt lại vẫn gửi máy đã hết và bị từ chối mãi
          const changed = syncCart(fresh);
          if (changed) {
            setNotice(`${changed} Xem lại giỏ rồi bấm Đặt hàng lần nữa.`);
            window.scrollTo({ top: 0 });
          }
        }
        const first = Object.keys(e.fieldErrors)[0]?.split(".").at(-1);
        const input = first && form.elements.namedItem(first);
        if (input instanceof HTMLElement) input.focus();
      } else {
        setError("Có lỗi xảy ra. Vui lòng gọi hotline để đặt hàng.");
      }
    } finally {
      setSending(false);
    }
  }

  if (confirmation) return <Confirmed confirmation={confirmation} />;
  if (items?.length === 0) return <EmptyCart notice={notice} />;

  const lines = priced?.lines ?? [];
  const busy = sending || loading || !priced;
  const card = "flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 lg:p-6";

  return (
    <>
      <Progress step={1} />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_400px] lg:gap-8">
        <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <section className={card} aria-busy={loading}>
            <h1 className="text-xl font-bold lg:text-2xl">Giỏ hàng</h1>
            {notice && <p role="status" className="rounded-lg bg-volt-50 p-3 text-sm text-volt-800">{notice}</p>}
            {!priced && !error && <p className="text-body">Đang tải giỏ hàng…</p>}
            {!priced && error && (
              <div className="flex flex-col items-start gap-3">
                <p role="alert" className="text-action-700">{error}</p>
                <button type="button" onClick={() => setAttempt(attempt + 1)} className="btn h-11 btn-outline">
                  Thử lại
                </button>
              </div>
            )}
            <ul>
              {lines.map((line) => (
                <li key={line.sku} className="flex gap-3 border-b border-line py-4 first:pt-0 last:border-0 last:pb-0 lg:gap-4">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl lg:size-24">
                    <ProductPhoto image={line.image} sizes="96px" showLabel={false} />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                    <Link href={line.href} className="text-[15px] leading-[21px] font-bold no-underline lg:text-base">
                      {line.name}
                    </Link>
                    <ConditionBadge condition={line.condition} />
                    <div className="mt-1 flex w-full flex-wrap items-center justify-between gap-2">
                      <QtyStepper
                        allowZero
                        label={line.name}
                        value={line.qty}
                        max={line.maxQty}
                        onChange={(qty) => {
                          setNotice(null);
                          cart.setQty(line.sku, qty);
                        }}
                      />
                      <b className="text-lg font-extrabold tabular-nums">{formatVnd(line.lineTotal)}</b>
                    </div>
                    <button type="button" onClick={() => cart.setQty(line.sku, 0)} className="min-h-8 text-[13px] text-body underline">
                      Xoá
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold lg:text-xl">Nhận hàng</h2>
            <div className="grid gap-2.5 md:grid-cols-2">
              <Choice name="method" checked={method === "delivery"} onSelect={() => setMethod("delivery")} title="Giao & lắp tận nơi" text={shippingText} />
              <Choice name="method" checked={method === "pickup"} onSelect={() => setMethod("pickup")} title="Nhận tại cửa hàng" text="Xem máy chạy tải rồi mới lấy" />
            </div>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Họ tên" name="name" error={fieldErrors.name} required autoComplete="name" />
              <Field label="Số điện thoại" name="phone" error={fieldErrors.phone} required type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" />
              {method === "delivery" ? (
                <>
                  <Field label="Địa chỉ lắp đặt" name="address" error={fieldErrors.address} required autoComplete="street-address" />
                  <Select label="Tỉnh / thành" name="province" error={fieldErrors.province}>
                    <option value="">Chọn tỉnh / thành</option>
                    {provinceOptions.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </Select>
                </>
              ) : (
                <div className="md:col-span-2">
                  <Select label="Cửa hàng" name="storeId" error={fieldErrors.storeId}>
                    {site.stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} – {storeAddress(s)}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <label className="field-label md:col-span-2">
                Ghi chú
                <textarea name="note" rows={2} maxLength={500} placeholder="Giờ nhận hàng, tầng mấy, có thang máy không…" className="field h-auto! py-3" />
              </label>
            </div>
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold lg:text-xl">Thanh toán</h2>
            <div className="grid gap-2.5 md:grid-cols-2">
              <Choice name="payment" checked={payment === "cod"} onSelect={() => setPayment("cod")} title="Tiền mặt khi nhận hàng" text="Kiểm tra máy rồi mới trả tiền" />
              <Choice
                name="payment"
                checked={payment === "bank"}
                onSelect={() => setPayment("bank")}
                title="Chuyển khoản"
                text={site.bank ? "Hiện mã VietQR sau khi đặt" : "Nhân viên gửi số tài khoản khi gọi xác nhận"}
              />
            </div>
            <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
              <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} className="size-5 accent-action" />
              Xuất hoá đơn VAT cho công ty
            </label>
            {invoice && (
              <div className="grid gap-3.5 md:grid-cols-2">
                <Field label="Tên công ty" name="companyName" error={fieldErrors["invoice.companyName"]} required autoComplete="organization" />
                <Field label="Mã số thuế" name="taxCode" error={fieldErrors["invoice.taxCode"]} required inputMode="numeric" />
              </div>
            )}
          </section>
        </form>

        <aside aria-label="Tóm tắt đơn hàng" className={`${card} lg:sticky lg:top-6`}>
          <h2 className="text-lg font-bold lg:text-xl">Đơn hàng</h2>
          <CouponForm applied={priced?.coupon ?? null} tried={coupon} loading={loading} onApply={setCoupon} />
          <dl className="flex flex-col gap-2.5 text-[15px]">
            <Row label="Tạm tính" value={priced ? formatVnd(priced.subtotal) : "…"} />
            {!!priced?.discount && <Row label="Giảm giá" value={`−${formatVnd(priced.discount)}`} />}
            <Row label="Giao hàng" value={method === "pickup" ? "Không có" : site.freeShipping ? "Miễn phí" : "Báo khi xác nhận"} />
            <div className="flex items-baseline justify-between border-t border-line pt-3.5">
              <dt className="font-bold">Tổng cộng</dt>
              <dd className="text-[26px] font-extrabold text-action tabular-nums">{priced ? formatVnd(priced.total) : "…"}</dd>
            </div>
          </dl>
          <p className="-mt-2 text-[13px] text-body">{vatText}</p>
          {priced && error && (
            <p role="alert" className="rounded-lg bg-action-100 p-3 text-sm font-medium text-action-700">{error}</p>
          )}
          <button form={FORM_ID} disabled={busy} className="btn sheen h-14 btn-primary text-lg disabled:opacity-60 max-lg:hidden">
            {sending ? "Đang gửi…" : "Đặt hàng"}
          </button>
          <p className="text-[13px] leading-5 text-body">
            Nhân viên gọi xác nhận trước khi giao. Có thể huỷ miễn phí trước khi giao.
          </p>
        </aside>
      </div>

      <BottomBar>
        <div className="flex items-center justify-between gap-3">
          <span className="flex flex-col">
            <span className="text-xs text-body">Tổng cộng{!site.priceIncludesVat && " (chưa VAT)"}</span>
            <b className="text-xl font-extrabold text-action tabular-nums">{priced ? formatVnd(priced.total) : "…"}</b>
          </span>
          <button form={FORM_ID} disabled={busy} className="btn h-11 flex-1 btn-primary text-base disabled:opacity-60 md:max-w-[320px]">
            {sending ? "Đang gửi…" : "Đặt hàng"}
          </button>
        </div>
      </BottomBar>
    </>
  );
}

function Progress({ step }: { step: 1 | 2 }) {
  return (
    <ol aria-label="Các bước đặt hàng" className="flex items-center justify-center gap-2 text-xs font-semibold md:gap-4 md:text-sm">
      {["Giỏ hàng", "Thông tin nhận hàng", "Xác nhận"].map((label, i) => (
        <li key={label} aria-current={i === step ? "step" : undefined} className={`flex items-center gap-1.5 md:gap-2 ${i > step ? "text-muted" : ""}`}>
          <span className={`flex size-7 items-center justify-center rounded-full ${i < step ? "bg-success text-white" : i === step ? "bg-action text-white" : "bg-line"}`}>
            {i < step ? <Icon name="check" size={16} strokeWidth={3} /> : i + 1}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}

function CouponForm({ applied, tried, loading, onApply }: { applied: string | null; tried: string | null; loading: boolean; onApply: (code: string | null) => void }) {
  const [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply(code.trim().toUpperCase() || null);
      }}
      className="flex flex-col gap-1.5"
    >
      <div className="flex gap-2">
        <input aria-label="Mã giảm giá" placeholder="Mã giảm giá" value={code} maxLength={32} onChange={(e) => setCode(e.target.value)} className="field h-12!" />
        <button className="btn h-12 shrink-0 btn-outline px-4! text-sm">Áp dụng</button>
      </div>
      <span role="status" className="text-[13px]">
        {applied && <span className="text-success">Đã áp dụng mã {applied}</span>}
        {!applied && tried && !loading && <span className="text-action-700">Mã {tried} không hợp lệ hoặc đã hết hạn</span>}
      </span>
    </form>
  );
}

function Confirmed({ confirmation: { code, total, payment } }: { confirmation: Confirmation }) {
  const bank = payment === "bank" ? site.bank : null;
  const qr =
    bank &&
    `https://img.vietqr.io/image/${bank.bankId}-${bank.accountNo}-compact2.png?${new URLSearchParams({
      amount: String(total),
      addInfo: code,
      accountName: bank.accountName,
    })}`;
  return (
    <>
      <Progress step={2} />
      <section role="status" className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 rounded-[20px] border border-line bg-white p-6 text-center lg:p-10">
        <span className="pop flex size-20 items-center justify-center rounded-full bg-success-50 text-success">
          <Icon name="check" size={34} strokeWidth={3} />
        </span>
        <h1 className="text-2xl font-extrabold">Đã nhận đơn hàng</h1>
        <p className="text-[15px] leading-6 text-body">
          Mã đơn <b className="text-lg text-ink">{code}</b>
          <br />
          Tổng cộng <b className="text-ink">{formatVnd(total)}</b>
          <br />
          <span className="text-[13px]">{vatText}</span>
        </p>
        <p className="text-[15px] leading-6 text-body">Nhân viên sẽ gọi xác nhận trước khi giao.</p>
        {bank && qr && (
          <div className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh QR sinh động theo đơn, không cần tối ưu */}
            <img src={qr} alt={`Mã VietQR chuyển ${formatVnd(total)}, nội dung ${code}`} width={280} height={330} />
            <span className="text-sm text-body">
              {bank.bankName} · {bank.accountNo} · {bank.accountName}
            </span>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2.5">
          <CallLink placement="order_confirmed" className="btn h-12 btn-primary">Gọi {site.hotline.display}</CallLink>
          <Link href="/" className="btn h-12 btn-outline">Về trang chủ</Link>
        </div>
      </section>
    </>
  );
}

function EmptyCart({ notice }: { notice: string | null }) {
  return (
    <section className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 rounded-[24px] border border-line bg-white p-8 text-center shadow-card lg:p-12">
      <span className="hero-float flex size-28 items-center justify-center rounded-full bg-action-50 text-action">
        <Icon name="cart" size={52} strokeWidth={1.6} />
      </span>
      <h1 className="text-2xl font-extrabold">Giỏ hàng đang trống</h1>
      {notice && <p className="text-[15px] text-body">{notice}</p>}
      <Link href="/on-ap-lioa-1-pha" className="btn h-12 btn-primary">Xem ổn áp 1 pha</Link>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-body">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function Choice({ name, checked, onSelect, title, text }: { name: string; checked: boolean; onSelect: () => void; title: string; text: string }) {
  return (
    <label className="flex min-h-16 items-center gap-3 rounded-[14px] border-[1.5px] border-line-strong p-3.5 has-checked:border-action has-checked:shadow-[inset_0_0_0_1px_var(--color-action)]">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="size-5 shrink-0 accent-action" />
      <span className="flex flex-col">
        <b className="text-[15px]">{title}</b>
        <span className="text-[13px] leading-5 text-body">{text}</span>
      </span>
    </label>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? <span id={id} className="font-medium text-action-700">{error}</span> : null;
}

function Field({ label, name, error, required, ...props }: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field-label">
      <span>
        {label} {required && <span className="text-action">*</span>}
      </span>
      <input name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} className="field" {...props} />
      <FieldError id={`${name}-error`} error={error} />
    </label>
  );
}

function Select({ label, name, error, children }: { label: string; name: string; error?: string; children: ReactNode }) {
  return (
    <label className="field-label">
      <span>
        {label} <span className="text-action">*</span>
      </span>
      <select name={name} required aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} className="field">
        {children}
      </select>
      <FieldError id={`${name}-error`} error={error} />
    </label>
  );
}
