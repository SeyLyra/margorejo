import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import writeExcelFile from "write-excel-file/node";
import { getUser, logActivity } from "@/lib/auth";
import { BACKUP_DONE, BACKUP_TABLES, BACKUP_VERSION, backupPath } from "@/lib/backup";
import { db } from "@/lib/db";
import { fmtShort, toDateInput } from "@/lib/format";
import { COLUMNS } from "@/lib/resident-import";
import { openFile } from "@/lib/upload";

export const maxDuration = 300;

const README = `CADANGAN PORTAL RT

data-rt.xlsx  : data warga dan kas, bisa dibuka di Excel. Lembar pertama memakai kolom yang sama dengan Impor Excel.
data.json     : salinan lengkap semua data, untuk memulihkan website.
berkas/       : semua foto dan dokumen.

Untuk memulihkan atau pindah server, lihat bagian "Cadangan dan pindah server" di README website.
Password tidak ikut dicadangkan.

RAHASIA: berisi NIK dan data pribadi warga. Simpan di tempat aman dan jangan dibagikan.
`;

const readAll = () =>
  db.$transaction(
    async (tx) => {
      const tables: Record<string, Record<string, unknown>[]> = {};
      for (const name of BACKUP_TABLES) {
        const model = tx[(name[0].toLowerCase() + name.slice(1)) as "user"];
        const omit = name === "User" ? { passwordHash: true } : name === "FileAsset" ? { data: true } : undefined;
        tables[name] = await model.findMany({ omit } as object);
      }
      const residents = await tx.resident.findMany({ include: { household: true }, orderBy: [{ householdId: "asc" }, { memberNo: { sort: "asc", nulls: "last" } }, { id: "asc" }] });
      const money = await tx.transaction.findMany({ orderBy: [{ date: "asc" }, { id: "asc" }] });
      const files = await tx.fileAsset.findMany({ select: { id: true, name: true }, orderBy: { createdAt: "asc" } });
      return { tables, residents, money, files };
    },
    { isolationLevel: "RepeatableRead", timeout: 60_000, maxWait: 10_000 },
  );

type Snapshot = Awaited<ReturnType<typeof readAll>>;

async function excel({ residents, money }: Snapshot) {
  const text = (value: string | number | null) => ({ value: value === null ? "" : String(value), type: String, format: "@" });
  const head = (names: readonly string[]) => names.map((value) => ({ value, type: String, fontWeight: "bold" as const }));
  const have = (v: boolean | null) => text(v === null ? null : v ? "Ada" : "Tidak");
  const status = { PENDING: "Menunggu", APPROVED: "Disetujui", REJECTED: "Ditolak" };
  const wide = (n: number) => Array.from({ length: n }, () => ({ width: 20 }));
  return writeExcelFile([
    {
      sheet: "Data Warga", columns: wide(COLUMNS.length + 1),
      data: [head([...COLUMNS, "Diarsipkan"]), ...residents.map((r) => [
        text(r.household.noKK), text(r.household.address), text(r.nik), text(r.name), text(r.gender), text(r.birthDate && fmtShort(r.birthDate)), text(r.relation), text(r.job),
        text(r.domiciled ? "Ya" : "Merantau"), text(r.newcomer ? "Pendatang" : "Margorejo"), text(r.memberNo), text(r.birthPlace), text(r.marital), text(r.education), text(r.income),
        have(r.household.well), have(r.household.bathroom), have(r.household.toilet), text(r.archivedAt && fmtShort(r.archivedAt)),
      ])],
    },
    {
      sheet: "Keuangan", columns: wide(6),
      data: [head(["Tanggal", "Kategori", "Uraian", "Jenis", "Jumlah", "Status"]), ...money.map((t) => [
        text(fmtShort(t.date)), text(t.category), text(t.description), text(t.type === "MASUK" ? "Masuk" : "Keluar"), { value: t.amount, type: Number }, text(status[t.status]),
      ])],
    },
  ]).toBuffer();
}

/** ZIP dibuat sambil dikirim, jadi besar foto tidak dibatasi memori server. */
async function* zip(snapshot: Snapshot, userName: string) {
  let ready: Uint8Array[] = [], failure: Error | null = null;
  const archive = new Zip((err, chunk) => { if (err) failure = err; else ready.push(chunk); });
  const flush = function* () {
    if (failure) throw failure;
    const chunks = ready;
    ready = [];
    yield* chunks;
  };
  const add = (name: string, data: Uint8Array) => {
    const entry = new ZipDeflate(name);
    archive.add(entry);
    entry.push(data, true);
  };
  add("BACA-DULU.txt", new TextEncoder().encode(README));
  add("data.json", new TextEncoder().encode(JSON.stringify({ version: BACKUP_VERSION, createdAt: new Date(), tables: snapshot.tables })));
  add("data-rt.xlsx", new Uint8Array(await excel(snapshot)));
  yield* flush();

  const failed: string[] = [];
  for (const { id, name } of snapshot.files) {
    const file = await db.fileAsset.findUnique({ where: { id }, select: { data: true, blobPath: true } });
    const body = file && (await openFile(file).catch(() => null));
    if (!body) { failed.push(name); continue; }
    const entry = new ZipPassThrough(backupPath({ id, name })); // foto dan PDF sudah padat
    archive.add(entry);
    const reader = new Response(body).body!.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      entry.push(part.value);
      yield* flush();
    }
    entry.push(new Uint8Array(), true);
    yield* flush();
  }
  if (failed.length) add("BERKAS-GAGAL.txt", new TextEncoder().encode(`File berikut tidak bisa diambil, jadi cadangan ini belum lengkap. Coba unduh lagi:\n${failed.join("\n")}\n`));
  archive.end();
  yield* flush();
  await logActivity(userName, failed.length ? `Cadangan belum lengkap, ${failed.length} file gagal diambil` : BACKUP_DONE);
}

export async function GET() {
  const user = await getUser();
  if (!user) return new Response("Tidak ditemukan", { status: 404 });
  const chunks = zip(await readAll(), user.name);
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await chunks.next();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (e) {
        console.error("Cadangan gagal", e);
        controller.error(e); // unduhan terputus, bukan ZIP yang diam-diam tidak lengkap
      }
    },
    async cancel() { await chunks.return(undefined); },
  });
  return new Response(body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="cadangan-rt-${toDateInput(new Date())}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
