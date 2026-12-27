"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { logActivity, requireUser } from "@/lib/auth";
import { DEFAULT_SETTINGS, DOC_CATEGORIES, MARITAL, MAX_ADMINS, PHOTO_CATEGORY, POSITIONS, RELATIONS, SERVICES } from "@/lib/constants";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { choice, digits, guard, idOf, mustId, text, UserError, when, whenOptional, whole, type FormState } from "@/lib/form";
import { fromDateInput, fromDateTimeInput } from "@/lib/format";
import { hashPassword, verifyPassword } from "@/lib/password";
import { issueLetter } from "@/lib/letter";
import { sendAlert } from "@/lib/notify";
import { removeFile, saveUpload } from "@/lib/upload";

// ---------- Informasi ----------
export async function savePost(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    const data = {
      title: text(fd, "title", "Judul", { max: 150 }),
      type: choice(fd, "type", "Jenis", ["PENGUMUMAN", "INFORMASI", "KEGIATAN"]),
      date: when(fd, "date", "Tanggal", fromDateInput),
      content: text(fd, "content", "Isi", { max: 10000 }),
      status: choice(fd, "status", "Status", ["DRAFT", "PUBLISHED", "ARCHIVED"]),
    };
    if (id) await db.post.update({ where: { id }, data });
    else await db.post.create({ data: { ...data, createdBy: user.name } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} informasi: ${data.title}`);
    redirect("/admin/informasi?ok=simpan");
  });
}

export async function archivePost(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const post = await db.post.update({ where: { id: mustId(fd) }, data: { status: "ARCHIVED" } });
    await logActivity(user.name, `Mengarsipkan informasi: ${post.title}`);
    redirect("/admin/informasi?ok=arsip");
  });
}

export async function deletePost(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const post = await db.post.findUniqueOrThrow({ where: { id: mustId(fd) } });
    await db.post.delete({ where: { id: post.id } });
    await logActivity(user.name, `Menghapus informasi: ${post.title}`);
    redirect("/admin/informasi?ok=hapus");
  });
}

// ---------- Kegiatan ----------
export async function saveEvent(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    const data = {
      title: text(fd, "title", "Nama kegiatan", { max: 150 }),
      startsAt: when(fd, "startsAt", "Waktu", fromDateTimeInput),
      location: text(fd, "location", "Tempat", { max: 150, optional: true }),
      description: text(fd, "description", "Keterangan", { max: 5000, optional: true }),
      endsAt: whenOptional(fd, "endsAt", "Waktu selesai", fromDateTimeInput),
      status: choice(fd, "status", "Status", ["DRAFT", "PUBLISHED", "CANCELLED", "ARCHIVED"]),
    };
    if (data.endsAt && data.endsAt < data.startsAt) throw new UserError("Waktu selesai tidak boleh lebih awal dari waktu mulai.");
    const old = id ? await db.event.findUniqueOrThrow({ where: { id } }) : null;
    const imageId = (await saveUpload(fd, "image", { kind: "image" }))?.id;
    if (old) {
      await db.event.update({ where: { id: old.id }, data: { ...data, ...(imageId && { imageId }) } });
      if (imageId) await removeFile(old.imageId);
    } else await db.event.create({ data: { ...data, imageId, createdBy: user.name } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} kegiatan: ${data.title}`);
    redirect("/admin/informasi?tab=kegiatan&ok=simpan");
  });
}

export async function archiveEvent(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const event = await db.event.update({ where: { id: mustId(fd) }, data: { status: "ARCHIVED" } });
    await logActivity(user.name, `Mengarsipkan kegiatan: ${event.title}`);
    redirect("/admin/informasi?tab=kegiatan&ok=arsip");
  });
}

export async function deleteEvent(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const event = await db.event.findUniqueOrThrow({ where: { id: mustId(fd) } });
    await db.event.delete({ where: { id: event.id } });
    await removeFile(event.imageId);
    await logActivity(user.name, `Menghapus kegiatan: ${event.title}`);
    redirect("/admin/informasi?tab=kegiatan&ok=hapus");
  });
}

