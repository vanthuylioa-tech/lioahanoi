/** Giờ Việt Nam, ví dụ 19/12 08:30 */
export function vnTime(iso: string) {
  return new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** ISO → giá trị cho ô datetime-local theo giờ Việt Nam */
export function toVnInput(iso: string | null) {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 16);
}

export const cell = "border-b border-line px-3 py-2.5 align-top";
export const field = "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm";
export const card = "flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 lg:p-5";
