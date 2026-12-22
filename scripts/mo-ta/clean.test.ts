import { expect, it } from "vitest";
import { cleanBlocks, cleanText, tidy } from "./clean";

it("bỏ liên hệ, địa chỉ cũ, giá, bảo hành, giao miễn phí", () => {
  for (const text of [
    "Hotline: 0988.230.699 – 0943.330.240",
    "Cơ sở 2: Số 195 Quang Trung, Hà Đông, Hà Nội",
    "Giá công ty: 76,000,000đ Giá bán: 59,500,000đ",
    "Ổn áp lioa 2kva bảo hành 48 tháng kể từ ngày sản xuất, 06 tháng đầu máy hỏng đổi máy mới",
    "Giao hàng miễn phí trên toàn quốc bằng hình thức",
    "Giao hàng toàn quốc, miễn phí trong bán kính 40km tại Hà Nội và TP. Hồ Chí Minh.",
    "Giá trên đã bao gồm thuế vat 10%",
    "vvv….vvvv",
    ">>>>> Mời quý khách xem thêm",
  ])
    expect(cleanText(text), text).toBeNull();
});

it("giữ nội dung kỹ thuật, chỉ bỏ vế phạm", () => {
  for (const text of [
    "Điện áp vào: 150V – 250V",
    "Bảo vệ thiết bị có giá trị khỏi sự cố quá áp.",
    "Tình trạng: Hàng mới nguyên kiện, sản xuất năm 2024",
    "Cam kết hàng chính hãng, có CO, CQ, hóa đơn VAT nếu quý khách yêu cầu",
  ])
    expect(cleanText(text)).toBe(text);
  expect(cleanText("Ổn áp lioa 1kva mã Sh – 1000 II dây đồng 100%, mầu ghi sáng, bảo hành 4 năm, lắp đặt miễn phí tại Hà Nội")).toBe(
    "Ổn áp lioa 1kva mã Sh – 1000 II dây đồng 100%, màu ghi sáng",
  );
  expect(cleanText("Ổn áp lioa 200kva 3 pha đời mới nhất hiện nay – Mã sản phẩm: SH3 – 200K II – Điện áp ra : 380v – Bảo hành 48 tháng, giao hàng miễn phí")).toBe(
    "Ổn áp lioa 200kva 3 pha – Mã sản phẩm: SH3 – 200K II – Điện áp ra: 380v",
  );
  expect(cleanText("Dùng tốt cho tủ lạnh, máy in…vvv…. Máy chạy êm.")).toBe("Dùng tốt cho tủ lạnh, máy in… Máy chạy êm.");
});

it("tiêu đề bỏ năm cũ và lời rao giá", () => {
  expect(tidy("ỔN ÁP LIOA 15KVA DRI – 15000 II ĐỜI MỚI NHẤT 2023 – 2024 DÂY ĐỒNG 100%")).toBe("ỔN ÁP LIOA 15KVA DRI – 15000 II DÂY ĐỒNG 100%");
  expect(tidy("Ổn Áp Lioa SH3-150kVA II New 2020 – 100% Dây Đồng, Giá Ưu Đãi Đặc Biệt")).toBe("Ổn Áp Lioa SH3-150kVA II – 100% Dây Đồng");
});

it("đầu mục mất hết nội dung thì bỏ theo, chạy lại không đổi thêm", () => {
  const blocks = cleanBlocks([
    { type: "heading", text: "Thông số" },
    { type: "list", items: ["Công suất: 10kVA", "Giá bán: 5.800.000đ"] },
    { type: "heading", text: "Địa chỉ giao dịch" },
    { type: "list", items: ["Trụ sở chính: Số 1031 Giải Phóng"] },
    { type: "paragraph", text: "Thông tin mua hàng" },
    { type: "paragraph", text: "Hotline: 0988.230.699" },
  ]);
  expect(blocks).toEqual([
    { type: "heading", text: "Thông số" },
    { type: "list", items: ["Công suất: 10kVA"] },
  ]);
  expect(cleanBlocks(blocks)).toEqual(blocks);
});
