"use server";
import { redirect } from "next/navigation";
import { logActivity, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { guard, mustId, text, UserError, type FormState } from "@/lib/form";
import { issueLetter } from "@/lib/letter";

export async function createLetter(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const resident = await db.resident.findUnique({ where: { id: mustId(fd) }, include: { household: true } });
    if (!resident) throw new UserError("Data warga tidak ditemukan.");
    const requestId = Number(fd.get("requestId")) || null;
    if (requestId && !(await db.serviceRequest.count({ where: { id: requestId } }))) throw new UserError("Permohonan tidak ditemukan.");
    const title = text(fd, "title", "Judul surat", { max: 80 });
    const purpose = text(fd, "purpose", "Keperluan", { max: 2500 });
    const number = text(fd, "number", "Nomor surat", { max: 80, optional: true });
    const letter = await db.$transaction((tx) => issueLetter(tx, { resident, title, purpose, number, requestId, createdBy: user.name }));
    await logActivity(user.name, `Membuat surat ${letter.number} untuk ${resident.name}`);
    redirect(`/admin/pelayanan/surat?baru=${letter.id}`);
  });
}

export async function deleteLetter(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const l = await db.letter.delete({ where: { id: mustId(fd) } });
    await logActivity(user.name, `Menghapus surat ${l.number}`);
    redirect("/admin/pelayanan/surat?ok=hapus");
  });
}
