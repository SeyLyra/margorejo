import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { letterResponse } from "@/lib/letter";

/** Surat untuk warga. Tautannya dibuat setelah kode dan NIK cocok, dan berlaku 5 menit. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const id = createHash("sha256").update((await params).token).digest("hex");
  const link = await db.letterLink.findUnique({ where: { id }, include: { letter: true } });
  if (!link || link.expiresAt < new Date())
    return new Response("Tautan surat sudah tidak berlaku. Buka lagi halaman Pelayanan, lalu cek status permohonan Anda.", {
      status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  return letterResponse(link.letter, new URL(req.url).searchParams.has("unduh"));
}
