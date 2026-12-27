/* Mengisi data CONTOH. Tidak berjalan kalau database sudah punya akun. */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { directUrl, pgConfig } from "../src/lib/pg";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient({
  adapter: new PrismaPg(pgConfig(directUrl())),
});
const wib = (date: string, time = "00:00") => new Date(`${date}T${time}:00+07:00`);

const MALE = "Agus Bambang Budi Cahyo Dedi Eko Fajar Gunawan Hadi Joko Kurnia Mulyono Nur Prasetyo Rudi Slamet Sutrisno Teguh Wahyu Yanto".split(" ");
const FEMALE = "Ani Dewi Endang Fitri Hartini Indah Kartini Lestari Mega Ningsih Puji Ratna Sari Siti Sri Suryani Tutik Wati Wulan Yuni".split(" ");
const LAST = "Santoso Wibowo Saputra Hidayat Nugroho Setiawan Susanto Purnomo Raharjo Utomo".split(" ");

function population() {
  const HOUSEHOLDS = 137, TOTAL = 424, MEN = 221;
  const extra = TOTAL - HOUSEHOLDS * 2;
  let menLeft = MEN - HOUSEHOLDS; // setiap KK contoh punya satu suami
  let n = 0;
  const person = (gender: "L" | "P", relation: string, year: number, last: string) => {
    n++;
    const first = gender === "L" ? MALE[(n * 7) % 20] : FEMALE[(n * 7) % 20];
    const mm = String((n % 12) + 1).padStart(2, "0"), dd = String((n % 28) + 1).padStart(2, "0");
    return {
      nik: `0000${String(n).padStart(12, "0")}`, // sengaja bukan NIK asli
      name: `${first} ${last}`, gender, relation, birthDate: wib(`${year}-${mm}-${dd}`),
      job: relation === "Anak" ? "Pelajar" : null,
    };
  };
  return Array.from({ length: HOUSEHOLDS }, (_, i) => {
    const last = LAST[(i * 3) % 10];
    const headYear = 1950 + ((i * 11) % 48);
    const members = [
      person("L", "Kepala Keluarga", headYear, last),
      person("P", "Istri", headYear + 2, last),
    ];
    const kids = Math.floor(extra / HOUSEHOLDS) + (i < extra % HOUSEHOLDS ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const male = menLeft > 0 && (i + k) % 9 < 6;
      if (male) menLeft--;
      members.push(person(male ? "L" : "P", "Anak", Math.min(2025, headYear + 26 + k * 3), last));
    }
    return { noKK: `0000${String(900000 + i).padStart(12, "0")}`, address: `Margorejo No. ${i + 1}, RT 004 / RW 005`, members, i };
  }).map((h, _, all) => {
    // Sisa laki-laki dibagikan ke anak terakhir supaya totalnya pas.
    for (const m of h.members) {
      if (menLeft > 0 && m.relation === "Anak" && m.gender === "P" && all.length) {
        m.gender = "L";
        m.name = `${MALE[h.i % 20]} ${m.name.split(" ")[1]}`;
        menLeft--;
      }
    }
    return h;
  });
}

