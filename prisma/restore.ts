/* Memulihkan cadangan ke database yang masih kosong. Pakai: npm run restore -- cadangan-rt-2026-12-28.zip */
import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { put } from "@vercel/blob";
import { unzipSync } from "fflate";
import { PrismaClient } from "../src/generated/prisma/client";
import { BACKUP_TABLES, BACKUP_VERSION, backupPath } from "../src/lib/backup";
import { hashPassword } from "../src/lib/password";
import { pgConfig } from "../src/lib/pg";

const db = new PrismaClient({ adapter: new PrismaPg(pgConfig(process.env.DIRECT_URL || process.env.DATABASE_URL)) });
type Row = Record<string, unknown>;

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error("Tulis nama filenya. Contoh: npm run restore -- cadangan-rt-2026-12-28.zip");
  const zip = unzipSync(readFileSync(path));
  if (!zip["data.json"]) throw new Error("Ini bukan file cadangan portal RT.");
  const { version, tables } = JSON.parse(new TextDecoder().decode(zip["data.json"])) as { version: number; tables: Record<string, Row[]> };
  if (version !== BACKUP_VERSION) throw new Error(`Versi cadangan ${version} tidak dikenal.`);
  if ((await db.user.count()) || (await db.resident.count()) || (await db.fileAsset.count()))
    throw new Error("Database sudah berisi data. Pulihkan hanya ke database baru yang kosong, supaya data lama tidak tertimpa.");

  const missing = tables.FileAsset.filter((f) => !zip[backupPath(f as { id: string; name: string })]).map((f) => f.name);
  if (missing.length) console.warn(`Peringatan: ${missing.length} file tidak ada di cadangan: ${missing.join(", ")}`);

  const files: Row[] = [];
  for (const f of tables.FileAsset) {
    const data = zip[backupPath(f as { id: string; name: string })];
    if (!data) { files.push({ ...f, blobPath: null }); continue; }
    if (!process.env.BLOB_READ_WRITE_TOKEN) { files.push({ ...f, blobPath: null, data: Buffer.from(data) }); continue; }
    const blobPath = `berkas/${randomUUID()}`;
    await put(blobPath, Buffer.from(data), { access: "private", contentType: String(f.mime) });
    files.push({ ...f, blobPath });
  }
  const users: Row[] = [];
  for (const u of tables.User) users.push({ ...u, passwordHash: await hashPassword(randomBytes(24).toString("hex")), mustChange: true });

  await db.$transaction(
    async (tx) => {
      for (const name of BACKUP_TABLES) {
        const rows = name === "User" ? users : name === "FileAsset" ? files : tables[name] ?? [];
        const model = tx[(name[0].toLowerCase() + name.slice(1)) as "user"];
        // File satu per satu karena isinya bisa besar.
        const size = name === "FileAsset" ? 1 : 500;
        for (let i = 0; i < rows.length; i += size) await model.createMany({ data: rows.slice(i, i + size) as never });
        // Nomor berikutnya dilanjutkan dari data yang dipulihkan.
        if (rows.length && typeof rows[0].id === "number" && name !== "OpeningBalance")
          await tx.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${name}"', 'id'), (SELECT max(id) FROM "${name}"))`);
        console.log(`${name}: ${rows.length}`);
      }
    },
    { timeout: 600_000, maxWait: 10_000 },
  );
  console.log(`\nSelesai. Password tidak ikut dicadangkan. Buat password baru untuk masuk:\n${tables.User.filter((u) => u.active && u.role === "ADMIN_IT").map((u) => `  npm run reset-password -- ${u.username}`).join("\n")}`);
}

main().catch((e: Error) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
