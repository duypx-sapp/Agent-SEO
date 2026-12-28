/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mongoose", "playwright", "@libsql/client", "libsql"],
  // Trên Vercel hàm serverless chỉ chứa file mà bundler thấy được; thư mục knowledge/ được đọc bằng fs lúc chạy nên phải khai báo.
  outputFileTracingIncludes: {
    "/brain": ["./knowledge/**/*"],
    "/api/knowledge": ["./knowledge/**/*"],
  },
};
export default nextConfig;
