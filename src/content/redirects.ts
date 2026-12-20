/**
 * URL của web WordPress cũ → trang mới (301).
 *
 * Sản phẩm: 104 sản phẩm cũ đã nhập sang với đúng slug cũ, nên
 * /san-pham/<slug>/ cũ mở thẳng trang mới, không cần khai báo. Slug cũ có emoji (⚡) tự
 * chuyển sang slug đã bỏ emoji. Khi bỏ một sản phẩm (ví dụ bài trùng), thêm slug của nó vào
 * `oldProducts`: link cũ trỏ về trang khác thay vì báo 404, và mỗi lần khởi động web tự ẩn
 * sản phẩm đó (dữ liệu vẫn còn trong MySQL). Muốn bán lại thì xoá dòng ở đây trước, rồi bấm hiện
 * trong trang quản trị.
 */
export const oldProducts: Record<string, string> = {
  // SP930, trùng ảnh và model với SP1118
  "on-ap-lioa-1-pha-dri-10kva-hang-ton-kho-lua-chon-kinh-te-hieu-suat-dam-bao":
    "/san-pham/on-ap-1-pha-dri-10kva-hang-da-qua-su-dung-on-dinh-nguon-dien-gia-tiet-kiem",
  // SP1116, trùng ảnh và model với SP825
  "on-ap-1-pha-dri-5kva-hang-sieu-luot-on-dinh-dien-ap-bao-ve-thiet-bi-gia-sieu-tot":
    "/san-pham/on-ap-lioa-5kva-dri-5000-dai-90v-hang-ton-kho-the-he-1",
};

export const oldCategories: Record<string, string> = {
  "lioa-nhat-linh": "/",
  "on-ap-lioa-1-pha": "/on-ap-lioa-1-pha",
  "on-ap-lioa-3-pha-kho": "/on-ap-3-pha-kho",
  "lioa-3kva": "/on-ap-lioa-1-pha",
  "lioa-5kva": "/on-ap-lioa-1-pha?kva=5",
  "lioa-7-5kva": "/on-ap-lioa-1-pha?kva=7.5",
  "lioa-10kva": "/on-ap-lioa-1-pha?kva=10",
  "lioa-15kva": "/on-ap-lioa-1-pha?kva=15",
  "lioa-20kva": "/on-ap-lioa-1-pha?kva=20",
  "lioa-25kva": "/on-ap-lioa-1-pha",
  "lioa-30kva": "/on-ap-lioa-1-pha",
  "lioa-50kva": "/on-ap-lioa-1-pha",
  "on-ap-lioa-3-pha-3kva": "/on-ap-3-pha-kho",
  "on-ap-lioa-3-pha-15kva": "/on-ap-3-pha-kho",
  "on-ap-lioa-3-pha-20kva": "/on-ap-3-pha-kho",
  "on-ap-lioa-3-pha-45kva": "/on-ap-3-pha-kho",
  "on-ap-lioa-3-pha-60kva": "/on-ap-3-pha-kho?kva=60",
  "on-ap-lioa-3-pha-75kva": "/on-ap-3-pha-kho?kva=75",
  "on-ap-lioa-3-pha-100kva": "/on-ap-3-pha-kho?kva=100",
  "on-ap-lioa-3-pha-cu": "/on-ap-3-pha-kho",
  "on-ap-lioa-3-pha-30kva": "/on-ap-3-pha-kho?kva=30",
  "bien-ap-ha-ap-3-pha": "/bien-ap-ha-ap-3-pha",
  "bien-ap-ha-ap-3-pha-tu-ngau": "/bien-ap-ha-ap-3-pha",
  "lioa-7-5kva-on-ap-lioa-1-pha": "/on-ap-lioa-1-pha?kva=7.5",
};
