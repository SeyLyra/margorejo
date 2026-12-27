"use server";
import { readSheet } from "read-excel-file/node";
import { logActivity, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { guard, UserError, type FormState } from "@/lib/form";
import { parseResidents, type ImportRow } from "@/lib/resident-import";

const plain = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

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
        const residents = await tx.resident.findMany({ select: { id: true, nik: true, name: true, birthDate: true, householdId: true } });
        const byNik = new Map(residents.flatMap((r) => (r.nik ? [[r.nik, r] as const] : [])));
        const used = new Set(rows.flatMap((r) => (r.nik && byNik.has(r.nik) ? [byNik.get(r.nik)!.id] : [])));
        // Tanpa NIK (di file atau di data lama), warga dicocokkan dari nama dan tanggal lahir supaya tidak dobel.
        const find = (r: ImportRow) => {
          const same = r.nik ? byNik.get(r.nik) : undefined;
          if (same) return same;
          const matches = residents.filter((o) => !used.has(o.id) && !(r.nik && o.nik) && plain(o.name) === plain(r.name));
          const match = matches.find((o) => o.birthDate?.getTime() === r.birthDate?.getTime()) ?? matches.find((o) => !o.birthDate || !r.birthDate);
          if (match) used.add(match.id);
          return match;
        };
        const items = rows.map((row) => ({ row, old: find(row) }));

        const families = new Map<string, typeof items>();
        for (const item of items) families.set(item.row.kk, [...(families.get(item.row.kk) ?? []), item]);
        const households = await tx.household.findMany({ select: { id: true, noKK: true } });
        const idOfKK = new Map(households.map((h) => [h.noKK, h.id]));
        const unnumbered = new Set(households.filter((h) => !h.noKK).map((h) => h.id));
        const target = new Map<string, number>();
        let newKK = 0;
        for (const [kk, members] of families) {
          const noKK = kk.startsWith("#") ? null : kk;
          const address = members[0].row.address;
          const home = Object.assign({}, ...members.map((m) => m.row.home));
          const id = noKK
            ? idOfKK.get(noKK) ?? members.find((m) => m.old && unnumbered.has(m.old.householdId))?.old!.householdId
            : members.find((m) => m.old)?.old!.householdId;
          if (!id) {
            target.set(kk, (await tx.household.create({ data: { noKK, address, ...home } })).id);
            newKK++;
            continue;
          }
          target.set(kk, id);
          unnumbered.delete(id);
          // Data KK lama hanya berubah kalau diminta.
          if (overwrite) await tx.household.update({ where: { id }, data: { ...home, ...(noKK && { noKK }) } });
        }
        const toData = ({ row: r }: (typeof items)[number]) => ({
          name: r.name, gender: r.gender, relation: r.relation, ...r.extra, archivedAt: null, householdId: target.get(r.kk)!,
          // Yang kosong di file tidak menghapus data lama.
          ...(r.nik && { nik: r.nik }), ...(r.birthDate && { birthDate: r.birthDate }),
        });
        const { count: added } = await tx.resident.createMany({ data: items.filter((i) => !i.old).map(toData) });
        const old = items.filter((i) => i.old);
        if (overwrite) for (const i of old) await tx.resident.update({ where: { id: i.old!.id }, data: toData(i) });
        return { newKK, added, old: old.length };
      },
      { timeout: 50_000, maxWait: 10_000 },
    );
    const summary = `${result.added} warga baru, ${result.newKK} KK baru, ${result.old} data lama ${overwrite ? "diperbarui" : "dilewati"}`;
    await logActivity(user.name, `Impor Excel: ${summary}`);
    return { success: `Impor selesai: ${summary}.` };
  });
}
