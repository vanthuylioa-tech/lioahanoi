import { site } from "./site";

export interface Faq {
  question: string;
  answer: string;
}

const warranty = site.warrantyMonths
  ? `Máy được bảo hành ${site.warrantyMonths} tháng tại cửa hàng.`
  : "Thời hạn bảo hành ghi rõ trên phiếu giao của từng máy và được báo trước khi bạn đặt.";
const shipping = site.innerCityShipping
  ? `Có, giao toàn quốc. Nội thành Hà Nội: ${site.innerCityShipping}. Các tỉnh khác báo phí trước khi giao.`
  : "Có, giao hàng toàn quốc. Phí giao tuỳ địa chỉ và cân nặng máy; nhân viên báo phí trước khi giao.";

export const homeFaq: Faq[] = [
  {
    question: "Ổn áp LIOA cũ có bền không?",
    answer:
      "Độ bền phụ thuộc chủ yếu vào cuộn dây và chổi than. Máy bán ra được kiểm tra cuộn dây, vệ sinh, thay chổi than nếu mòn và chạy tải thực tế. Bạn có thể xin video chạy tải của đúng máy mình mua.",
  },
  { question: "Máy cũ có được bảo hành không?", answer: warranty },
  { question: "Có giao hàng đi tỉnh không?", answer: shipping },
  {
    question: "Có thu mua hoặc đổi máy cũ không?",
    answer:
      "Có. Gửi ảnh máy và ảnh tem thông số qua Zalo để được báo giá. Giá thu có thể trừ thẳng vào máy mới bạn chọn.",
  },
  {
    question: "Có nhận sửa ổn áp không?",
    answer:
      "Có. Nhận sửa ổn áp LIOA, Standa 1 pha và 3 pha. Gửi ảnh tem máy và video lỗi qua Zalo để được báo giá trước khi sửa.",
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
