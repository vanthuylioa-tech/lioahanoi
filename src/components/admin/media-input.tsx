"use client";

import { useState } from "react";
import { UploadButton } from "./upload-button";

const field = "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm";

/** Ô một đường dẫn file (GLB, USDZ, ảnh banner…) kèm nút tải lên */
export function MediaInput({
  name,
  defaultValue,
  kind,
  placeholder,
}: {
  name: string;
  defaultValue?: string | null;
  kind: "image" | "model" | "video";
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <span className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <input name={name} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className={field} />
      <UploadButton kind={kind} onUploaded={(url) => setValue(url)} />
    </span>
  );
}

/** Ô nhiều dòng, mỗi file tải lên thêm một dòng ("url | mô tả" với ảnh) */
export function MediaLines({
  name,
  defaultValue,
  kind,
  withAlt = false,
  rows = 4,
  hint,
}: {
  name: string;
  defaultValue: string;
  kind: "image" | "model" | "video";
  withAlt?: boolean;
  rows?: number;
  hint?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <span className="flex flex-col gap-2">
      <textarea name={name} rows={rows} value={value} onChange={(e) => setValue(e.target.value)} className={`${field} font-mono text-xs`} />
      <span className="flex flex-wrap items-center gap-3">
        <UploadButton
          kind={kind}
          onUploaded={(url) => setValue((v) => `${v.trim() ? `${v.trimEnd()}\n` : ""}${withAlt ? `${url} | ` : url}`)}
        />
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </span>
    </span>
  );
}
