/** Ngoại hình một máy (cột products.look trong MySQL) */
export interface Look {
  /** half: tấm mặt ở nửa trên; wide: máy nằm; tower: tủ đứng; triple: ba tủ; fans: mặt sau có quạt */
  shape: "half" | "wide" | "tower" | "triple" | "fans";
  body: string;
  panel?: string;
  frame?: string;
  lid?: string;
  brand?: string;
  model?: string;
  /** Dòng chữ dưới logo LiOA, mặc định "AUTOMATIC VOLTAGE STABILIZER"; biến áp ghi "LOW VOLTAGE TRANSFORMER" */
  sub?: string;
  cap?: string;
  ink?: string;
  /** kiểu đồng hồ + cột x hàng, ví dụ std2x1 */
  meters?: string;
  trim?: string;
  breaker?: string;
  side?: string;
  top?: number;
  vents?: string;
  lamp?: string;
  wheels?: string;
  sockets?: string;
  badge?: boolean;
  eyes?: boolean;
  /** Rộng, sâu, cao (mm) lấy từ bài đăng cũ khi ô kích thước để trống */
  size?: number[];
  /** Chỉ là tỉ lệ ước theo ảnh, không hiện số đo */
  ratio?: number[];
  /** "wdh": kích thước ghi theo thứ tự rộng x sâu x cao */
  order?: string;
  /** "w": không ghi số đo chiều rộng vì số liệu nghi sai; "all": không ghi số nào */
  skip?: string;
  note?: string;
}

/** Tất cả tính bằng mm */
export interface Size {
  w: number;
  d: number;
  h: number;
}

export interface Machine {
  look: Look;
  size: Size;
  /** Chiều nào có số đo chắc chắn để ghi lên hình */
  known: { w: boolean; d: boolean; h: boolean };
}

/** "Cao 510 mm · Rộng 312 mm · Sâu 652 mm", bỏ chiều không chắc */
export function sizeText({ size, known }: Machine): string {
  return [known.h && `Cao ${size.h} mm`, known.w && `Rộng ${size.w} mm`, known.d && `Sâu ${size.d} mm`]
    .filter(Boolean)
    .join(" · ");
}
