"use server";
import { revalidatePath } from "next/cache";
import { authorize, logActivity } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { guard, mustId, text, UserError, whole, type FormState } from "@/lib/form";
import { fromDateInput, isMonth, monthName, toDateInput } from "@/lib/format";

const PAGE = "/admin/keuangan/iuran";
function monthOf(fd: FormData) {
  const m = text(fd, "month", "Bulan");
  if (!isMonth(m)) throw new UserError("Bulan tidak valid.");
  return m;
}

export async function setDuesAmount(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("finance");
    const value = String(whole(fd, "amount", "Jumlah iuran", 1, 100_000_000));
    await db.setting.upsert({ where: { key: "duesAmount" }, create: { key: "duesAmount", value }, update: { value } });
    await logActivity(user.name, `Mengatur iuran per bulan: Rp${Number(value).toLocaleString("id-ID")}`);
    revalidatePath(PAGE);
    return { success: "Tersimpan. Berlaku untuk pembayaran berikutnya." };
  });
}

export async function payDue(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("finance");
    const month = monthOf(fd);
    const amount = Number((await getSettings()).duesAmount);
    if (!amount) throw new UserError("Isi dulu jumlah iuran per bulan.");
    const due = await db.due.create({
      data: { householdId: mustId(fd), month, amount, recordedBy: user.name },
      include: { household: { select: { address: true } } },
    });
    await logActivity(user.name, `Mencatat iuran ${monthName(month)}: ${due.household.address}`);
    revalidatePath(PAGE);
  });
}

export async function cancelDue(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("finance");
    const id = mustId(fd);
    const due = await db.due.findUniqueOrThrow({ where: { id }, include: { household: { select: { address: true } } } });
    const { count } = await db.due.deleteMany({ where: { id, transactionId: null } });
    if (!count) throw new UserError("Iuran ini sudah disetor ke kas.");
    await logActivity(user.name, `Membatalkan iuran ${monthName(due.month)}: ${due.household.address}`);
    revalidatePath(PAGE);
  });
}

/** Menggabungkan iuran yang belum disetor menjadi satu transaksi kas. */
export async function depositDues(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await authorize("finance");
    const month = monthOf(fd);
    const total = await db.$transaction(async (tx) => {
      const t = await tx.transaction.create({
        data: { date: fromDateInput(toDateInput(new Date())), description: "", type: "MASUK", amount: 0, createdBy: user.name, status: can(user.role, "approve") ? "APPROVED" : "PENDING" },
      });
      // Klaim dulu, baru dijumlah, supaya dua klik bersamaan tidak menghitung dobel.
      const { count } = await tx.due.updateMany({ where: { month, transactionId: null }, data: { transactionId: t.id } });
      if (!count) throw new UserError("Tidak ada iuran yang perlu disetor.");
      const amount = (await tx.due.aggregate({ where: { transactionId: t.id }, _sum: { amount: true } }))._sum.amount!;
      await tx.transaction.update({ where: { id: t.id }, data: { amount, description: `Iuran Warga ${monthName(month)} (${count} KK)` } });
      return amount;
    });
    await logActivity(user.name, `Menyetor iuran ${monthName(month)} ke kas: Rp${total.toLocaleString("id-ID")}`);
    revalidatePath(PAGE);
    return { success: can(user.role, "approve") ? "Iuran sudah masuk kas." : "Setoran dikirim. Menunggu persetujuan Ketua RT." };
  });
}
