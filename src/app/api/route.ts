import { NextResponse } from "next/server";

/** Basit sağlık kontrolü — uptime izleme için. */
export async function GET() {
  return NextResponse.json({ ok: true, service: "alkarisi-korkuevi" });
}
