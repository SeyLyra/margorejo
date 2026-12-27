import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { openFile } from "@/lib/upload";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = new Response("Tidak ditemukan", { status: 404 });
  const meta = await db.fileAsset.findUnique({ where: { id }, select: { isPublic: true } });
  if (!meta || (!meta.isPublic && !(await getUser()))) return missing;

  const file = await db.fileAsset.findUniqueOrThrow({ where: { id } });
  const body = await openFile(file);
  if (!body) return missing;
  const inline = file.mime.startsWith("image/") || file.mime === "application/pdf";
  return new Response(body, {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, "_")}`,
      // s-maxage: foto umum disajikan dari CDN, jadi kuota Blob tidak cepat habis.
      "Cache-Control": file.isPublic ? "public, max-age=3600, s-maxage=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