async function main() {
  if (await db.user.count()) return console.log("Database sudah berisi akun, data contoh dilewati.");

  const username = (process.env.ADMIN_USERNAME || "ketua").toLowerCase();
  // Di Vercel, password acak akan tercatat di log build, jadi wajib diisi sendiri.
  if (process.env.VERCEL && !process.env.ADMIN_PASSWORD) throw new Error("Isi ADMIN_PASSWORD di Vercel (Settings > Environment Variables), lalu deploy lagi.");
  const password = process.env.ADMIN_PASSWORD || randomBytes(6).toString("base64url");
  if (password.length < 8) throw new Error("ADMIN_PASSWORD minimal 8 karakter.");

  const image = async (file: string) => {
    const data = readFileSync(join(__dirname, "seed-images", `${file}.jpg`));
    return (await db.fileAsset.create({ data: { name: `${file}.jpg`, mime: "image/jpeg", size: data.length, data } })).id;
  };
  for (const [file, title, isHero] of [
    ["gapura1", "Gapura Margorejo 1", true], ["gapura2", "Gapura Margorejo 2", true],
    ["gapura3", "Gapura Margorejo 3", true], ["balai", "Balai RT 004", true],
    ["kerjabakti", "Kerja Bakti Warga", false], ["masjid", "Masjid RT", false],
  ] as const) await db.document.create({ data: { title, isHero, category: "Foto Kegiatan", isPublic: true, status: "PUBLISHED", fileId: await image(file) } });

  await db.official.createMany({
    data: [
      { name: "Moh. Saifudin", position: "Ketua RT", order: 1 },
      { name: "(Isi nama)", position: "Sekretaris 1", order: 2 },
      { name: "(Isi nama)", position: "Bendahara 1", order: 3 },
    ],
  });

  const people = population();
  const households = await db.household.createManyAndReturn({ data: people.map(({ noKK, address }) => ({ noKK, address })) });
  const idByKK = new Map(households.map((h) => [h.noKK, h.id]));
  await db.resident.createMany({ data: people.flatMap((h) => h.members.map((m) => ({ ...m, householdId: idByKK.get(h.noKK)! }))) });

  const by = { createdBy: "Admin IT", status: "PUBLISHED" as const };
  const approved = { createdBy: "Admin IT", status: "APPROVED" as const };
  await db.transaction.createMany({
    data: [
      { date: wib("2026-12-01"), description: "Saldo Awal", type: "MASUK", amount: 4665000, ...approved },
      { date: wib("2026-12-15"), description: "Administrasi", type: "KELUAR", amount: 200000, category: "Administrasi", ...approved },
      { date: wib("2026-12-20"), description: "Kegiatan RT", type: "KELUAR", amount: 450000, category: "Kegiatan RT", ...approved },
      { date: wib("2026-12-25"), description: "Iuran Warga", type: "MASUK", amount: 1500000, category: "Iuran warga", ...approved },
    ],
  });
  await db.post.createMany({
    data: [
      { type: "PENGUMUMAN", title: "Jadwal Kerja Bakti Lingkungan", date: wib("2026-12-25"), content: "Dilaksanakan hari Senin, 28 Desember 2026 pukul 07.00 WIB.\n\nMohon warga membawa alat kebersihan masing-masing.", ...by },
      { type: "INFORMASI", title: "Pemberitahuan Pembayaran Iuran", date: wib("2026-12-22"), content: "Bagi warga yang belum membayar iuran bulan ini, silakan menghubungi bendahara RT.", ...by },
      { type: "KEGIATAN", title: "Rapat RT dan Sosialisasi Program", date: wib("2026-12-20"), content: "Hari Minggu, 27 Desember 2026 pukul 19.30 WIB di Balai RT 004. Mohon kehadiran bapak/ibu warga.", ...by },
    ],
  });
  for (const e of [
    { title: "Rapat RT dan Sosialisasi Program", startsAt: wib("2026-12-27", "19:30"), location: "Balai RT 004", description: "Rapat rutin dan sosialisasi program RT.", img: "balai" },
    { title: "Kerja Bakti Lingkungan", startsAt: wib("2026-12-28", "07:00"), location: "RT 004", description: "Bersih-bersih lingkungan bersama warga.", img: "kerjabakti" },
    { title: "Pengajian Rutin", startsAt: wib("2027-01-05", "19:00"), location: "Masjid RT", description: "Pengajian rutin bersama warga.", img: "masjid" },
  ]) {
    const { img, ...data } = e;
    await db.event.create({ data: { ...data, imageId: await image(img), ...by } });
  }

  // Akun dibuat terakhir: kalau proses terputus, seed tidak dianggap selesai.
  await db.user.create({ data: { name: "Admin IT", username, role: "ADMIN_IT", passwordHash: await hashPassword(password) } });
  console.log(`\nSelesai! Login admin di /login\n  Username: ${username}\n  Password: ${process.env.ADMIN_PASSWORD ? "(sesuai ADMIN_PASSWORD)" : password}\nCatat password ini, lalu ganti di menu Pengaturan.\n`);
}

main().finally(() => db.$disconnect());
