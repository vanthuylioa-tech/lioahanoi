import { appliances, recommendCapacity } from "@/lib/capacity";
import { formatKva } from "@/lib/format";
import type { ContentBlock } from "@/lib/types";
import { manufacturerWarranty, site } from "./site";

/** Bài tư vấn ở /tu-van/<slug>. Chỉ viết điều shop hoặc hãng đã xác nhận, không chép giá vào bài (giá đổi theo kho). */
export interface Article {
  slug: string;
  title: string;
  /** Hiện ở danh sách bài và thẻ mô tả của Google */
  description: string;
  /** Ngày viết hoặc sửa gần nhất (YYYY-MM-DD) */
  date: string;
  blocks: ContentBlock[];
  links: { label: string; href: string }[];
}

const h = (text: string): ContentBlock => ({ type: "heading", text });
const p = (text: string): ContentBlock => ({ type: "paragraph", text });
const ul = (...items: string[]): ContentBlock => ({ type: "list", items });

/** Ví dụ tính bằng đúng công thức của trang /chon-cong-suat để hai nơi không lệch nhau */
function example(load: Record<string, number>) {
  const { neededKva, size } = recommendCapacity(load);
  const devices = appliances
    .filter((a) => load[a.id])
    .map((a) => `${load[a.id]} ${a.id === "light" ? "phòng có đèn và quạt" : a.id === "tv" ? "TV" : a.label.toLowerCase().replace("btu", "BTU")}`)
    .join(", ");
  const needed = neededKva.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
  return `${devices}: cần khoảng ${needed}kVA${size ? `, chọn máy ${formatKva(size)}` : ", nên nhờ kỹ thuật viên tính"}.`;
}

const basic = { fridge: 1, washer: 1, rice: 1 };

