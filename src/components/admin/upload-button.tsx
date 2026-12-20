"use client";

import { useRef, useState } from "react";

const ACCEPT = {
  image: ".jpg,.jpeg,.png,.webp,.avif",
  model: ".glb,.usdz",
  video: ".mp4,.webm,.mov",
  any: ".jpg,.jpeg,.png,.webp,.avif,.glb,.usdz,.mp4,.webm,.mov",
};

/**
 * Tải file lên /api/admin/media. Dùng XMLHttpRequest để hiện phần trăm, cần với video vài trăm MB.
 * Gửi thẳng nội dung file (không bọc form) để máy chủ ghi dần xuống ổ đĩa.
 */
export function UploadButton({
  kind = "any",
  label = "Tải lên",
  onUploaded,
}: {
  kind?: keyof typeof ACCEPT;
  label?: string;
  onUploaded: (url: string, file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList) {
    setError(null);
    for (const file of Array.from(files)) {
      try {
        const url = await new Promise<string>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", `/api/admin/media?name=${encodeURIComponent(file.name)}`);
          xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
          xhr.onload = () => {
            let body: { ok?: boolean; data?: { url: string }; error?: string } = {};
            try {
              body = JSON.parse(xhr.responseText);
            } catch {}
            if (xhr.status < 300 && body.data) resolve(body.data.url);
            else
              reject(
                new Error(
                  body.error ?? (xhr.status === 413 ? "File vượt giới hạn của máy chủ" : `Lỗi tải lên (${xhr.status})`),
                ),
              );
          };
          xhr.onerror = () => reject(new Error("Mất kết nối khi tải lên"));
          xhr.send(file);
        });
        onUploaded(url, file);
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? e.message : "lỗi"}`);
        break;
      } finally {
        setProgress(null);
      }
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <input
        ref={input}
        type="file"
        accept={ACCEPT[kind]}
        multiple={kind === "image"}
        hidden
        onChange={(e) => {
          if (e.target.files?.length) void upload(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={progress !== null}
        onClick={() => input.current?.click()}
        className="h-9 shrink-0 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold whitespace-nowrap disabled:opacity-60"
      >
        {progress !== null ? `Đang tải ${progress}%` : label}
      </button>
      {error && <span className="text-sm text-action">{error}</span>}
    </span>
  );
}
