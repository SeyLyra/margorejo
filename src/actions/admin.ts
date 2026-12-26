"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { authorize, getUser, logActivity, requireUser } from "@/lib/auth";
import { can, DEFAULT_SETTINGS, RELATIONS, type RoleName } from "@/lib/constants";
import { db } from "@/lib/db";
import { choice, digits, guard, idOf, mustId, text, UserError, when, whole, type FormState } from "@/lib/form";
import { fromDateInput, fromDateTimeInput } from "@/lib/format";
import { hashPassword, verifyPassword } from "@/lib/password";
import { sendAlert } from "@/lib/notify";
import { removeFile, saveUpload } from "@/lib/upload";

/** Data dari selain Ketua harus disetujui dulu sebelum tampil atau dihitung. */
const initialStatus = (role: RoleName) => (can(role, "approve") ? "APPROVED" : "PENDING") as "APPROVED" | "PENDING";

function assertDeletable(role: RoleName, status: string) {
  if (status === "APPROVED" && !can(role, "approve")) throw new UserError("Data yang sudah disetujui hanya bisa dihapus Ketua RT.");
}

// ---------- Informasi ----------
export async function savePost(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const id = idOf(fd);
    const data = {
      title: text(fd, "title", "Judul", { max: 150 }),
      type: choice(fd, "type", "Jenis", ["PENGUMUMAN", "INFORMASI", "KEGIATAN"]),
      date: when(fd, "date", "Tanggal", fromDateInput),
      content: text(fd, "content", "Isi", { max: 10000 }),
      status: initialStatus(user.role),
    };
    if (id) await db.post.update({ where: { id }, data });
    else await db.post.create({ data: { ...data, createdBy: user.name } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} informasi: ${data.title}`);
    redirect("/admin/informasi?ok=simpan");
  });
}

export async function deletePost(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const post = await db.post.findUniqueOrThrow({ where: { id: mustId(fd) } });
    assertDeletable(user.role, post.status);
    await db.post.delete({ where: { id: post.id } });
    await logActivity(user.name, `Menghapus informasi: ${post.title}`);
    redirect("/admin/informasi?ok=hapus");
  });
}

// ---------- Kegiatan ----------
export async function saveEvent(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const id = idOf(fd);
    const data = {
      title: text(fd, "title", "Nama kegiatan", { max: 150 }),
      startsAt: when(fd, "startsAt", "Waktu", fromDateTimeInput),
      location: text(fd, "location", "Tempat", { max: 150 }),
      description: text(fd, "description", "Keterangan", { max: 5000, optional: true }),
      status: initialStatus(user.role),
    };
    const old = id ? await db.event.findUniqueOrThrow({ where: { id } }) : null;
    const imageId = await saveUpload(fd, "image", { kind: "image" });
    if (old) {
      await db.event.update({ where: { id: old.id }, data: { ...data, ...(imageId && { imageId }) } });
      if (imageId) await removeFile(old.imageId);
    } else await db.event.create({ data: { ...data, imageId, createdBy: user.name } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} kegiatan: ${data.title}`);
    redirect("/admin/informasi?tab=kegiatan&ok=simpan");
  });
}

export async function deleteEvent(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const event = await db.event.findUniqueOrThrow({ where: { id: mustId(fd) } });
    assertDeletable(user.role, event.status);
    await db.event.delete({ where: { id: event.id } });
    await removeFile(event.imageId);
    await logActivity(user.name, `Menghapus kegiatan: ${event.title}`);
    redirect("/admin/informasi?tab=kegiatan&ok=hapus");
  });
}

// ---------- Keuangan ----------
export async function saveTransaction(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("finance");
    const id = idOf(fd);
    const data = {
      date: when(fd, "date", "Tanggal", fromDateInput),
      description: text(fd, "description", "Uraian", { max: 200 }),
      type: choice(fd, "type", "Jenis", ["MASUK", "KELUAR"]),
      amount: whole(fd, "amount", "Jumlah", 1, 1_000_000_000),
      status: initialStatus(user.role),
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
    const user = await authorize("finance");
    const tx = await db.transaction.findUniqueOrThrow({ where: { id: mustId(fd) } });
    assertDeletable(user.role, tx.status);
    await db.transaction.delete({ where: { id: tx.id } });
    await logActivity(user.name, `Menghapus transaksi: ${tx.description} (Rp${tx.amount.toLocaleString("id-ID")})`);
    redirect("/admin/keuangan?ok=hapus");
  });
}