export const articles: Article[] = [
  {
    slug: "chon-cong-suat-on-ap-cho-gia-dinh",
    title: "Chọn công suất ổn áp cho gia đình: nhà bạn cần mấy kVA?",
    description: "Cách cộng công suất thiết bị, hệ số cho điều hoà, máy bơm và ví dụ cho nhà 1, 2, 3 điều hoà.",
    date: "2026-12-22",
    blocks: [
      p("Ổn áp phải lớn hơn tổng công suất các thiết bị chạy cùng lúc. Chọn thiếu thì máy nóng, nhảy aptomat; chọn dư quá nhiều thì tốn tiền."),
      h("Cách tính"),
      ul(
        "Ghi công suất (W) của những thiết bị thường chạy cùng lúc, xem trên tem thiết bị.",
        "Thiết bị có động cơ như điều hoà, tủ lạnh, máy bơm, máy giặt: nhân 2, vì lúc khởi động cần dòng điện lớn hơn.",
        "Thiết bị còn lại như bình nóng lạnh, bếp từ, đèn: nhân 1,5.",
        "Cộng lại, chia 1.000 ra số kVA, rồi chọn cỡ máy ngay trên số đó.",
      ),
      h("Ví dụ"),
      ul(
        example({ ...basic, "ac-12": 1, tv: 1, light: 3 }),
        example({ ...basic, "ac-12": 2, tv: 1, light: 4 }),
        example({ ...basic, "ac-12": 3, tv: 2, light: 5, heater: 1 }),
      ),
      h("Điện yếu thì lấy dư một cỡ"),
      p("Điện vào càng thấp, máy phải kéo dòng càng lớn nên tải được ít hơn mức ghi trên tem. Nhà cuối nguồn, điện hay tụt nhiều thì nên chọn lớn hơn một cỡ và chọn dòng máy có dải điện vào rộng."),
      h("Có cần ổn áp cho cả nhà không?"),
      p("Nếu chỉ một vài thiết bị cần điện ổn định, bạn có thể lắp máy nhỏ riêng cho chúng. Lắp cho cả nhà thì đặt máy sau aptomat tổng và tính theo toàn bộ thiết bị chạy cùng lúc."),
    ],
    links: [
      { label: "Tính thử công suất", href: "/chon-cong-suat" },
      { label: "Xem ổn áp 1 pha", href: "/on-ap-lioa-1-pha" },
    ],
  },
  {
    slug: "on-ap-lioa-sh-dri-drii-khac-nhau",
    title: "Ổn áp LIOA SH, DRI, DRII khác nhau thế nào?",
    description: "So sánh dải điện áp vào của SH, DRI, DRII, SH3, DR3 và cách chọn theo điện áp thực tế ở nhà bạn.",
    date: "2026-12-22",
    blocks: [
      p("Các dòng ổn áp LIOA khác nhau chủ yếu ở điện áp vào thấp nhất mà máy còn giữ được điện ra ổn định. Cùng công suất, dải vào càng rộng thì máy càng nặng và giá càng cao."),
      h("Máy 1 pha"),
      ul(
        "SH: điện vào từ 150V đến 250V, hợp nơi điện khá ổn định.",
        "DRI: điện vào từ 90V đến 250V, hợp nơi điện hay tụt giờ cao điểm.",
        "DRII: điện vào từ 50V đến 250V, cho cuối nguồn, điện rất yếu.",
      ),
      h("Máy 3 pha"),
      ul("SH3: điện vào từ 260V đến 430V.", "DR3: điện vào từ 160V đến 430V."),
      h("Chọn theo số đo, đừng đoán"),
      p("Đo điện áp lúc yếu nhất, thường là buổi tối mùa nóng khi cả khu cùng bật điều hoà. Lúc đó còn trên 150V thì SH là đủ. Thường xuyên dưới 150V thì chọn DRI, sụt sâu gần 90V thì chọn DRII."),
      h("Số trong mã máy"),
      p("Số đứng sau tên dòng là công suất tính bằng VA: SH-10000 là 10kVA, DRI-7500 là 7,5kVA. Với máy 3 pha, SH3-30K là 30kVA. Chữ II ở cuối là thế hệ 2."),
    ],
    links: [
      { label: "Xem ổn áp 1 pha", href: "/on-ap-lioa-1-pha" },
      { label: "Xem ổn áp 3 pha", href: "/on-ap-3-pha-kho" },
    ],
  },
  {
    slug: "kiem-tra-on-ap-lioa-chinh-hang",
    title: "Cách kiểm tra ổn áp LIOA chính hãng khi nhận máy",
    description: "Những chỗ cần xem trước khi ký nhận: tem niêm phong, tem ngày sản xuất, số seri, thông số, điện áp ra.",
    date: "2026-12-22",
    blocks: [
      p("Kiểm tra trước khi ký nhận chỉ mất vài phút, và cũng là để giữ quyền bảo hành: hãng không bảo hành miễn phí máy mất tem niêm phong, tem ngày sản xuất hoặc số seri."),
      h("Xem bên ngoài"),
      ul(
        "Thùng còn nguyên, vỏ máy không móp, không có vết tháo ốc.",
        "Nhãn ghi đúng LiOA. Một số hãng khác có tên và kiểu dáng gần giống.",
        "Tem niêm phong và tem ngày sản xuất còn nguyên, không rách, không dán đè.",
        "Số seri trên máy khớp với phiếu giao và ảnh người bán đã gửi.",
      ),
      h("Đối chiếu thông số"),
      ul(
        "Mã máy, công suất và dải điện áp vào trên tem đúng với máy bạn đặt.",
        "Kích thước, trọng lượng gần với thông số của mã đó. Máy nhẹ hơn hẳn thì phải hỏi lại.",
      ),
      h("Cắm điện thử"),
      p("Xem đo điện áp ra, bật thử một thiết bị rồi mới thanh toán. Máy chạy êm, đồng hồ hiện đủ điện vào và điện ra là đạt."),
      h("Hạn bảo hành của hãng"),
      p(`${manufacturerWarranty.stabilizer} ${manufacturerWarranty.exchange}`),
      p(`Chưa chắc máy đang có là hàng thật, bạn chụp tem thông số và số seri gửi Zalo ${site.hotline.display} để kỹ thuật viên xem giúp.`),
    ],
    links: [
      { label: "Chính sách bảo hành", href: "/chinh-sach/bao-hanh" },
      { label: "Bảng giá máy mới", href: "/bang-gia" },
    ],
  },
  {
    slug: "su-dung-va-bao-duong-on-ap",
    title: "Lắp đặt, sử dụng và bảo dưỡng ổn áp đúng cách",
    description: "Chỗ đặt máy, đấu dây, dấu hiệu cần dừng máy và những việc nên để kỹ thuật viên làm.",
    date: "2026-12-22",
    blocks: [
      h("Đặt máy ở đâu"),
      ul(
        "Nơi khô ráo, thoáng, tránh mưa hắt và nắng chiếu thẳng.",
        "Chừa khoảng trống quanh khe thoát nhiệt, không phủ khăn, không chất đồ lên máy.",
        "Xa bình gas, xăng, hoá chất và tầm với của trẻ nhỏ.",
      ),
      h("Khi đấu điện"),
      ul(
        "Nhờ thợ điện đấu nối, ngắt aptomat tổng trước khi làm.",
        "Dây và aptomat phải đủ cho công suất của ổn áp.",
        "Đấu đúng đầu vào, đầu ra và nối đất vỏ máy.",
        "Đo điện áp ra trước khi cắm thiết bị.",
      ),
      h("Khi sử dụng"),
      p("Đừng để máy chạy quá tải lâu. Mua thêm điều hoà, bếp từ thì tính lại công suất. Khi điều chỉnh, ổn áp có tiếng rè nhẹ của mô tơ và chổi than, đó là bình thường."),
      h("Dừng máy và gọi kỹ thuật khi"),
      ul(
        "Có mùi khét, tia lửa, vỏ máy nóng bất thường.",
        "Tiếng kêu to hẳn lên hoặc rung mạnh.",
        "Điện áp ra nhảy liên tục hoặc lệch xa 220V.",
        "Máy bị ngập nước. Không bật lại khi chưa được kiểm tra.",
      ),
      h("Bảo dưỡng"),
      p("Chổi than mòn dần theo thời gian và thay được. Lau bụi vỏ máy khi đã ngắt điện; việc mở vỏ, vệ sinh cuộn dây, thay chổi than nên để kỹ thuật viên làm. Máy còn hạn bảo hành mà tự tháo thì mất bảo hành."),
    ],
    links: [
      { label: "Sửa chữa ổn áp", href: "/sua-chua-on-ap" },
      { label: "Chính sách bảo hành", href: "/chinh-sach/bao-hanh" },
    ],
  },
  {
    slug: "on-ap-va-bien-ap-khac-nhau",
    title: "Ổn áp và biến áp khác nhau thế nào, khi nào cần loại nào?",
    description: "Ổn áp giữ điện ra 220V khi điện lưới lên xuống, biến áp đổi mức điện áp cho đồ Nhật, Mỹ và máy xưởng.",
    date: "2026-12-22",
    blocks: [
      h("Ổn áp"),
      p("Ổn áp tự điều chỉnh để điện ra giữ quanh 220V (hoặc 380V với máy 3 pha) khi điện lưới lên xuống. Dùng khi điện nhà bạn yếu hoặc chập chờn."),
      h("Biến áp đổi nguồn"),
      p("Biến áp đổi điện áp theo một tỉ lệ cố định, ví dụ 220V xuống 100V hoặc 380V xuống 200V. Điện lưới tụt thì điện ra cũng tụt theo, biến áp không tự bù."),
      h("Chọn theo thiết bị"),
      ul(
        "Đồ gia dụng nội địa Nhật dùng điện 100V, hàng Mỹ dùng 120V: cần đổi nguồn 1 pha đúng mức điện áp.",
        "Máy xưởng nhập từ Nhật thường dùng 3 pha 200V: cần biến áp 3 pha 380V xuống 200V.",
        "Nhiều ổn áp LIOA 1 pha có sẵn đầu ra 110V, tiện cho thiết bị nhỏ. Xem kỹ điện áp ghi trên tem thiết bị trước khi cắm.",
        "Vừa cần đổi điện áp vừa có điện lưới chập chờn: đặt ổn áp trước, biến áp sau.",
      ),
      h("Để ý tần số"),
      p("Điện Việt Nam là 50Hz. Biến áp và ổn áp không đổi được tần số, nên thiết bị chỉ ghi 60Hz, nhất là loại có động cơ, cần hỏi kỹ trước khi dùng."),
    ],
    links: [
      { label: "Xem biến áp hạ áp 3 pha", href: "/bien-ap-ha-ap-3-pha" },
      { label: "Nhờ tư vấn, báo giá", href: "/bao-gia" },
    ],
  },
];

export function getArticle(slug: string) {
  return articles.find((a) => a.slug === slug);
}
