import { NextResponse } from "next/server";
import { importKnowledge } from "@/lib/knowledge";

export async function POST() {
  try {
    return NextResponse.json(await importKnowledge());
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
