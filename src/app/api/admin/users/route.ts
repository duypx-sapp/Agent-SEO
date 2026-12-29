import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { getCurrentUser, dropUserCache } from "@/lib/currentUser";
import { validateAdminChange } from "@/lib/access";

export const dynamic = "force-dynamic";

const pub = (u: any) => ({ id: String(u._id), email: u.email, name: u.name || "", image: u.image || "", role: u.role, status: u.status, lastLoginAt: u.lastLoginAt, createdAt: u.createdAt });

async function requireAdmin() {
  const me = await getCurrentUser();
  return me && me.status === "active" && me.role === "admin" ? me : null;
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Chỉ Admin được thực hiện" }, { status: 403 });
  await connectDB();
  const users: any[] = await User.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ users: users.map(pub) });
}

/** Admin duyệt tài khoản và phân quyền: { id, role?: "editor"|"viewer", status?: "pending"|"active"|"blocked" } */
export async function PATCH(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Chỉ Admin được thực hiện" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  await connectDB();
  const target: any = body?.id ? await User.findById(String(body.id)).lean() : null;
  if (!target) return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
  const v = validateAdminChange(target, process.env.ADMIN_EMAIL, { role: body.role, status: body.status });
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const set: any = {};
  if (v.role) set.role = v.role;
  if (v.status) set.status = v.status;
  await User.updateOne({ _id: target._id }, { $set: set });
  dropUserCache(target.email);
  const updated: any = await User.findById(target._id).lean();
  return NextResponse.json({ user: pub(updated) });
}
