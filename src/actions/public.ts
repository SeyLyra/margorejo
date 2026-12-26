"use server";
import { randomInt } from "node:crypto";
import { after } from "next/server";
import { SERVICES } from "@/lib/constants";
import { db } from "@/lib/db";
import { choice, guard, text, UserError, type FormState } from "@/lib/form";
import { notifyNewRequest } from "@/lib/notify";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // tanpa huruf/angka yang mirip
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function submitRequest(_: FormState, fd: FormData) {
  return guard(async () => {
    if (fd.get("website")) return { success: "Terima kasih." }; // jebakan bot
    const phone = text(fd, "phone", "No. HP", { max: 20 }).replace(/[\s-]/g, "");
    if (!/^(\+62|0)\d{8,13}$/.test(phone)) throw new UserError("No. HP tidak valid. Contoh: 081234567890.");
    const data = {
      name: text(fd, "name", "Nama", { max: 100 }),
      phone,
      address: text(fd, "address", "Alamat", { max: 200 }),
      type: choice(fd, "type", "Jenis layanan", SERVICES),
      purpose: text(fd, "purpose", "Keperluan", { max: 1000 }),
    };
    const [mine, all] = await Promise.all([
      db.serviceRequest.count({ where: { phone, createdAt: { gte: new Date(Date.now() - 864e5) } } }),
      db.serviceRequest.count({ where: { createdAt: { gte: new Date(Date.now() - 36e5) } } }),
    ]);
    if (mine >= 5 || all >= 100) throw new UserError("Permohonan terlalu banyak. Silakan coba lagi nanti atau hubungi pengurus RT.");
    const { code } = await db.serviceRequest.create({ data: { ...data, code: newCode() } });
    after(() => notifyNewRequest(data.type)); // setelah warga mendapat jawaban
    return { success: "Permohonan terkirim. Simpan kode ini untuk mengecek status.", code, codeLabel: "Kode permohonan" };
  });
}
