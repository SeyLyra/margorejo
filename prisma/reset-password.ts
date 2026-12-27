/* Darurat: kalau satu-satunya Admin IT lupa password. Pakai: npm run reset-password -- NIK (atau username lama) */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { pgConfig } from "../src/lib/pg";

const db = new PrismaClient({ adapter: new PrismaPg(pgConfig(process.env.DIRECT_URL || process.env.DATABASE_URL)) });

async function main() {
  const username = (process.argv[2] ?? "").toLowerCase();
  const user = await db.user.findUnique({ where: { username } });
  if (!user) throw new Error("Akun tidak ditemukan. Contoh: npm run reset-password -- NIK_ANDA");
  const password = randomBytes(6).toString("base64url");
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password), mustChange: true, active: true } });
  await db.session.deleteMany({ where: { userId: user.id } });
  console.log(`Password baru untuk ${user.name}: ${password}`);
}

main().catch((e: Error) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
