import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, PostAudit } from "@/lib/models";
import { getProject } from "@/lib/project";
import { placeholdersIn } from "@/lib/postAudit";

const MAX_URLS_PER_REQUEST = 10;
const err = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  await connectDB();
  const project = await getProject();
  const body = await req.json();

  switch (body.action) {
    case "analyze": { // {urls: string[]} — phân tích sâu các URL đã chọn (mỗi URL một job)
      const urls: string[] = [...new Set<string>((body.urls ?? []).filter((u: any) => typeof u === "string"))].slice(0, MAX_URLS_PER_REQUEST);
      if (!urls.length) return err("Chưa chọn URL nào");
      let n = 0;
      for (const url of urls) {
        if (await Job.exists({ agent: "post_audit", "input.url": url, status: { $in: ["queued", "running"] } })) continue;
        await Job.create({ agent: "post_audit", projectId: project._id, input: { url } });
        n++;
      }
      return NextResponse.json({ ok: true, queued: n });
    }
    case "save_addition": { // {id, index, html} — người duyệt sửa/điền số liệu thực tế
      const d = await PostAudit.findById(body.id);
      if (!d || !["proposed", "approved", "rejected", "failed"].includes(d.status)) return err("Không thể sửa kế hoạch này", 409);
      const i = Number(body.index);
      if (!Number.isInteger(i) || i < 0 || i >= d.additions.length || typeof body.html !== "string") return err("Dữ liệu không hợp lệ");
      d.additions[i] = { ...d.additions[i], html: body.html };
      d.markModified("additions");
      d.status = "proposed"; // sửa nội dung thì phải duyệt lại
      await d.save();
      return NextResponse.json({ ok: true, placeholders: placeholdersIn(body.html).length });
    }
    case "decide": { // {id, status: approved|rejected}
      if (!["approved", "rejected"].includes(body.status)) return err("status sai");
      const d = await PostAudit.findById(body.id);
      if (!d || !["proposed", "approved", "rejected", "failed"].includes(d.status)) return err("Không thể đổi trạng thái kế hoạch này", 409);
      if (body.status === "approved") {
        const left = placeholdersIn((d.additions || []).map((a: any) => a.html).join("\n")).length;
        if (left) return err(`Còn ${left} chỗ [CHÈN DỮ LIỆU THỰC TẾ] — điền số liệu thật hoặc xoá chỗ đó rồi mới duyệt`, 409);
        if (!(d.additions || []).length && !(d.title?.needed && d.title.proposal)) return err("Kế hoạch không có nội dung hay title để áp dụng", 409);
      }
      d.status = body.status;
      d.error = "";
      await d.save();
      return NextResponse.json({ ok: true });
    }
    case "apply": {
      const n = await PostAudit.countDocuments({ projectId: project._id, status: "approved" });
      if (!n) return err("Chưa có kế hoạch nào được phê duyệt", 409);
      if (await Job.exists({ agent: "post_audit_apply", status: { $in: ["queued", "running"] } })) return err("Đang có lượt áp dụng chạy, đợi xong rồi thử lại", 409);
      await Job.create({ agent: "post_audit_apply", projectId: project._id });
      return NextResponse.json({ ok: true, count: n });
    }
  }
  return err("action không hợp lệ");
}