// ---------- Keuangan ----------
export async function saveTransaction(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    const data = {
      date: when(fd, "date", "Tanggal", fromDateInput),
      description: text(fd, "description", "Keterangan", { max: 1000 }),
      type: choice(fd, "type", "Jenis", ["MASUK", "KELUAR"]),
      amount: whole(fd, "amount", "Jumlah", 1, 1_000_000_000),
      category: text(fd, "category", "Kategori", { max: 100 }),
      status: "APPROVED" as const, // Admin IT mencatat langsung
    };
    if (id && (await db.due.count({ where: { transactionId: id } }))) throw new UserError("Transaksi ini berasal dari iuran warga. Hapus transaksinya, lalu setor ulang dari halaman Iuran.");
    if (id) await db.transaction.update({ where: { id }, data });
    else await db.transaction.create({ data: { ...data, createdBy: user.name } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} transaksi: ${data.description} (Rp${data.amount.toLocaleString("id-ID")})`);
    redirect("/admin/keuangan?ok=simpan");
  });
}

export async function deleteTransaction(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const tx = await db.transaction.findUniqueOrThrow({ where: { id: mustId(fd) } });
    await db.transaction.delete({ where: { id: tx.id } });
    await logActivity(user.name, `Menghapus transaksi: ${tx.description} (Rp${tx.amount.toLocaleString("id-ID")})`);
    redirect("/admin/keuangan?ok=hapus");
  });
}

/** Hanya sekali: baris kedua ditolak database. */
export async function setOpeningBalance(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const data = {
      amount: whole(fd, "amount", "Nominal saldo awal", 0, 2_000_000_000),
      date: when(fd, "date", "Tanggal", fromDateInput),
      note: text(fd, "note", "Keterangan", { max: 500, optional: true }) || null,
      createdBy: user.name,
    };
    if (await db.openingBalance.count()) throw new UserError("Saldo awal sudah pernah ditetapkan.");
    await db.openingBalance.create({ data: { id: 1, ...data } });
    await logActivity(user.name, `Menetapkan saldo awal kas: Rp${data.amount.toLocaleString("id-ID")}`);
    redirect("/admin/keuangan?ok=simpan");
  });
}

/** Untuk transaksi lama yang masih menunggu. */
export async function decide(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = mustId(fd);
    const status = choice(fd, "status", "Keputusan", ["APPROVED", "REJECTED"]);
    // Setoran iuran yang ditolak dilepas supaya bisa disetor ulang.
    if (status === "REJECTED") await db.due.updateMany({ where: { transactionId: id, transaction: { status: "PENDING" } }, data: { transactionId: null } });
    const tx = await db.transaction.update({ where: { id, status: "PENDING" }, data: { status } });
    await logActivity(user.name, `${status === "APPROVED" ? "Menyetujui" : "Menolak"} transaksi: ${tx.description}`);
    redirect("/admin/keuangan?ok=simpan");
  });
}

// ---------- Kependudukan ----------
export async function saveHousehold(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    const has = (key: string) => ({ ada: true, tidak: false })[String(fd.get(key))] ?? null;
    const data = {
      noKK: fd.get("noKK") ? digits(fd, "noKK", "No. KK", 16) : null,
      address: text(fd, "address", "Alamat", { max: 200 }),
      well: has("well"), bathroom: has("bathroom"), toilet: has("toilet"),
    };
    const saved = id ? await db.household.update({ where: { id }, data }) : await db.household.create({ data });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} data KK`);
    redirect(`/admin/kependudukan/kk/${saved.id}?ok=simpan`);
  });
}

export async function deleteHousehold(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = mustId(fd);
    if (await db.resident.count({ where: { householdId: id } })) throw new UserError("KK masih punya anggota (termasuk yang diarsipkan). Hapus permanen atau pindahkan anggotanya dulu.");
    if (await db.due.count({ where: { householdId: id } })) throw new UserError("KK ini punya catatan iuran, jadi tidak bisa dihapus.");
    await db.household.delete({ where: { id } });
    await logActivity(user.name, "Menghapus data KK");
    redirect("/admin/kependudukan?tab=kk&ok=hapus");
  });
}

