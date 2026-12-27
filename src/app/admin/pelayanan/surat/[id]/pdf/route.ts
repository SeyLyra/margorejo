import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { letterResponse } from "@/lib/letter";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const letter = (await getUser()) && Number.isSafeInteger(id) ? await db.letter.findUnique({ where: { id } }) : null;
  return letter ? letterResponse(letter) : new Response("Tidak ditemukan", { status: 404 });
}
