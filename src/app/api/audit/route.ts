import { NextResponse } from "next/server";
import { categoryOf } from "@/lib/categories";
import { connectDB } from "@/lib/db";
import { ChangeLog, Job, LinkProposal, PageDoc } from "@/lib/models";
import { parseGscCsv } from "@/lib/csv";
import { getProject } from "@/lib/project";

export async function POST(req: Request) {
  await connectDB();
  const project = await getProject();
  const body = await req.json();

  switch (body.action) {
    case "import": {
      let rows;
      try { rows = parseGscCsv(body.csv); } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
      const byUrl = new Map<string, any[]>();
      rows.forEach((r) => byUrl.set(r.url, [...(byUrl.get(r.url) || []), { q: r.q, position: r.position, impressions: r.impressions, clicks: r.clicks, ctr: r.ctr }]));
      for (const [url, queries] of byUrl)
        await PageDoc.updateOne({ projectId: project._id, url }, { $set: { queries }, $setOnInsert: { title: "" } }, { upsert: true });
      return NextResponse.json({ pages: byUrl.size, rows: rows.length });
    }
    case "gsc_sync": { // đọc GSC + GA4 qua Chrome thay cho nhập CSV; body.category = chuyên mục blog (trống = tất cả)
      const category = String(body.category ?? "");
      if (category && !categoryOf(category)) return NextResponse.json({ error: "Chuyên mục không hợp lệ" }, { status: 400 });
      if (await Job.exists({ agent: "gsc_sync", status: { $in: ["queued", "running"] } })) return NextResponse.json({ error: "Đang có lượt đồng bộ chạy" }, { status: 409 });
      await Job.create({ agent: "gsc_sync", projectId: project._id, input: { category } });
      return NextResponse.json({ ok: true });
    }
    case "propose":
      await Job.create({ agent: "audit", projectId: project._id });
      return NextResponse.json({ ok: true });
    case "decide": // {ids, status: approved|rejected}
      if (!["approved", "rejected"].includes(body.status)) return NextResponse.json({ error: "status sai" }, { status: 400 });
      await LinkProposal.updateMany({ _id: { $in: body.ids }, status: { $in: ["proposed", "approved", "rejected", "failed"] } }, { status: body.status, error: "" });
      return NextResponse.json({ ok: true });
    case "apply": {
      const n = await LinkProposal.countDocuments({ projectId: project._id, status: "approved" });
      if (!n) return NextResponse.json({ error: "Chưa có đề xuất nào được phê duyệt" }, { status: 409 });
      await Job.create({ agent: "audit_apply", projectId: project._id });
      return NextResponse.json({ ok: true, count: n });
    }
    case "rollback": {
      const c = await ChangeLog.findById(body.changeLogId);
      if (!c || c.rolledBack) return NextResponse.json({ error: "Không thể rollback" }, { status: 409 });
      await Job.create({ agent: "audit_rollback", projectId: project._id, input: { changeLogId: String(c._id) } });
      return NextResponse.json({ ok: true });
    }
  }
  return NextResponse.json({ error: "action không hợp lệ" }, { status: 400 });
}
