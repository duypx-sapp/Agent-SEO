import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { BridgeRequest } from "@/lib/models";
import { authorize } from "@/lib/bridge";

export async function POST(req: Request) {
  if (!authorize(req)) return NextResponse.json({ error: "Không được phép" }, { status: 403 });
  await connectDB();
  const { id, result } = await req.json();
  const r: any = await BridgeRequest.findOneAndUpdate({ _id: id, status: "claimed" }, { status: "done", result }, { new: true });
  if (!r) return NextResponse.json({ error: "Yêu cầu không tồn tại hoặc đã đóng (có thể worker đã huỷ)" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
