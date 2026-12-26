import "server-only";
import { db } from "./db";
import { UserError } from "./form";

const MAX = 4 * 1024 * 1024;
const OOXML: Record<string, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/** Jenis file dibaca dari isinya, bukan dari pengakuan browser. */
function sniff(b: Buffer, name: string) {
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  if (b.subarray(0, 4).toString("hex") === "504b0304") return OOXML[name.split(".").pop()!.toLowerCase()] ?? null;
  return null;
}

export async function saveUpload(fd: FormData, key: string, opt: { kind: "image" | "document"; isPublic?: boolean }) {
  const file = fd.get(key);
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX) throw new UserError("Ukuran file maksimal 4 MB.");
  const data = Buffer.from(await file.arrayBuffer());
  const mime = sniff(data, file.name);
  if (!mime || (opt.kind === "image" && !mime.startsWith("image/")))
    throw new UserError(opt.kind === "image" ? "Foto harus JPG, PNG, atau WebP." : "Dokumen harus PDF, DOCX, XLSX, atau gambar.");
  const saved = await db.fileAsset.create({
    data: { name: file.name.slice(0, 150), mime, size: file.size, data, isPublic: opt.isPublic ?? true },
    select: { id: true },
  });
  return saved.id;
}

export const removeFile = (id: string | null | undefined) =>
  id ? db.fileAsset.deleteMany({ where: { id } }) : Promise.resolve();
