import { connection } from "next/server";

import { db } from "@/lib/db";

/**
 * Cek kesehatan untuk skrip deploy dan pemantauan, tanpa kunci API.
 * Hanya melaporkan apakah aplikasi bisa menjangkau database; detail error tidak dikirim ke klien.
 */
export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers });
  } catch (error) {
    console.error("Cek kesehatan gagal:", error);
    return Response.json({ status: "error" }, { status: 503, headers });
  }
}
