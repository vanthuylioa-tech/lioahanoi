import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // src/middleware.ts xử lý dấu "/" cuối cùng lúc với chuyển hướng URL cũ
  skipTrailingSlashRedirect: true,
  // mysql.ts đọc file này lúc chạy; khai báo để bản build standalone (Hostinger) chép theo
  outputFileTracingIncludes: { "/**": ["./db/schema.sql"] },
  images: {
    formats: ["image/avif", "image/webp"],
    // Thêm tên miền kho ảnh (S3, Cloudinary…) vào đây nếu ảnh không nằm trong /public
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
  },
  // Đường dẫn tiếng Anh quen thuộc với trợ lý AI, trỏ vào trang tiếng Việt sẵn có (canonical vẫn là trang tiếng Việt)
  async rewrites() {
    return [
      { source: "/about", destination: "/gioi-thieu" },
      { source: "/contact", destination: "/cua-hang" },
      { source: "/privacy", destination: "/chinh-sach/bao-mat" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
