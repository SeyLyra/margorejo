import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { after } from "next/server";
import { getUser } from "@/lib/auth";
import { BLOB_PATH, hasBlob, removeUnused, UPLOAD_MAX } from "@/lib/upload";

/** Memberi izin sekali pakai supaya browser admin bisa mengirim file langsung ke Vercel Blob. */
export async function POST(request: Request) {
  if (!hasBlob() || !(await getUser())) return Response.json({ error: "Tidak diizinkan" }, { status: 403 });
  try {
    const body = (await request.json()) as HandleUploadBody;
    if (body.type !== "blob.generate-client-token") return Response.json({ error: "Tidak dikenal" }, { status: 400 });
    after(removeUnused);
    return Response.json(
      await handleUpload({
        body,
        request,
        onBeforeGenerateToken: async (pathname, kind) => {
          if (!BLOB_PATH.test(pathname)) throw new Error("Alamat file tidak valid");
          return { maximumSizeInBytes: UPLOAD_MAX[kind === "document" ? "document" : "image"], validUntil: Date.now() + 10 * 60e3 };
        },
      }),
    );
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
