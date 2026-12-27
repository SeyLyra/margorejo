"use server";
import { readSheet } from "read-excel-file/node";
import { logActivity, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { guard, UserError, type FormState } from "@/lib/form";
import { parseResidents } from "@/lib/resident-import";

export async function importResidents(_: FormState, fd: FormData) {
  return guard(async () => {
    const user = await requireUser();
    const file = fd.get("file");
    if (!(file instanceof File) || !file.size) throw new UserError("Pilih file Excel dulu.");
    if (file.size > 4 * 1024 * 1024) throw new UserError("Ukuran file maksimal 4 MB.");
    let sheet: unknown[][];
    try {
      sheet = await readSheet(Buffer.from(await file.arrayBuffer()));
    } catch {
      throw new UserError("File tidak bisa dibaca. Simpan sebagai Excel (.xlsx) lalu coba lagi.");
    }
    const { rows, errors } = parseResidents(sheet);
    if (errors.length)
      throw new UserError(`Belum ada data yang disimpan. Perbaiki dulu:\n${errors.slice(0, 15).join("\n")}${errors.length > 15 ? `\n…dan ${errors.length - 15} kesalahan lain.` : ""}`);

    const overwrite = fd.get("overwrite") === "on";
    const result = await db.$transaction(
      async (tx) => {
        const addresses = new Map(rows.map((r) => [r.noKK, r.address]));
        const known = new Set((await tx.household.findMany({ where: { noKK: { in: [...addresses.keys()] } }, select: { noKK: true } })).map((h) => h.noKK));
        const { count: newKK } = await tx.household.createMany({
          data: [...addresses].map(([noKK, address]) => ({ noKK, address })),
          skipDuplicates: true,
        });
        const households = await tx.household.findMany({ where: { noKK: { in: [...addresses.keys()] } }, select: { id: true, noKK: true } });
        const idOfKK = new Map(households.map((h) => [h.noKK, h.id]));
        const existing = new Set((await tx.resident.findMany({ where: { nik: { in: rows.map((r) => r.nik) } }, select: { nik: true } })).map((r) => r.nik));
        const toData = (r: (typeof rows)[number]) => ({
          nik: r.nik, name: r.name, gender: r.gender, birthDate: r.birthDate, relation: r.relation,
          ...r.extra, archivedAt: null, householdId: idOfKK.get(r.noKK)!,
        });
        const { count: added } = await tx.resident.createMany({ data: rows.filter((r) => !existing.has(r.nik)).map(toData) });
        const old = rows.filter((r) => existing.has(r.nik));
        if (overwrite) for (const r of old) await tx.resident.update({ where: { nik: r.nik }, data: toData(r) });
        // Data rumah diisi kalau ada di file; data KK lama hanya berubah kalau diminta.
        const homes = new Map<string, object>();
        for (const r of rows) homes.set(r.noKK, { ...homes.get(r.noKK), ...r.home });
        for (const [noKK, home] of homes)
          if (Object.keys(home).length && (overwrite || !known.has(noKK))) await tx.household.update({ where: { noKK }, data: home });
        return { newKK, added, old: old.length };
      },
      { timeout: 50_000, maxWait: 10_000 },
    );
    const summary = `${result.added} warga baru, ${result.newKK} KK baru, ${result.old} data lama ${overwrite ? "diperbarui" : "dilewati"}`;
    await logActivity(user.name, `Impor Excel: ${summary}`);
    return { success: `Impor selesai: ${summary}.` };
  });
}
