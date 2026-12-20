"use client";

import Image from "next/image";
import { useState } from "react";
import { ZaloLink } from "@/components/ui/contact-links";
import { Icon } from "@/components/ui/icons";
import type { ProductVideo } from "@/lib/types";

/** PT2M45S → 2:45 */
function clock(duration: string | null) {
  if (!duration) return "";
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration);
  if (!m) return "";
  const [, h, min = "0", s = "0"] = m;
  return h ? `${h}:${min.padStart(2, "0")}:${s.padStart(2, "0")}` : `${min}:${s.padStart(2, "0")}`;
}

const videoKey = (v: ProductVideo) => v.youtubeId ?? v.src ?? v.title;

/**
 * YouTube dạng lite và file tải lên đều chỉ tải video sau khi khách bấm.
 * `real`: video quay máy thật; video dựng sẵn thì mời khách xin thêm video chạy tải qua Zalo.
 */
export function VideoPanel({ videos, real }: { videos: ProductVideo[]; real: boolean }) {
  const [current, setCurrent] = useState(videos[0]);
  const [playing, setPlaying] = useState(false);

  if (!current) {
    return (
      <div className="flex min-w-0 flex-col items-start justify-center gap-4 rounded-[18px] border border-line bg-white p-6 lg:p-8">
        <span className="flex size-14 items-center justify-center rounded-full bg-link-50 text-zalo">
          <Icon name="play" filled size={26} />
        </span>
        <b className="text-xl">Xem video chạy tải của đúng máy này</b>
        <p className="text-[15px] leading-6 text-body">
          Nhắn Zalo, chúng tôi quay máy đang chạy tải thật, đọc rõ tem và số seri rồi gửi bạn.
        </p>
        <ZaloLink placement="product_video" className="btn h-12 btn-zalo">
          Xin video qua Zalo
        </ZaloLink>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-[18px] border border-line bg-white p-3 lg:p-4">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-coal">
        {current.src ? (
          <video
            key={current.src}
            src={current.src}
            poster={current.poster ?? undefined}
            controls
            playsInline
            preload="none"
            autoPlay={playing}
            title={current.title}
            className="absolute inset-0 size-full"
          />
        ) : playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${current.youtubeId}?autoplay=1&rel=0`}
            title={current.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Phát video: ${current.title}`}
            className="absolute inset-0 flex items-center justify-center"
          >
            <Image
              src={`https://i.ytimg.com/vi/${current.youtubeId}/hqdefault.jpg`}
              alt=""
              fill
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
            <span className="relative flex size-16 items-center justify-center rounded-full bg-action text-white shadow-float">
              <Icon name="play" filled size={30} />
            </span>
          </button>
        )}
      </div>
      {videos.length > 1 && (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {videos.map((v) => (
            <li key={videoKey(v)}>
              <button
                type="button"
                aria-pressed={v === current}
                onClick={() => {
                  setCurrent(v);
                  setPlaying(true);
                }}
                className="flex min-h-12 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-sm font-semibold aria-pressed:bg-mist"
              >
                <Icon name="play" filled size={16} className="shrink-0 text-action" />
                {v.title}
                <span className="ml-auto text-xs font-normal text-body tabular-nums">{clock(v.duration)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!real && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 px-1 pb-1">
          <p className="min-w-0 flex-1 basis-60 text-[15px] leading-6 text-body">
            <b className="block text-ink">Muốn xem đúng máy này chạy tải?</b>
            Nhắn Zalo, chúng tôi quay tem, số seri và đồng hồ lúc chạy rồi gửi bạn.
          </p>
          <ZaloLink placement="product_video" className="btn h-11 btn-zalo">
            Xin video chạy tải
          </ZaloLink>
        </div>
      )}
    </div>
  );
}
