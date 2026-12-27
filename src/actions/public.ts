"use server";
import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { limitAttempts } from "@/lib/auth";
import { SERVICES, type RequestStatusName } from "@/lib/constants";
import { db } from "@/lib/db";
import { choice, digits, guard, text, UserError, type FormState } from "@/lib/form";
import { fmtDate, toDateInput } from "@/lib/format";
import { notifyNewRequest } from "@/lib/notify";

const plain = (name: string) => name.normalize("NFKD").toLowerCase().replace(/[^a-z]/g, "");

export async function submitRequest(_: FormState, fd: FormData) {
  return guard(async () => {
    if (fd.get("website")) return { success: "Terima kasih." }; // jebakan bot
    const name = text(fd, "name", "Nama", { max: 150 });
    const nik = digits(fd, "nik", "NIK", 16);
    const phone = text(fd, "phone", "Nomor kontak", { max: 30, optional: true }).replace(/[\s-]/g, "") || null;
    if (phone && !/^(\+62|0)\d{8,13}$/.test(phone)) throw new UserError("Nomor kontak tidak valid. Contoh: 081234567890.");
    const type = choice(fd, "type", "Jenis pelayanan", Object.keys(SERVICES));
    const purpose = text(fd, "purpose", "Keperluan", { max: 2500 });
    if (purpose.length < 5) throw new UserError("Keperluan terlalu pendek.");

    const succeeded = await limitAttempts("#ajukan", 20);
    const resident = await db.resident.findFirst({ where: { nik, archivedAt: null }, select: { id: true, name: true } });
    if (!resident || plain(resident.name) !== plain(name))
      throw new UserError("Permohonan belum dapat diterima. Periksa kembali nama dan NIK, atau hubungi RT untuk bantuan.");
    await succeeded();
    if ((await db.serviceRequest.count({ where: { nik, createdAt: { gte: new Date(Date.now() - 864e5) } } })) >= 5)
      throw new UserError("Permohonan terlalu banyak hari ini. Silakan coba lagi besok atau hubungi pengurus RT.");

    const code = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(4004)`; // nomor urut tidak boleh dobel
      const prefix = `SR-${toDateInput(new Date()).slice(0, 4)}-`;
      const last = await tx.serviceRequest.findFirst({ where: { code: { startsWith: prefix } }, orderBy: { code: "desc" }, select: { code: true } });
      const code = prefix + String(Number(last?.code.slice(prefix.length) ?? 0) + 1).padStart(6, "0");
      await tx.serviceRequest.create({ data: { code, name: resident.name, nik, residentId: resident.id, phone, type, purpose } });
      return code;
    });
    after(() => notifyNewRequest(type)); // setelah warga mendapat jawaban
    return { success: "Permohonan berhasil dikirim. Simpan kode ini baik-baik, karena hanya ditampilkan sekali.", code, codeLabel: "Kode pelacakan" };
  });
}

export type StatusState = {
  error?: string;
  found?: { type: string; status: RequestStatusName; date: string; note: string | null; number?: string; url?: string };
} | null;

export async function checkRequest(_: StatusState, fd: FormData): Promise<StatusState> {
  let found: NonNullable<StatusState>["found"];
  const failed = await guard(async () => {
    const code = text(fd, "code", "Kode pelacakan", { max: 20 }).toUpperCase();
    const nik = digits(fd, "nik", "NIK", 16);
    const succeeded = await limitAttempts("#cek", 20);
    const r = await db.serviceRequest.findFirst({ where: { code, nik }, include: { letters: { orderBy: { id: "desc" }, take: 1, select: { id: true, number: true } } } });
    if (!r) throw new UserError("Permohonan tidak ditemukan. Pastikan kode pelacakan dan NIK sama dengan saat pengajuan.");
    await succeeded();
    found = { type: r.type, status: r.status, date: fmtDate(r.createdAt), note: r.note };
    const letter = r.status === "SELESAI" ? r.letters[0] : undefined;
    if (!letter) return;
    const token = randomBytes(32).toString("base64url");
    await db.letterLink.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await db.letterLink.create({ data: { id: createHash("sha256").update(token).digest("hex"), letterId: letter.id, expiresAt: new Date(Date.now() + 5 * 60e3) } });
    found.number = letter.number;
    found.url = `/surat/${token}`;
  });
  return failed?.error ? { error: failed.error } : { found };
}