export async function saveResident(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    // KK yang belum punya nomor dikenali dari id-nya.
    const household = fd.get("noKK")
      ? await db.household.findUnique({ where: { noKK: digits(fd, "noKK", "No. KK", 16) } })
      : await db.household.findFirst({ where: { id: Number(fd.get("householdId")) || 0, noKK: null } });
    if (!household) throw new UserError(fd.get("noKK") ? "No. KK belum terdaftar. Isi dulu nomornya di halaman KK." : "No. KK wajib diisi.");
    const birthDate = fd.get("birthDate") ? when(fd, "birthDate", "Tanggal lahir", fromDateInput) : null;
    if (birthDate && birthDate > new Date()) throw new UserError("Tanggal lahir tidak boleh di masa depan.");
    const optional = (key: string, label: string) => text(fd, key, label, { max: 100, optional: true }) || null;
    const data = {
      nik: fd.get("nik") ? digits(fd, "nik", "NIK", 16) : null,
      name: text(fd, "name", "Nama", { max: 100 }),
      gender: choice(fd, "gender", "Jenis kelamin", ["L", "P"]),
      relation: choice(fd, "relation", "Hubungan keluarga", RELATIONS),
      job: optional("job", "Pekerjaan"),
      birthPlace: optional("birthPlace", "Tempat lahir"),
      education: optional("education", "Pendidikan"),
      marital: fd.get("marital") ? choice(fd, "marital", "Status perkawinan", MARITAL) : null,
      income: fd.get("income") ? whole(fd, "income", "Penghasilan", 0, 2_000_000_000) : null,
      memberNo: fd.get("memberNo") ? whole(fd, "memberNo", "Nomor urut dalam KK", 1, 99) : null,
      newcomer: choice(fd, "newcomer", "Kelompok warga", ["tidak", "ya"]) === "ya",
      domiciled: choice(fd, "domiciled", "Tempat tinggal", ["ya", "merantau"]) === "ya",
      birthDate,
      householdId: household.id,
    };
    if (id) await db.resident.update({ where: { id }, data });
    else await db.resident.create({ data });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} warga: ${data.name}`);
    redirect(`/admin/kependudukan/kk/${household.id}?ok=simpan`);
  });
}

export async function archiveResident(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const restore = fd.get("restore") === "1";
    const r = await db.resident.update({ where: { id: mustId(fd) }, data: { archivedAt: restore ? null : new Date() } });
    await logActivity(user.name, `${restore ? "Memulihkan" : "Mengarsipkan"} warga: ${r.name}`);
    redirect(restore ? `/admin/kependudukan/kk/${r.householdId}?ok=simpan` : "/admin/kependudukan?tab=arsip&ok=arsip");
  });
}

export async function deleteResident(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const r = await db.resident.delete({ where: { id: mustId(fd), archivedAt: { not: null } } });
    await logActivity(user.name, `Menghapus permanen warga: ${r.name}`);
    redirect("/admin/kependudukan?tab=arsip&ok=hapus");
  });
}

/** Data contoh memakai NIK dan No. KK berawalan 0000, yang tidak mungkin dipakai warga asli. */
export async function deleteSamples(): Promise<FormState> {
  return guard(async () => {
    const user = await requireUser();
    const residents = await db.resident.deleteMany({ where: { nik: { startsWith: "0000" } } });
    const samples = { noKK: { startsWith: "0000" }, residents: { none: {} } };
    // KK contoh yang iurannya sudah dicatat dibiarkan supaya catatan uang tidak hilang.
    const households = await db.household.deleteMany({ where: { ...samples, dues: { none: {} } } });
    await logActivity(user.name, `Menghapus data contoh: ${residents.count} warga, ${households.count} KK`);
    redirect("/admin/kependudukan?ok=hapus");
  });
}

// ---------- Kepengurusan ----------
const ALL_POSITIONS: string[] = Object.values(POSITIONS).flat();

export async function saveOfficial(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    const old = id ? await db.official.findUniqueOrThrow({ where: { id } }) : null;
    const position = choice(fd, "position", "Jabatan", old ? [old.position, ...ALL_POSITIONS] : ALL_POSITIONS);
    const data = {
      name: text(fd, "name", "Nama", { max: 160 }),
      position,
      order: fd.get("order") ? whole(fd, "order", "Urutan", 0, 999) : ALL_POSITIONS.indexOf(position) + 1,
      termStart: whenOptional(fd, "termStart", "Mulai masa jabatan", fromDateInput),
      termEnd: whenOptional(fd, "termEnd", "Akhir masa jabatan", fromDateInput),
      duties: text(fd, "duties", "Tugas", { max: 2000, optional: true }) || null,
    };
    if (data.termStart && data.termEnd && data.termEnd < data.termStart) throw new UserError("Akhir masa jabatan tidak boleh sebelum tanggal mulai.");
    const photoId = (await saveUpload(fd, "photo", { kind: "image", isPublic: false }))?.id;
    if (old) {
      await db.official.update({ where: { id: old.id }, data: { ...data, ...(photoId && { photoId }) } });
      if (photoId) await removeFile(old.photoId);
    } else await db.official.create({ data: { ...data, photoId } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} pengurus: ${data.name} (${data.position})`);
    redirect("/admin/kepengurusan?ok=simpan");
  });
}

