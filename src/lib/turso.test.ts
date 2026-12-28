// Kiểm tra lớp tương thích Mongoose trên libSQL bằng một file DB tạm (cùng engine với Turso).
import test, { before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.TURSO_DATABASE_URL = "file:" + join(mkdtempSync(join(tmpdir(), "turso-test-")), "t.db");
delete process.env.TURSO_AUTH_TOKEN;

let m: typeof import("./models");
let connectDB: typeof import("./db").connectDB;
before(async () => {
  m = await import("./models");
  ({ connectDB } = await import("./db"));
  await connectDB();
});

test("create gán _id 24 ký tự hex, giá trị mặc định và createdAt kiểu Date khi đọc lại", async () => {
  const j = await m.Job.create({ agent: "research", input: { url: "https://a/x" } });
  assert.match(String(j._id), /^[a-f0-9]{24}$/);
  const back = await m.Job.findById(j._id).lean();
  assert.equal(back.status, "queued");
  assert.ok(back.createdAt instanceof Date);
  assert.deepEqual(back.input, { url: "https://a/x" });
});

test("find: lọc đẳng thức, $in, $ne, $exists, đường dẫn con; sort + limit", async () => {
  await m.Job.create([{ agent: "w", status: "done" }, { agent: "w", status: "failed" }, { agent: "z", status: "done", input: { n: 3 } }]);
  assert.equal((await m.Job.find({ agent: "w" }).lean()).length, 2);
  assert.equal((await m.Job.find({ agent: "w", status: { $in: ["failed", "x"] } }).lean()).length, 1);
  assert.equal((await m.Job.find({ agent: { $in: ["w", "z"] }, status: { $ne: "failed" } }).lean()).length, 2);
  assert.equal((await m.Job.find({ agent: "z", "input.n": 3 }).lean()).length, 1);
  assert.equal((await m.Job.find({ agent: "z", error: { $exists: false } }).lean()).length, 1);
  const two = await m.Job.find({ agent: { $in: ["w", "z"] } }).sort({ agent: -1 }).limit(2).lean();
  assert.deepEqual(two.map((x: any) => x.agent), ["z", "w"]);
});

test("findOne/findById không có thì trả null; id sai định dạng không làm hỏng truy vấn", async () => {
  assert.equal(await m.Job.findOne({ agent: "khong-co" }).lean(), null);
  assert.equal(await m.Job.findById("6b322e465085084a66975eca").lean(), null);
  assert.equal(await m.Job.findById(undefined), null);
  assert.equal(await m.Job.findById("abc"), null);
});

test("lọc theo ngày: $lte với Date so đúng thứ tự thời gian", async () => {
  const past = await m.Measurement.create({ window: 7, status: "scheduled", dueAt: new Date("2020-01-01T00:00:00Z") });
  await m.Measurement.create({ window: 30, status: "scheduled", dueAt: new Date("2999-01-01T00:00:00Z") });
  const due = await m.Measurement.find({ status: "scheduled", dueAt: { $lte: new Date() } }).lean();
  assert.deepEqual(due.map((d: any) => String(d._id)), [String(past._id)]);
  assert.ok(due[0].dueAt instanceof Date);
});

test("lọc trên mảng: Lesson.find({appliesTo}) khớp khi mảng chứa giá trị", async () => {
  await m.Lesson.create({ pattern: "p1", appliesTo: ["writer", "seo_qa"] });
  await m.Lesson.create({ pattern: "p2", appliesTo: ["research"] });
  assert.deepEqual((await m.Lesson.find({ appliesTo: "seo_qa" }).lean()).map((l: any) => l.pattern), ["p1"]);
});

test("updateMany trả modifiedCount đúng và chỉ sửa bản ghi khớp; không khớp thì 0", async () => {
  await m.LinkProposal.create([{ sourceUrl: "a", status: "proposed" }, { sourceUrl: "b", status: "proposed" }, { sourceUrl: "c", status: "applied" }]);
  const r = await m.LinkProposal.updateMany({ status: "proposed" }, { status: "approved", error: "" });
  assert.equal(r.modifiedCount, 2);
  assert.equal((await m.LinkProposal.find({ status: "approved" }).lean()).length, 2);
  assert.equal((await m.LinkProposal.updateMany({ status: "nope" }, { status: "x" })).modifiedCount, 0);
});

test("upsert: tạo mới với $setOnInsert + $set, lần hai chỉ cập nhật", async () => {
  const f = { projectId: "6b095ba7ce5d084fbc31dc67", url: "https://s/u" };
  await m.PageDoc.updateOne(f, { $set: { title: "A" }, $setOnInsert: { queries: [] } }, { upsert: true });
  await m.PageDoc.updateOne(f, { $set: { title: "B" }, $setOnInsert: { queries: [{ q: "x" }] } }, { upsert: true });
  const all = await m.PageDoc.find({ url: "https://s/u" }).lean();
  assert.equal(all.length, 1);
  assert.equal(all[0].title, "B");
  assert.deepEqual(all[0].queries, []);
});

test("$push thêm vào mảng log của Job", async () => {
  const j = await m.Job.create({ agent: "p" });
  await m.Job.updateOne({ _id: j._id }, { $push: { log: "dòng 1" } });
  await m.Job.updateOne({ _id: j._id }, { $push: { log: "dòng 2" } });
  assert.deepEqual((await m.Job.findById(j._id).lean()).log, ["dòng 1", "dòng 2"]);
});

test("doc.save chỉ ghi trường đã sửa, không đè thay đổi đồng thời ở trường khác", async () => {
  const p = await m.Project.create({ name: "P", domain: "d" });
  const topic = await m.Topic.create({ projectId: p._id, keyword: "k", category: "CFA" });
  const mine = await m.Topic.findById(topic._id); // tiến trình A đọc
  await m.Topic.updateOne({ _id: topic._id }, { note: "do tiến trình B ghi" }); // tiến trình B sửa trường khác
  mine.stage = "writer";
  await mine.save();
  const now = await m.Topic.findById(topic._id).lean();
  assert.equal(now.stage, "writer");
  assert.equal(now.note, "do tiến trình B ghi");
  assert.ok(now.updatedAt instanceof Date);
});

test("findOneAndUpdate nhận việc nguyên tử: 5 người tranh 2 job → đúng 2 người nhận, không trùng", async () => {
  await m.Job.deleteMany({ agent: "claim-test" });
  await m.Job.create([{ agent: "claim-test" }, { agent: "claim-test" }]);
  const got = await Promise.all(Array.from({ length: 5 }, () => m.Job.findOneAndUpdate({ agent: "claim-test", status: "queued" }, { status: "running" }, { sort: { createdAt: 1 }, new: true })));
  const ids = got.filter(Boolean).map((d: any) => String(d._id));
  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2);
});

