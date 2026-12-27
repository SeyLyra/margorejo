import "server-only";
import { del, get, list } from "@vercel/blob";
import { db } from "./db";
import { UserError } from "./form";

const MB = 1024 * 1024;
export type UploadKind = "image" | "document";
export const UPLOAD_MAX: Record<UploadKind, number> = { image: 5 * MB, document: 15 * MB };
export const BLOB_PATH = /^berkas\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Di Vercel, browser mengirim file langsung ke Blob. Tanpa Blob, file ikut formulir dan disimpan di database (maksimal 4 MB). */
export const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const uploadMax = (kind: UploadKind) => (hasBlob() ? UPLOAD_MAX[kind] : 4 * MB);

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

function check(head: Buffer, name: string, size: number, kind: UploadKind) {
  const mime = sniff(head, name);
  if (!mime || (kind === "image" && !mime.startsWith("image/")))
    throw new UserError(kind === "image" ? "Foto harus JPG, PNG, atau WebP." : "Dokumen harus PDF, DOCX, XLSX, atau gambar.");
  if (size > uploadMax(kind)) throw new UserError(`Ukuran file maksimal ${uploadMax(kind) / MB} MB.`);
  return mime;
}

async function firstBytes(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  let head = Buffer.alloc(0);
  while (head.length < 16) {
    const { done, value } = await reader.read();
    if (done) break;
    head = Buffer.concat([head, value]);
  }
  return head;
}

async function saveFromBlob(raw: string, opt: { kind: UploadKind; isPublic?: boolean }) {
  let ref: { path?: unknown; name?: unknown } = {};
  try { ref = JSON.parse(raw); } catch {}
  const path = String(ref?.path ?? ""), name = String(ref?.name ?? "file").slice(0, 150);
  const invalid = new UserError("File gagal diunggah. Pilih filenya lagi.");
  if (!hasBlob() || !BLOB_PATH.test(path) || (await db.fileAsset.count({ where: { blobPath: path } }))) throw invalid;
  // Cukup beberapa byte pertama, lalu unduhan diputus. Jangan pakai reader.cancel():
  // Next.js menggandakan isi fetch, jadi cancel() akan menunggu selamanya.
  const download = new AbortController();
  const res = await get(path, { access: "private", useCache: false, abortSignal: download.signal });
  if (res?.statusCode !== 200) throw invalid;
  try {
    const mime = check(await firstBytes(res.stream), name, res.blob.size, opt.kind);
    return { name, mime, size: res.blob.size, blobPath: path };
  } catch (e) {
    await del(path);
    throw e;
  } finally {
    download.abort();
  }
}

export async function saveUpload(fd: FormData, key: string, opt: { kind: UploadKind; isPublic?: boolean }) {
  const value = fd.get(key);
  let file;
  if (value instanceof File && value.size > 0) {
    const data = Buffer.from(await value.arrayBuffer());
    file = { name: value.name.slice(0, 150), mime: check(data, value.name, value.size, opt.kind), size: value.size, data };
  } else if (typeof value === "string" && value) file = await saveFromBlob(value, opt);
  else return null;
  return db.fileAsset.create({ data: { ...file, isPublic: opt.isPublic ?? true }, select: { id: true, mime: true } });
}

export async function removeFile(id: string | null | undefined) {
  const file = id ? await db.fileAsset.findUnique({ where: { id }, select: { blobPath: true } }) : null;
  if (!file) return;
  if (file.blobPath) await del(file.blobPath);
  await db.fileAsset.deleteMany({ where: { id: id! } });
}

/** Menghapus file yang sudah diunggah tapi formulirnya tidak pernah disimpan (lebih dari sehari). */
export async function removeUnused() {
  // Hanya di website asli: database percobaan tidak mengenal file milik website asli.
  if (process.env.VERCEL_ENV !== "production") return;
  const { blobs } = await list({ prefix: "berkas/", limit: 1000 });
  const old = blobs.filter((b) => b.uploadedAt.getTime() < Date.now() - 864e5).map((b) => b.pathname);
  if (!old.length) return;
  const used = new Set((await db.fileAsset.findMany({ where: { blobPath: { in: old } }, select: { blobPath: true } })).map((f) => f.blobPath));
  const unused = old.filter((p) => !used.has(p));
  if (unused.length) await del(unused);
}

/** Isi file, dari database atau dari Blob. */
export async function openFile(file: { data: Uint8Array<ArrayBuffer> | null; blobPath: string | null }): Promise<BodyInit | null> {
  if (file.data) return file.data;
  const res = file.blobPath ? await get(file.blobPath, { access: "private" }) : null;
  return res?.statusCode === 200 ? (res.stream as ReadableStream<Uint8Array<ArrayBuffer>>) : null;
}
