"use server";
import { redirect } from "next/navigation";
import { authorize, logActivity } from "@/lib/auth";
import { GENDER_LABEL } from "@/lib/constants";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { guard, mustId, text, UserError, type FormState } from "@/lib/form";
import { fmtDate, toDateInput } from "@/lib/format";
import { letterNumber, type LetterData } from "@/lib/letter";

export async function createLetter(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const r = await db.resident.findUnique({ where: { id: mustId(fd) }, include: { household: true } });
    if (!r) throw new UserError("Data warga tidak ditemukan.");
    const requestId = Number(fd.get("requestId")) || null;
    if (requestId && !(await db.serviceRequest.count({ where: { id: requestId } }))) throw new UserError("Permohonan tidak ditemukan.");
    const [s, chief] = await Promise.all([
      getSettings(),
      db.official.findFirst({ where: { position: { equals: "Ketua RT", mode: "insensitive" } }, orderBy: { order: "asc" } }),
    ]);
    const now = new Date();
    const [year, month] = toDateInput(now).split("-").map(Number);
    const birthPlace = text(fd, "birthPlace", "Tempat lahir", { max: 100, optional: true });
    const title = text(fd, "title", "Judul surat", { max: 80 });
    const data: LetterData = {
      head: s.letterHead, place: s.letterPlace, date: fmtDate(now), chief: chief?.name ?? "", logoId: s.logoId,
      purpose: text(fd, "purpose", "Keperluan", { max: 1000 }),
      fields: [
        ["Nama", r.name],
        ["NIK", r.nik],
        ["No. KK", r.household.noKK],
        [birthPlace ? "Tempat, tgl lahir" : "Tanggal lahir", `${birthPlace ? `${birthPlace}, ` : ""}${fmtDate(r.birthDate)}`],
        ["Jenis kelamin", GENDER_LABEL[r.gender]],
        ["Pekerjaan", r.job ?? "-"],
        ["Alamat", r.household.address],
      ],
    };
    const last = await db.letter.aggregate({ where: { year }, _max: { seq: true } });
    const seq = (last._max.seq ?? 0) + 1;
    const number = text(fd, "number", "Nomor surat", { max: 80, optional: true }) || letterNumber(seq, s.letterCode, year, month);
    const letter = await db.letter.create({ data: { year, seq, number, title, name: r.name, data, requestId, createdBy: user.name } });
    await logActivity(user.name, `Membuat surat ${number} untuk ${r.name}`);
    redirect(`/admin/pelayanan/surat?baru=${letter.id}`);
  });
}

export async function deleteLetter(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const l = await db.letter.delete({ where: { id: mustId(fd) } });
    await logActivity(user.name, `Menghapus surat ${l.number}`);
    redirect("/admin/pelayanan/surat?ok=hapus");
  });
}