test("countDocuments, exists, deleteMany", async () => {
  await m.Claim.create([{ flag: "ok" }, { flag: "ok" }, { flag: "stale" }]);
  assert.equal(await m.Claim.countDocuments({ flag: "ok" }), 2);
  assert.ok(await m.Claim.exists({ flag: "stale" }));
  assert.equal(await m.Claim.exists({ flag: "zzz" }), null);
  assert.equal((await m.Claim.deleteMany({ flag: "ok" })).deletedCount, 2);
  assert.equal(await m.Claim.countDocuments({ flag: "ok" }), 0);
});

test("aggregate: $group đếm theo nhóm ghép, $cond/$gte, $avg/$subtract, $first sau $sort", async () => {
  await m.QAReview.deleteMany({});
  await m.Job.deleteMany({ agent: { $in: ["ag1", "ag2"] } });
  const t0 = new Date("2026-01-01T00:00:00Z");
  await m.Job.create([
    { agent: "ag1", status: "done", startedAt: t0, finishedAt: new Date(+t0 + 4000) },
    { agent: "ag1", status: "done", startedAt: t0, finishedAt: new Date(+t0 + 8000) },
    { agent: "ag1", status: "failed" },
    { agent: "ag2", status: "done", startedAt: t0, finishedAt: new Date(+t0 + 1000) },
  ]);
  const grp = await m.Job.aggregate([{ $match: { agent: { $in: ["ag1", "ag2"] } } }, { $group: { _id: { agent: "$agent", status: "$status" }, n: { $sum: 1 }, recent: { $sum: { $cond: [{ $gte: ["$createdAt", new Date("2000-01-01")] }, 1, 0] } } } }]);
  const key = (r: any) => `${r._id.agent}/${r._id.status}`;
  assert.deepEqual(Object.fromEntries(grp.map((r: any) => [key(r), [r.n, r.recent]])), { "ag1/done": [2, 2], "ag1/failed": [1, 1], "ag2/done": [1, 1] });
  const avg = await m.Job.aggregate([{ $match: { agent: { $in: ["ag1", "ag2"] }, status: "done", startedAt: { $ne: null }, finishedAt: { $ne: null } } }, { $group: { _id: "$agent", ms: { $avg: { $subtract: ["$finishedAt", "$startedAt"] } } } }]);
  assert.deepEqual(Object.fromEntries(avg.map((r: any) => [r._id, r.ms])), { ag1: 6000, ag2: 1000 });
  const last = await m.Job.aggregate([{ $match: { agent: "ag1" } }, { $sort: { createdAt: -1 } }, { $group: { _id: "$agent", at: { $first: "$createdAt" }, status: { $first: "$status" } } }]);
  assert.equal(last.length, 1);
  assert.ok(last[0].at instanceof Date);
});

test("aggregate $project với $strLenCP (kích thước nội dung) và $sort", async () => {
  await m.KnowledgeDoc.deleteMany({});
  await m.KnowledgeDoc.create([{ product: "cfa", title: "b", content: "12345" }, { product: "cfa", title: "a", content: "xyz" }]);
  const r = await m.KnowledgeDoc.aggregate([{ $project: { product: 1, title: 1, size: { $strLenCP: "$content" } } }, { $sort: { product: 1, title: 1 } }]);
  assert.deepEqual(r.map((x: any) => [x.title, x.size]), [["a", 3], ["b", 5]]);
});

test("select loại trường nặng khỏi kết quả lean", async () => {
  const d = await m.KnowledgeDoc.find({ product: "cfa" }).select("title").lean();
  assert.deepEqual(Object.keys(d[0]).sort(), ["_id", "title"]);
  const noContent = await m.KnowledgeDoc.find({ product: "cfa" }).select("-content").lean();
  assert.equal("content" in noContent[0], false);
});

test("toán tử chưa hỗ trợ báo lỗi rõ ràng thay vì trả sai kết quả", async () => {
  await assert.rejects(async () => await m.Job.find({ agent: { $regex: "x" } }).lean(), /chưa được hỗ trợ/);
  await assert.rejects(async () => await m.Job.updateOne({ agent: "x" }, { $rename: { a: "b" } }), /chưa được hỗ trợ/);
});
