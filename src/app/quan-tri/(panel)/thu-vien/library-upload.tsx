"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { UploadButton } from "@/components/admin/upload-button";

export function LibraryUpload() {
  const router = useRouter();
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-white p-4">
      <UploadButton
        kind="any"
        label="Chọn file để tải lên"
        onUploaded={(url) => {
          setLast(url);
          router.refresh();
        }}
      />
      {last && (
        <span className="flex items-center gap-2 text-sm">
          Đã tải: <code className="rounded bg-mist px-2 py-1 text-xs">{last}</code>
          <button type="button" className="text-link underline" onClick={() => navigator.clipboard.writeText(last)}>
            Sao chép
          </button>
        </span>
      )}
    </div>
  );
}