export async function archiveOfficial(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const archived = fd.get("restore") !== "1";
    const o = await db.official.update({ where: { id: mustId(fd) }, data: { archived } });
    await logActivity(user.name, `${archived ? "Mengarsipkan" : "Mengaktifkan kembali"} pengurus: ${o.name}`);
    redirect(`/admin/kepengurusan?ok=${archived ? "arsip" : "simpan"}`);
  });
}

export async function deleteOfficial(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const o = await db.official.delete({ where: { id: mustId(fd) } });
    await removeFile(o.photoId);
    await logActivity(user.name, `Menghapus pengurus: ${o.name}`);
    redirect("/admin/kepengurusan?ok=hapus");
  });
}

// ---------- Dokumentasi dan arsip ----------
export async function saveDocument(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = idOf(fd);
    const old = id ? await db.document.findUniqueOrThrow({ where: { id } }) : null;
    const data = {
      title: text(fd, "title", "Judul", { max: 180 }),
      category: choice(fd, "category", "Kategori", DOC_CATEGORIES),
      description: text(fd, "description", "Keterangan", { max: 1000, optional: true }) || null,
      status: choice(fd, "status", "Status", ["DRAFT", "PUBLISHED", "ARCHIVED"]),
      isPublic: choice(fd, "visibility", "Visibilitas", ["internal", "publik"]) === "publik",
    };
    const photo = data.category === PHOTO_CATEGORY;
    if (data.isPublic && !(photo && data.status === "PUBLISHED"))
      throw new UserError("Hanya Foto Kegiatan berstatus Terbit yang boleh Publik. Untuk yang lain, pilih Internal.");
    const isHero = data.isPublic && fd.get("isHero") === "on";
    if (old) {
      const file = await db.fileAsset.findUnique({ where: { id: old.fileId }, select: { mime: true } });
      if (photo && !file?.mime.startsWith("image/")) throw new UserError("Kategori Foto Kegiatan hanya untuk file gambar.");
      await db.$transaction([
        db.document.update({ where: { id: old.id }, data: { ...data, isHero } }),
        db.fileAsset.updateMany({ where: { id: old.fileId }, data: { isPublic: data.isPublic } }),
      ]);
    } else {
      const file = await saveUpload(fd, "file", { kind: photo ? "image" : "document", isPublic: data.isPublic });
      if (!file) throw new UserError("Pilih file dulu.");
      await db.document.create({ data: { ...data, isHero, fileId: file.id } });
    }
    await logActivity(user.name, `${old ? "Mengubah" : "Mengunggah"} dokumentasi: ${data.title}`);
    redirect("/admin/dokumentasi?ok=simpan");
  });
}

