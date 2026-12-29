/** @type {import('next').NextConfig} */
const nextConfig = {
  // Cho phép build kiểm thử ra thư mục riêng (NEXT_DIST_DIR) mà không đụng dev server đang chạy; mặc định vẫn là .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["mongoose", "playwright", "@libsql/client", "libsql"],
  // Trên Vercel hàm serverless chỉ chứa file mà bundler thấy được; thư mục knowledge/ được đọc bằng fs lúc chạy nên phải khai báo.
  outputFileTracingIncludes: {
    "/brain": ["./knowledge/**/*"],
    "/api/knowledge": ["./knowledge/**/*"],
  },
};
export default nextConfig;
