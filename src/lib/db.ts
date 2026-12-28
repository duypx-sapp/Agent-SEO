import dns from "node:dns";
import mongoose from "mongoose";
import { initTurso, tursoEnabled } from "./turso";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/agent-seo";
// mongodb+srv:// cần truy vấn DNS SRV; một số DNS cục bộ/VPN (vd 127.0.0.1) từ chối SRV → ECONNREFUSED.
// MONGODB_DNS_SERVERS (phân cách dấu phẩy) hoặc mặc định 8.8.8.8,1.1.1.1 chỉ áp dụng cho chuỗi +srv.
if (uri.startsWith("mongodb+srv://")) {
  const servers = (process.env.MONGODB_DNS_SERVERS || "8.8.8.8,1.1.1.1").split(",").map((x) => x.trim()).filter(Boolean);
  try { dns.setServers(servers); dns.promises.setServers(servers); } catch (e) { console.warn("[db] không đặt được DNS:", (e as Error).message); }
}
const g = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };

export function connectDB(): Promise<unknown> {
  if (tursoEnabled()) return initTurso(); // Turso: kiểm tra kết nối + tạo bảng nếu chưa có
  if (!g._mongoose) {
    g._mongoose = mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }).catch((e) => { g._mongoose = undefined; throw e; }); // lỗi thì lần sau thử lại, không cache promise hỏng
  }
  return g._mongoose;
}