export async function archiveDocument(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const doc = await db.document.update({ where: { id: mustId(fd) }, data: { status: "ARCHIVED", isPublic: false, isHero: false } });
    await db.fileAsset.updateMany({ where: { id: doc.fileId }, data: { isPublic: false } });
    await logActivity(user.name, `Mengarsipkan dokumentasi: ${doc.title}`);
    redirect("/admin/dokumentasi?ok=arsip");
  });
}

export async function deleteDocument(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const doc = await db.document.delete({ where: { id: mustId(fd) } });
    await removeFile(doc.fileId);
    await logActivity(user.name, `Menghapus dokumentasi: ${doc.title}`);
    redirect("/admin/dokumentasi?ok=hapus");
  });
}

// ---------- Pelayanan ----------
export async function updateRequest(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const id = mustId(fd);
    const status = choice(fd, "status", "Status", ["BARU", "PERLU_PERBAIKAN", "DIPROSES", "SELESAI", "DITOLAK"]);
    const note = text(fd, "note", "Catatan", { max: 1500, optional: true }) || null;
    if (!note && (status === "PERLU_PERBAIKAN" || status === "DITOLAK")) throw new UserError("Catatan wajib diisi kalau permohonan perlu perbaikan atau ditolak.");
    const r = await db.serviceRequest.findUniqueOrThrow({ where: { id }, include: { letters: { select: { id: true } }, resident: { include: { household: true } } } });
    const letter = await db.$transaction(async (tx) => {
      let issued = null;
      if (status === "SELESAI" && !r.letters.length) {
        if (!r.resident) throw new UserError("Permohonan ini belum terhubung ke data warga. Klik Buat Surat dulu, lalu simpan lagi.");
        issued = await issueLetter(tx, { resident: r.resident, title: SERVICES[r.type] ?? r.type, purpose: r.purpose, requestId: id, createdBy: user.name, once: true });
      }
      await tx.serviceRequest.update({ where: { id }, data: { status, note } });
      return issued;
    });
    await logActivity(user.name, `Memperbarui permohonan ${r.code}${letter ? `, menerbitkan surat ${letter.number}` : ""}`);
    redirect(`/admin/pelayanan?ok=${letter ? "surat" : "simpan"}`);
  });
}

// ---------- Pengaturan ----------
export async function saveSettings(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const values: Record<string, string> = {};
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof typeof DEFAULT_SETTINGS)[]) {
      if (key === "logoId" || key === "duesAmount") continue;
      const required = key === "siteName" || key === "shortName";
      values[key] = text(fd, key, "Nama portal", { max: key === "profile" ? 5000 : 300, optional: !required });
    }
    for (const key of ["facebook", "youtube"])
      if (values[key] && !/^https:\/\/\S+$/.test(values[key])) throw new UserError("Link Facebook / YouTube harus diawali https://");
    if (values.whatsapp && !/^62\d{8,13}$/.test(values.whatsapp)) throw new UserError("WhatsApp diawali 62, tanpa spasi. Contoh: 6281234567890.");
    if (values.notifyWhatsapp && !/^62\d{8,13}$/.test(values.notifyWhatsapp)) throw new UserError("WhatsApp pemberitahuan diawali 62, tanpa spasi.");
    for (const key of ["email", "notifyEmail"])
      if (values[key] && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(values[key])) throw new UserError("Email tidak valid.");

    const logoId = (await saveUpload(fd, "logo", { kind: "image" }))?.id;
    if (logoId) {
      const old = await db.setting.findUnique({ where: { key: "logoId" } });
      await removeFile(old?.value);
      values.logoId = logoId;
    }
    await db.$transaction(
      Object.entries(values).map(([key, value]) => db.setting.upsert({ where: { key }, create: { key, value }, update: { value } })),
    );
    await logActivity(user.name, "Mengubah pengaturan portal");
    redirect("/admin/pengaturan?ok=simpan");
  });
}

export async function changePassword(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await requireUser();
    const next = text(fd, "next", "Password baru", { max: 200 });
    if (next.length < 8) throw new UserError("Password baru minimal 8 karakter.");
    const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
    if (!(await verifyPassword(text(fd, "current", "Password lama"), user.passwordHash))) throw new UserError("Password lama salah.");
    await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next), mustChange: false } });
    await db.session.deleteMany({ where: { userId: me.id } }); // semua perangkat harus login lagi
    await logActivity(me.name, "Mengganti password");
    redirect("/login?ok=password");
  });
}

