/* Menghapus warga dan KK contoh saja (nomor diawali 0000). Data asli tidak disentuh. */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { pgConfig } from "../src/lib/pg";

const db = new PrismaClient({
  adapter: new PrismaPg(pgConfig(process.env.DIRECT_URL || process.env.DATABASE_URL)),
});

async function main() {
  const residents = await db.resident.deleteMany({ where: { nik: { startsWith: "0000" } } });
  const households = await db.household.deleteMany({ where: { noKK: { startsWith: "0000" }, residents: { none: {} } } });
  console.log(`Terhapus: ${residents.count} warga contoh dan ${households.count} KK contoh.`);
}

main().finally(() => db.$disconnect());