// ---------- Persetujuan ----------
export async function decide(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("approve");
    const where = { id: mustId(fd), status: "PENDING" as const };
    const status = choice(fd, "status", "Keputusan", ["APPROVED", "REJECTED"]);
    const kind = choice(fd, "kind", "Data", ["post", "event", "transaction"]);
    const data = { status };
    // Setoran iuran yang ditolak dilepas supaya bisa disetor ulang.
    if (kind === "transaction" && status === "REJECTED") await db.due.updateMany({ where: { transactionId: where.id, transaction: { status: "PENDING" } }, data: { transactionId: null } });
    const name =
      kind === "post" ? (await db.post.update({ where, data })).title
      : kind === "event" ? (await db.event.update({ where, data })).title
      : (await db.transaction.update({ where, data })).description;
    await logActivity(user.name, `${status === "APPROVED" ? "Menyetujui" : "Menolak"}: ${name}`);
    redirect("/admin/persetujuan?ok=simpan");
  });
}

// ---------- Kependudukan ----------
export async function saveHousehold(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("residents");
    const id = idOf(fd);
    const data = { noKK: digits(fd, "noKK", "No. KK", 16), address: text(fd, "address", "Alamat", { max: 200 }) };
    const saved = id ? await db.household.update({ where: { id }, data }) : await db.household.create({ data });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} data KK`);
    redirect(`/admin/kependudukan/kk/${saved.id}?ok=simpan`);
  });
}

export async function deleteHousehold(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("residents");
    const id = mustId(fd);
    if (await db.resident.count({ where: { householdId: id } })) throw new UserError("KK masih punya anggota. Hapus atau pindahkan anggotanya dulu.");
    if (await db.due.count({ where: { householdId: id } })) throw new UserError("KK ini punya catatan iuran, jadi tidak bisa dihapus.");
    await db.household.delete({ where: { id } });
    await logActivity(user.name, "Menghapus data KK");
    redirect("/admin/kependudukan?tab=kk&ok=hapus");
  });
}

export async function saveResident(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("residents");
    const id = idOf(fd);
    const noKK = digits(fd, "noKK", "No. KK", 16);
    const household = await db.household.findUnique({ where: { noKK } });
    if (!household) throw new UserError("No. KK belum terdaftar. Tambahkan KK-nya dulu.");
    const birthDate = when(fd, "birthDate", "Tanggal lahir", fromDateInput);
    if (birthDate > new Date()) throw new UserError("Tanggal lahir tidak boleh di masa depan.");
    const data = {
      nik: digits(fd, "nik", "NIK", 16),
      name: text(fd, "name", "Nama", { max: 100 }),
      gender: choice(fd, "gender", "Jenis kelamin", ["L", "P"]),
      relation: choice(fd, "relation", "Hubungan keluarga", RELATIONS),
      job: text(fd, "job", "Pekerjaan", { max: 100, optional: true }) || null,
      domiciled: fd.get("domiciled") === "on",
      birthDate,
      householdId: household.id,
    };
    if (id) await db.resident.update({ where: { id }, data });
    else await db.resident.create({ data });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} warga: ${data.name}`);
    redirect(`/admin/kependudukan/kk/${household.id}?ok=simpan`);
  });
}

export async function deleteResident(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("residents");
    const r = await db.resident.delete({ where: { id: mustId(fd) } });
    await logActivity(user.name, `Menghapus warga: ${r.name}`);
    redirect(`/admin/kependudukan/kk/${r.householdId}?ok=hapus`);
  });
}

// ---------- Kepengurusan ----------
export async function saveOfficial(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const id = idOf(fd);
    const data = {
      name: text(fd, "name", "Nama", { max: 100 }),
      position: text(fd, "position", "Jabatan", { max: 100 }),
      order: whole(fd, "order", "Urutan", 0, 999),
    };
    const old = id ? await db.official.findUniqueOrThrow({ where: { id } }) : null;
    const photoId = await saveUpload(fd, "photo", { kind: "image" });
    if (old) {
      await db.official.update({ where: { id: old.id }, data: { ...data, ...(photoId && { photoId }) } });
      if (photoId) await removeFile(old.photoId);
    } else await db.official.create({ data: { ...data, photoId } });
    await logActivity(user.name, `${id ? "Mengubah" : "Menambah"} pengurus: ${data.name} (${data.position})`);
    redirect("/admin/kepengurusan?ok=simpan");
  });
}

export async function deleteOfficial(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const o = await db.official.delete({ where: { id: mustId(fd) } });
    await removeFile(o.photoId);
    await logActivity(user.name, `Menghapus pengurus: ${o.name}`);
    redirect("/admin/kepengurusan?ok=hapus");
  });
}