const NIK_TAKEN = "NIK ini sudah dipakai akun lain.";

export async function changeLogin(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await requireUser();
    const nik = digits(fd, "nik", "NIK", 16);
    const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
    if (!(await verifyPassword(text(fd, "current", "Password"), user.passwordHash))) throw new UserError("Password salah.");
    if (await db.user.count({ where: { username: nik, id: { not: me.id } } })) throw new UserError(NIK_TAKEN);
    await db.user.update({ where: { id: me.id }, data: { username: nik } });
    await logActivity(me.name, "Mengganti NIK untuk login");
    return { success: "Tersimpan. Mulai sekarang login memakai NIK ini." };
  });
}

/** Kunci membuat dua klik bersamaan tidak bisa melewati batas jumlah akun. */
const withAdminSlot = <T>(run: (tx: Prisma.TransactionClient) => Promise<T>) =>
  db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4003)`;
    if ((await tx.user.count({ where: { active: true, role: "ADMIN_IT" } })) >= MAX_ADMINS)
      throw new UserError(`Maksimal ${MAX_ADMINS} akun Admin IT yang aktif. Nonaktifkan salah satu dulu.`);
    return run(tx);
  });

export async function createUser(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await requireUser();
    const name = text(fd, "name", "Nama", { max: 100 });
    const username = digits(fd, "nik", "NIK", 16);
    const password = text(fd, "password", "Password", { max: 200 });
    if (password.length < 8) throw new UserError("Password minimal 8 karakter.");
    if (await db.user.count({ where: { username } })) throw new UserError(NIK_TAKEN);
    const passwordHash = await hashPassword(password);
    await withAdminSlot((tx) => tx.user.create({ data: { name, username, role: "ADMIN_IT", mustChange: true, passwordHash } }));
    await logActivity(me.name, `Menambah akun: ${name}`);
    redirect("/admin/pengaturan?ok=simpan");
  });
}

export async function toggleUser(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await requireUser();
    const id = mustId(fd);
    if (id === me.id) throw new UserError("Akun sendiri tidak bisa dinonaktifkan.");
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    if (user.active) {
      await db.user.update({ where: { id }, data: { active: false } });
      await db.session.deleteMany({ where: { userId: id } });
    } else await withAdminSlot((tx) => tx.user.update({ where: { id }, data: { active: true, role: "ADMIN_IT" } }));
    await logActivity(me.name, `${user.active ? "Menonaktifkan" : "Mengaktifkan"} akun: ${user.name}`);
    redirect("/admin/pengaturan?ok=simpan");
  });
}

export async function resetPassword(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await requireUser();
    const id = mustId(fd);
    if (id === me.id) throw new UserError("Untuk akun sendiri, pakai Ganti Password.");
    const password = randomBytes(6).toString("base64url");
    const user = await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(password), mustChange: true } });
    await db.session.deleteMany({ where: { userId: id } });
    await db.loginAttempt.deleteMany({ where: { username: user.username } });
    await logActivity(me.name, `Mereset password akun: ${user.name}`);
    return { success: "Password baru dibuat. Catat sekarang, hanya tampil sekali.", code: password, codeLabel: "Password baru" };
  });
}

export async function testAlert() {
  return guard(async () => {
    await requireUser();
    const results = await sendAlert("Tes pemberitahuan", "Pemberitahuan dari portal RT sudah berfungsi.");
    if (results.length === 0) throw new UserError("Belum ada pemberitahuan yang aktif. Isi email atau WhatsApp di atas, lalu pasang kuncinya di server (lihat README).");
    const failed = results.filter((r) => !r.ok);
    if (failed.length) throw new UserError(failed.map((r) => `${r.via} gagal: ${r.reason}`).join(" "));
    return { success: `Terkirim lewat ${results.map((r) => r.via).join(" dan ")}.` };
  });
}
