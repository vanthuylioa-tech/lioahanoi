"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { capacityOptions as defaultCapacities, provinceOptions } from "@/content/options";
import { site } from "@/content/site";
import { ApiError, postJson } from "@/lib/api";
import { track } from "@/lib/tracking";
import type { QuoteRequest } from "@/lib/types";

type Field = "name" | "capacity" | "province" | "product" | "note";

export interface LeadFormProps {
  kind: QuoteRequest["kind"];
  /** Ô số điện thoại luôn có và là ô bắt buộc duy nhất */
  fields?: Field[];
  submitLabel: string;
  capacityOptions?: string[];
  products?: { sku: string; label: string }[];
  notePlaceholder?: string;
  submitClassName?: string;
  className?: string;
  /** Ghi chú gửi kèm mà khách không phải gõ, ví dụ câu đã hỏi trong khung chat */
  context?: string;
}

export function LeadForm({
  kind,
  fields = [],
  submitLabel,
  capacityOptions = defaultCapacities,
  products = [],
  notePlaceholder,
  submitClassName = "btn-primary",
  className = "grid gap-3",
  context,
}: LeadFormProps) {
  const id = useId();
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [productSku, setProductSku] = useState("");
  const has = (field: Field) => fields.includes(field);

  // Nút "Giữ máy này" trên landing chọn sẵn máy rồi cuộn tới form
  useEffect(() => {
    const onHold = (event: Event) => setProductSku((event as CustomEvent<string>).detail);
    window.addEventListener("lioa:hold-product", onHold);
    return () => window.removeEventListener("lioa:hold-product", onHold);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setStatus("sending");
    setError(null);
    setPhoneError(null);
    try {
      await postJson("/api/quotes", {
        ...(context && { note: context.slice(0, 1000) }),
        ...data,
        kind,
        source: (window.location.pathname + window.location.search).slice(0, 500),
      });
      setStatus("sent");
      // Bẫy bot có dữ liệu thì máy chủ bỏ qua, không tính là chuyển đổi
      if (!data.contact_ref) track("submit_quote", { form_kind: kind, phone: data.phone });
    } catch (e) {
      setStatus("idle");
      if (e instanceof ApiError && e.fieldErrors.phone) setPhoneError(e.fieldErrors.phone);
      else setError(e instanceof ApiError ? e.message : "Có lỗi xảy ra. Vui lòng gọi hotline.");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-1.5 rounded-xl bg-success-50 p-5 text-success-800">
        <b className="text-lg">Đã nhận yêu cầu</b>
        <span className="text-[15px] leading-6">
          Nhân viên sẽ gọi lại cho bạn. Cần gấp, hãy gọi {site.hotline.display}.
        </span>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={className} noValidate>
      {has("name") && (
        <label className="field-label">
          Họ tên
          <input name="name" autoComplete="name" maxLength={100} className="field" />
        </label>
      )}
      <label className="field-label">
        <span>
          Số điện thoại <span aria-hidden="true">*</span>
        </span>
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          placeholder="09xx xxx xxx"
          aria-invalid={!!phoneError}
          aria-describedby={phoneError ? `${id}-phone` : undefined}
          className="field"
        />
        {phoneError && (
          <span id={`${id}-phone`} role="alert" className="rounded-md bg-action-100 px-2 py-1 font-medium text-action-700">
            {phoneError}
          </span>
        )}
      </label>
      {has("capacity") && (
        <label className="field-label">
          Công suất cần
          <select name="capacity" defaultValue="" className="field">
            <option value="">Chọn công suất</option>
            {capacityOptions.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      )}
      {has("province") && (
        <label className="field-label">
          Tỉnh / thành
          <select name="province" defaultValue="" className="field">
            <option value="">Chọn tỉnh / thành</option>
            {provinceOptions.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      )}
      {has("product") && productSku && (
        <label className="field-label">
          Máy muốn giữ
          <select
            name="productSku"
            value={productSku}
            onChange={(e) => setProductSku(e.target.value)}
            className="field"
          >
            <option value="">Không giữ máy</option>
            {products.map((p) => (
              <option key={p.sku} value={p.sku}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {has("note") && (
        <label className="field-label">
          Ghi chú
          <textarea
            name="note"
            rows={3}
            maxLength={1000}
            placeholder={notePlaceholder}
            className="field h-auto! py-3"
          />
        </label>
      )}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input name="contact_ref" tabIndex={-1} autoComplete="off" />
      </div>
      <button
        disabled={status === "sending"}
        className={`btn h-[52px] self-end text-base disabled:opacity-60 ${submitClassName}`}
      >
        {status === "sending" ? "Đang gửi…" : submitLabel}
      </button>
      {error && (
        <p role="alert" className="rounded-lg bg-action-100 p-3 text-sm font-medium text-action-700 sm:col-span-full">
          {error}
        </p>
      )}
      <p className="text-xs leading-[18px] opacity-80 sm:col-span-full">
        Số điện thoại chỉ dùng để gọi lại tư vấn.{" "}
        <Link href="/chinh-sach/bao-mat" className="underline">
          Chính sách bảo mật
        </Link>
      </p>
    </form>
  );
}
