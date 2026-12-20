import { db } from "@/server/repositories";
import { cell, vnTime } from "../../format";
import { LibraryUpload } from "./library-upload";

export const metadata = { title: "Thư viện file" };

const KIND = { image: "Ảnh", model: "3D", video: "Video" } as const;

export default async function LibraryPage() {
  const media = await db.admin.listMedia(undefined, 500);
  return (
    <>
      <h1 className="text-2xl font-extrabold">Thư viện file</h1>
      <p className="text-sm text-body">
        Ảnh (tự nén sang WebP), mô hình 3D .glb/.usdz, video .mp4. Sao chép đường dẫn để dán vào sản phẩm hoặc banner.
      </p>
      {db.admin.writable && <LibraryUpload />}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-mist text-left text-xs text-body uppercase">
            <tr>
              <th className={cell}>File</th>
              <th className={cell}>Đường dẫn</th>
              <th className={cell}>Dung lượng</th>
              <th className={cell}>Ngày</th>
            </tr>
          </thead>
          <tbody>
            {media.map((m) => (
              <tr key={m.id}>
                <td className={cell}>
                  <span className="flex items-center gap-3">
                    {m.kind === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/media/${m.path}`} alt="" className="size-12 rounded-lg bg-mist object-contain" />
                    ) : (
                      <span className="flex size-12 items-center justify-center rounded-lg bg-mist text-xs font-bold">{KIND[m.kind]}</span>
                    )}
                    {m.originalName}
                  </span>
                </td>
                <td className={`${cell} font-mono text-xs break-all`}>
                  <a href={`/media/${m.path}`} target="_blank" className="text-link">
                    /media/{m.path}
                  </a>
                </td>
                <td className={`${cell} whitespace-nowrap`}>{(m.sizeBytes / 1024 / 1024).toFixed(1)} MB</td>
                <td className={`${cell} whitespace-nowrap`}>{vnTime(m.createdAt)}</td>
              </tr>
            ))}
            {media.length === 0 && (
              <tr>
                <td colSpan={4} className="p-6 text-center text-body">
                  Chưa có file nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
