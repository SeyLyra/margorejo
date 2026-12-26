import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = await db.fileAsset.findUnique({ where: { id }, select: { isPublic: true } });
  if (!meta || (!meta.isPublic && !(await getUser()))) return new Response("Tidak ditemukan", { status: 404 });

  const file = await db.fileAsset.findUniqueOrThrow({ where: { id } });
  const inline = file.mime.startsWith("image/");
  return new Response(file.data, {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name).replace(/['()*]/g, "_")}`,
      "Cache-Control": file.isPublic ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
