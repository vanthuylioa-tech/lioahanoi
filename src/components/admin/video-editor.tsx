"use client";

import { useState } from "react";
import type { ProductVideo } from "@/lib/types";
import { UploadButton } from "./upload-button";

const field = "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm";

/** Lấy mã 11 ký tự từ link YouTube bất kỳ (watch, youtu.be, shorts, embed) */
export function youtubeIdFrom(input: string) {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  const m = text.match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m ? m[1] : null;
}

type Row = ProductVideo & { youtubeInput: string };

const today = () => new Date().toISOString().slice(0, 10);

/** Danh sách video của sản phẩm: link YouTube hoặc file tải lên. Gửi đi dạng JSON trong ô ẩn `name`. */
export function VideoEditor({ name, videos }: { name: string; videos: ProductVideo[] }) {
  const [rows, setRows] = useState<Row[]>(videos.map((v) => ({ ...v, youtubeInput: v.youtubeId ?? "" })));
  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const payload = rows.map(({ youtubeInput, ...v }) => ({ ...v, youtubeId: v.src ? null : youtubeIdFrom(youtubeInput) }));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={JSON.stringify(payload)} />
      {rows.map((row, i) => (
        <fieldset key={i} className="grid gap-2 rounded-xl border border-line bg-mist p-3 md:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-semibold md:col-span-2">
            Tiêu đề
            <input value={row.title} onChange={(e) => update(i, { title: e.target.value })} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Link YouTube
            <input
              value={row.youtubeInput}
              disabled={!!row.src}
              placeholder="https://youtu.be/…"
              onChange={(e) => update(i, { youtubeInput: e.target.value })}
              className={field}
            />
            {row.youtubeInput && !row.src && !youtubeIdFrom(row.youtubeInput) && (
              <span className="text-action">Link chưa đúng</span>
            )}
          </label>
          <div className="flex flex-col gap-1 text-xs font-semibold">
            Hoặc file video
            <span className="flex items-center gap-2">
              <input value={row.src ?? ""} readOnly placeholder="Chưa có" className={field} />
              <UploadButton kind="video" label="Tải video" onUploaded={(url) => update(i, { src: url })} />
              {row.src && (
                <button type="button" className="text-sm text-link underline" onClick={() => update(i, { src: null })}>
                  Bỏ
                </button>
              )}
            </span>
          </div>
          {row.src && (
            <div className="flex flex-col gap-1 text-xs font-semibold">
              Ảnh bìa (Google cần ảnh bìa để hiện video)
              <span className="flex items-center gap-2">
                <input value={row.poster ?? ""} readOnly placeholder="Chưa có" className={field} />
                <UploadButton kind="image" label="Tải ảnh" onUploaded={(url) => update(i, { poster: url })} />
              </span>
            </div>
          )}
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Ngày đăng
            <input type="date" value={row.uploadDate} onChange={(e) => update(i, { uploadDate: e.target.value })} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Thời lượng (phút:giây)
            <input
              placeholder="2:45"
              defaultValue={row.duration ? clock(row.duration) : ""}
              onChange={(e) => update(i, { duration: toIsoDuration(e.target.value) })}
              className={field}
            />
          </label>
          <span className="flex gap-3 md:col-span-2">
            <button type="button" className="text-sm text-link underline" disabled={i === 0} onClick={() => setRows((r) => swap(r, i, i - 1))}>
              Lên
            </button>
            <button type="button" className="text-sm text-action underline" onClick={() => setRows((r) => r.filter((_, j) => j !== i))}>
              Xoá video
            </button>
          </span>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          setRows((r) => [...r, { youtubeId: null, src: null, poster: null, title: "", duration: null, uploadDate: today(), youtubeInput: "" }])
        }
        className="h-9 self-start rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold"
      >
        + Thêm video
      </button>
    </div>
  );
}

function swap<T>(list: T[], a: number, b: number) {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** "2:45" → "PT2M45S", "1:02:03" → "PT1H2M3S" */
function toIsoDuration(text: string) {
  const parts = text.trim().split(":").map(Number);
  if (!text.trim() || parts.some((n) => !Number.isInteger(n) || n < 0)) return null;
  const [h, m, s] = parts.length === 3 ? parts : [0, ...(parts.length === 2 ? parts : [0, parts[0]])];
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

function clock(iso: string) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return "";
  const [, h, min = "0", s = "0"] = m;
  return h ? `${h}:${min.padStart(2, "0")}:${s.padStart(2, "0")}` : `${min}:${s.padStart(2, "0")}`;
}
