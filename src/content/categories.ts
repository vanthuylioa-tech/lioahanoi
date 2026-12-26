export interface Category {
  slug: string;
  /** Tên đầy đủ, dùng cho H1 và thẻ title */
  name: string;
  /** Tên ngắn trên menu */
  navName: string;
  description: string;
  /** Tên trang theo công suất, ví dụ "Ổn áp LIOA {kva} 1 pha"; không khai báo thì danh mục không có trang này */
  capacityName?: string;
  /** Danh mục ảo: gom máy có cờ thanh lý từ mọi danh mục */
  clearanceOnly?: boolean;
  guide?: { title: string; body: string[]; articles?: string[] };
}

export const categories: Category[] = [
  {
    slug: "on-ap-lioa-1-pha",
    name: "Ổn áp LIOA 1 pha",
    navName: "Ổn áp 1 pha",
    capacityName: "Ổn áp LIOA {kva} 1 pha",
    description: "Hàng mới 100% chính hãng cho gia đình, cửa hàng, văn phòng.",
    guide: {
      title: "Ổn áp LIOA 1 pha – chọn sao cho đúng?",
      body: [
        "Ổn áp LIOA 1 pha có 3 dòng chính: SH chịu điện vào từ 150V, DRI từ 90V và DRII từ 50V. Nhà ở nội thành điện ổn định chọn SH là đủ; ngoại thành, cuối nguồn điện yếu nên chọn DRI hoặc DRII. Công suất nên bằng tổng công suất thiết bị dùng cùng lúc nhân 1,5.",
        "Thiết bị có động cơ như điều hoà, máy bơm, tủ đông cần dòng khởi động lớn hơn lúc chạy ổn định, nên nhân 2–3 thay vì 1,5. Nếu chưa chắc, gửi danh sách thiết bị qua Zalo để kỹ thuật viên tính giúp.",
      ],
      articles: ["chon-cong-suat-on-ap-cho-gia-dinh", "on-ap-lioa-sh-dri-drii-khac-nhau"],
    },
  },
  {
    slug: "on-ap-3-pha-kho",
    name: "Ổn áp LIOA 3 pha khô",
    navName: "Ổn áp 3 pha khô",
    capacityName: "Ổn áp LIOA 3 pha {kva}",
    description: "Ổn áp 3 pha 380V cho nhà xưởng, toà nhà. Khảo sát tải trước khi báo giá.",
    guide: {
      title: "Chọn ổn áp 3 pha khô cho xưởng",
      body: [
        "Cộng công suất các máy chạy cùng lúc rồi nhân 1,5; với máy có động cơ lớn như CNC, máy nén khí nên nhân 2–3 để đủ dòng khởi động. Gửi ảnh tủ điện và danh sách máy móc qua Zalo, kỹ thuật viên sẽ tính công suất phù hợp.",
      ],
    },
  },
  {
    slug: "on-ap-3-pha-ngam-dau",
    name: "Ổn áp LIOA 3 pha ngâm dầu",
    navName: "Ổn áp 3 pha ngâm dầu",
    description: "Ổn áp công suất lớn, làm mát bằng dầu cho nhà máy và dây chuyền sản xuất.",
  },
  {
    slug: "bien-ap-ha-ap-3-pha",
    name: "Biến áp hạ áp 3 pha",
    navName: "Biến áp hạ áp 3 pha",
    description: "Biến áp đổi nguồn 380V sang 220V, 200V cho máy móc nhập khẩu.",
  },
  {
    slug: "o-cam-day-cap",
    name: "Ổ cắm LIOA · Dây cáp điện",
    navName: "Ổ cắm · Dây cáp",
    description: "Ổ cắm, dây và cáp điện LIOA.",
  },
  {
    slug: "gia-thanh-ly",
    name: "Ổn áp LIOA giá thanh lý",
    navName: "Giá thanh lý",
    description: "Máy thanh lý, số lượng có hạn. Đã kiểm tra tải trước khi giao.",
    clearanceOnly: true,
  },
];

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}
