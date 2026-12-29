import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { BridgeRequest } from "@/lib/models";
import { authorize, describeRequest, touchExecutor, type Kind } from "@/lib/bridge";

export const dynamic = "force-dynamic";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Phiên Claude Code xin việc kế tiếp (long-poll tối đa ~45s). Nhận việc là atomic: mỗi yêu cầu chỉ giao cho một phiên. */
export async function GET(req: Request) {
  if (!authorize(req)) return NextResponse.json({ error: "Không được phép" }, { status: 403 });
  await connectDB();
  const wait = Math.min(45, Math.max(0, Number(new URL(req.url).searchParams.get("wait") || 0)));
  const end = Date.now() + wait * 1000;
  for (;;) {
    await touchExecutor();
    const doc: any = await BridgeRequest.findOneAndUpdate(
      { status: "pending" },
      { status: "claimed", claimedAt: new Date() },
      { sort: { createdAt: 1 }, new: true, lean: true }
    );
    if (doc) {
      const d = describeRequest(doc.kind as Kind, doc.payload || {});
      return NextResponse.json({
        request: { id: String(doc._id), kind: doc.kind, payload: doc.payload, previousError: doc.previousError, ...d },
      });
    }
    if (Date.now() >= end) return NextResponse.json({ idle: true });
    await sleep(1000);
  }
}
