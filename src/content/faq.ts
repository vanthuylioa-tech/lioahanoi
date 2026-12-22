import { manufacturerWarranty, site, vatText } from "./site";

export interface Faq {
  question: string;
  answer: string;
}

const shipping = site.freeShipping
  ? "Có, giao hàng toàn quốc và miễn phí giao hàng."
  : "Có, giao hàng toàn quốc. Phí giao tuỳ địa chỉ và cân nặng máy; nhân viên báo phí trước khi giao.";

const usedHost = new URL(site.usedSite.url).host;

export const homeFaq: Faq[] = [
  {
    question: "Máy bán ở đây có phải hàng mới chính hãng không?",
    answer:
      "Có. Máy bán trên web này là hàng mới 100%, nguyên đai nguyên kiện, còn nguyên tem nhãn và số seri của hãng. Bạn có thể xem máy tại cửa hàng hoặc nhắn Zalo xin ảnh tem, số seri trước khi đặt.",
  },
  {
    question: "Máy mới được bảo hành thế nào?",
    answer: site.warrantyMonths
      ? `Máy được bảo hành ${site.warrantyMonths} tháng tại cửa hàng.`
      : `Máy LIOA mới bảo hành theo chính sách của hãng. ${manufacturerWarranty.stabilizer} ${manufacturerWarranty.exchange} Nhân viên xem tem ngày sản xuất và báo hạn của đúng máy trước khi bạn đặt.`,
  },
  { question: "Có giao hàng đi tỉnh không?", answer: shipping },
  {
    question: "Giá trên web đã gồm thuế VAT chưa?",
    answer: `${vatText}. Cần hoá đơn, bạn chọn xuất hoá đơn khi đặt hàng rồi điền tên công ty và mã số thuế.`,
  },
  {
    question: "Có bán máy cũ, máy thanh lý giá rẻ không?",
    answer: `Có. Máy tồn kho, siêu lướt và đã qua sử dụng được bán riêng trên web ${site.usedSite.name} (${usedHost}), cùng hệ thống cửa hàng. Máy cũ đều được kiểm tra, chạy tải trước khi giao.`,
  },
  {
    question: "Có thu máy cũ để đổi sang máy mới không?",
    answer:
      "Có. Gửi ảnh máy và ảnh tem thông số qua Zalo để được báo giá thu. Giá thu trừ thẳng vào máy mới bạn chọn.",
  },
];

export const repairFaq: Faq[] = [
  {
    question: "Sửa ổn áp hết bao nhiêu tiền?",
    answer:
      "Tuỳ lỗi và linh kiện cần thay. Gửi ảnh tem máy và video lỗi qua Zalo, hoặc mang máy tới cửa hàng; chúng tôi kiểm tra và báo giá trước, bạn đồng ý mới sửa.",
  },
  {
    question: "Sửa những loại máy nào?",
    answer: "Ổn áp LIOA, Standa, cả 1 pha và 3 pha. Máy hãng khác gửi ảnh tem thông số để kiểm tra trước.",
  },
  {
    question: "Máy ở tỉnh có sửa được không?",
    answer:
      "Gửi video lỗi qua Zalo để kỹ thuật viên xem trước và tư vấn cách xử lý, rồi mới quyết định gửi máy.",
  },
  {
    question: "Máy hỏng nặng thì sao?",
    answer:
      "Nếu chi phí sửa không đáng, chúng tôi báo để bạn chọn: vẫn sửa, hoặc bán lại máy cũ và trừ tiền vào máy khác.",
  },
];

export const onePhaseFaq: Faq[] = [
  {
    question: "Điện nông thôn yếu thì chọn máy nào?",
    answer:
      "Điện thường xuyên xuống dưới 150V thì chọn DRI (từ 90V); sụt sâu hơn thì chọn DRII (từ 50V). Nên đo điện áp vào giờ cao điểm trước khi mua.",
  },
  {
    question: "Xem máy trực tiếp ở đâu?",
    answer: `Tại 3 cửa hàng ở Hà Nội: ${site.stores.map((s) => s.street).join("; ")}. Gọi ${site.hotline.display} trước để chúng tôi chuẩn bị máy.`,
  },
];

export const threePhaseFaq: Faq[] = [
  {
    question: "Chọn công suất ổn áp 3 pha thế nào?",
    answer:
      "Cộng công suất các máy chạy cùng lúc rồi nhân 1,5; máy có động cơ lớn nhân 2–3. Gửi ảnh tủ điện và danh sách máy để kỹ thuật viên tính giúp.",
  },
  onePhaseFaq[1],
];
