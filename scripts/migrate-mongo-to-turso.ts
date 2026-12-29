// Chuyển toàn bộ dữ liệu MongoDB → Turso (chạy một lần, có thể chạy lại: ghi đè theo _id nên không nhân đôi).
//   npx tsx --env-file=.env scripts/migrate-mongo-to-turso.ts            # chỉ so sánh số lượng, không ghi gì
//   npx tsx --env-file=.env scripts/migrate-mongo-to-turso.ts --apply    # ghi vào Turso và phản chiếu đúng MongoDB (xoá bản ghi chỉ có ở Turso)
// Cần MONGODB_URI (nguồn) và TURSO_DATABASE_URL + TURSO_AUTH_TOKEN (đích) trong .env. MongoDB chỉ được ĐỌC.
import mongoose from "mongoose";
import "../src/lib/db"; // nạp DNS công khai cho chuỗi mongodb+srv (giống app)
import { initTurso, tablesRegistry, tursoClient, tursoEnabled } from "../src/lib/turso";

const APPLY = process.argv.includes("--apply");
const BATCH_BYTES = 1_500_000;

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Thiếu MONGODB_URI");
  if (!tursoEnabled()) throw new Error("Thiếu TURSO_DATABASE_URL");
  await import("../src/lib/models"); // đăng ký model → tablesRegistry
  await initTurso();
  const turso = await tursoClient();
  const mongo = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 8000 }).asPromise();
  const byName = new Map(tablesRegistry.map((t) => [t.name, t]));

  const rows: { name: string; mongo: number; before: number; copied: number; removed: number; after: number }[] = [];
  for (const T of byName.values()) {
    const collName = (mongoose.models[T.name] as any).collection.name as string;
    const coll = mongo.collection(collName);
    const total = await coll.countDocuments();
    const before = Number((await turso.execute(`SELECT COUNT(*) AS n FROM "${T.table}"`)).rows[0].n);
    let copied = 0;
    let removed = 0;
    const mongoIds = new Set<string>();
    if (APPLY && total) {
      let batch: { sql: string; args: any[] }[] = [];
      let bytes = 0;
      const flush = async () => { if (batch.length) { await turso.batch(batch, "write"); copied += batch.length; batch = []; bytes = 0; } };
      for await (const doc of coll.find({})) {
        const raw = JSON.parse(JSON.stringify(doc)); // ObjectId → hex, Date → ISO
        delete raw.__v;
        mongoIds.add(String(raw._id));
        const data = JSON.stringify(raw);
        batch.push({
          sql: `INSERT OR REPLACE INTO "${T.table}" (id, data, createdAt, updatedAt) VALUES (?, ?, ?, ?)`,
          args: [String(raw._id), data, raw.createdAt ?? null, raw.updatedAt ?? null],
        });
        bytes += data.length;
        if (bytes > BATCH_BYTES || batch.length >= 100) await flush();
      }
      await flush();
    }
    if (APPLY) {
      // phản chiếu đúng MongoDB: xoá bản ghi chỉ có ở Turso (vd. Project mặc định/Knowledge nhập lại tự động trước khi chuyển)
      const ids = (await turso.execute(`SELECT id FROM "${T.table}"`)).rows.map((r: any) => String(r.id));
      const extra = ids.filter((id) => !mongoIds.has(id));
      for (let i = 0; i < extra.length; i += 100)
        await turso.batch(extra.slice(i, i + 100).map((id) => ({ sql: `DELETE FROM "${T.table}" WHERE id = ?`, args: [id] })), "write");
      removed = extra.length;
    }
    const after = Number((await turso.execute(`SELECT COUNT(*) AS n FROM "${T.table}"`)).rows[0].n);
    rows.push({ name: `${T.name} (${collName})`, mongo: total, before, copied, removed, after });
  }

  console.log(APPLY ? "KẾT QUẢ CHUYỂN DỮ LIỆU" : "XEM TRƯỚC (chưa ghi gì; thêm --apply để ghi)");
  console.table(rows);
  if (APPLY) {
    const bad = rows.filter((r) => r.after !== r.mongo);
    console.log(bad.length ? `⚠ ${bad.length} bảng lệch số lượng so với MongoDB: ${bad.map((b) => b.name).join(", ")}` : "✓ Số bản ghi mọi bảng Turso khớp đúng MongoDB.");
  }
  await mongo.close();
  process.exit(0);
}

main().catch((e) => { console.error("LỖI:", e.message); process.exit(1); });