// ---------- Galeri & dokumen ----------
export async function addPhoto(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const title = text(fd, "title", "Judul foto", { max: 150 });
    const fileId = await saveUpload(fd, "file", { kind: "image" });
    if (!fileId) throw new UserError("Pilih foto dulu.");
    await db.photo.create({ data: { title, fileId, isHero: fd.get("isHero") === "on" } });
    await logActivity(user.name, `Mengunggah foto: ${title}`);
    redirect("/admin/galeri?ok=simpan");
  });
}

export async function toggleHero(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const photo = await db.photo.findUniqueOrThrow({ where: { id: mustId(fd) } });
    await db.photo.update({ where: { id: photo.id }, data: { isHero: !photo.isHero } });
    await logActivity(user.name, `Mengubah foto banner: ${photo.title}`);
    redirect("/admin/galeri?ok=simpan");
  });
}

export async function deletePhoto(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const photo = await db.photo.delete({ where: { id: mustId(fd) } });
    await removeFile(photo.fileId);
    await logActivity(user.name, `Menghapus foto: ${photo.title}`);
    redirect("/admin/galeri?ok=hapus");
  });
}

export async function addDocument(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const title = text(fd, "title", "Judul dokumen", { max: 150 });
    const isPublic = fd.get("isPublic") === "on";
    const fileId = await saveUpload(fd, "file", { kind: "document", isPublic });
    if (!fileId) throw new UserError("Pilih file dulu.");
    await db.document.create({ data: { title, fileId, isPublic } });
    await logActivity(user.name, `Mengunggah dokumen: ${title}`);
    redirect("/admin/galeri?tab=dokumen&ok=simpan");
  });
}

export async function deleteDocument(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const doc = await db.document.delete({ where: { id: mustId(fd) } });
    await removeFile(doc.fileId);
    await logActivity(user.name, `Menghapus dokumen: ${doc.title}`);
    redirect("/admin/galeri?tab=dokumen&ok=hapus");
  });
}

// ---------- Pelayanan ----------
export async function updateRequest(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("content");
    const status = choice(fd, "status", "Status", ["BARU", "DIPROSES", "SELESAI", "DITOLAK"]);
    const r = await db.serviceRequest.update({
      where: { id: mustId(fd) },
      data: {
        status,
        note: text(fd, "note", "Catatan", { max: 500, optional: true }) || null,
      },
    });
    await logActivity(user.name, `Memperbarui permohonan ${r.code}`);
    redirect("/admin/pelayanan?ok=simpan");
  });
}

// ---------- Pengaturan ----------
export async function saveSettings(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("settings");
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

    const logoId = await saveUpload(fd, "logo", { kind: "image" });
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

export async function createUser(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await authorize("settings");
    const username = text(fd, "username", "Username", { max: 50 }).toLowerCase();
    if (!/^[a-z0-9._-]{3,}$/.test(username)) throw new UserError("Username minimal 3 karakter: huruf, angka, titik, atau strip.");
    const password = text(fd, "password", "Password", { max: 200 });
    if (password.length < 8) throw new UserError("Password minimal 8 karakter.");
    const name = text(fd, "name", "Nama", { max: 100 });
    const role = choice(fd, "role", "Jabatan", ["KETUA", "SEKRETARIS", "BENDAHARA"]);
    await db.user.create({ data: { name, username, role, mustChange: true, passwordHash: await hashPassword(password) } });
    await logActivity(me.name, `Menambah akun: ${name}`);
    redirect("/admin/pengaturan?ok=simpan");
  });
}

export async function toggleUser(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await authorize("settings");
    const id = mustId(fd);
    if (id === (await getUser())?.id) throw new UserError("Akun sendiri tidak bisa dinonaktifkan.");
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    await db.user.update({ where: { id }, data: { active: !user.active } });
    if (user.active) await db.session.deleteMany({ where: { userId: id } });
    await logActivity(me.name, `${user.active ? "Menonaktifkan" : "Mengaktifkan"} akun: ${user.name}`);
    redirect("/admin/pengaturan?ok=simpan");
  });
}

export async function resetPassword(_: FormState, fd: FormData) {
  return guard(async () => {
    const me = await authorize("settings");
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
    await authorize("settings");
    const results = await sendAlert("Tes pemberitahuan", "Pemberitahuan dari portal RT sudah berfungsi.");
    if (results.length === 0) throw new UserError("Belum ada pemberitahuan yang aktif. Isi email atau WhatsApp di atas, lalu pasang kuncinya di server (lihat README).");
    const failed = results.filter((r) => !r.ok);
    if (failed.length) throw new UserError(failed.map((r) => `${r.via} gagal: ${r.reason}`).join(" "));
    return { success: `Terkirim lewat ${results.map((r) => r.via).join(" dan ")}.` };
  });
}
