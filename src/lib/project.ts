import { connectDB } from "./db";
import { Project } from "./models";

/** Hệ thống dùng 1 project mặc định; tự tạo nếu chưa có. */
export async function getProject() {
  await connectDB();
  let p = await Project.findOne().sort({ createdAt: 1 });
  if (!p) p = await Project.create({ name: "Website của tôi", domain: process.env.WP_URL || "https://example.com" });
  return p;
}

export const plain = <T>(o: T): T => JSON.parse(JSON.stringify(o));
