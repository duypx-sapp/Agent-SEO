import { NextResponse } from "next/server";
import { getDemoState, getOfficeState } from "@/lib/office";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("demo") === "1") return NextResponse.json(getDemoState());
  try {
    return NextResponse.json(await getOfficeState());
  } catch (e: any) {
    return NextResponse.json({ error: `Không kết nối được MongoDB (${e.message})` }, { status: 500 });
  }
}
