/* Dijalankan Vercel sebelum build production: membuat tabel, lalu data contoh kalau database masih kosong. */
import { execSync } from "node:child_process";

function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Bukan production, database tidak disentuh.");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diisi di Vercel (Settings > Environment Variables, pilih Production).");
  if (/YOUR-PASSWORD/i.test(url)) throw new Error("Ganti [YOUR-PASSWORD] di DATABASE_URL dengan password database.");
  if (/@db\.[a-z0-9]+\.supabase\.co\b/.test(url)) throw new Error("Pakai alamat Transaction pooler (port 6543), bukan Direct connection.");
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
}

main();
