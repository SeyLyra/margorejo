import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { renderLetter, type LetterData } from "@/lib/letter";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const letter = (await getUser()) && Number.isSafeInteger(id) ? await db.letter.findUnique({ where: { id } }) : null;
  if (!letter) return new Response("Tidak ditemukan", { status: 404 });
  const pdf = await renderLetter(letter.title, letter.number, letter.data as unknown as LetterData);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="surat-${letter.number.replace(/[^\w.-]+/g, "-")}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
