import "server-only";
import { cache } from "react";
import { BACKUP_DAYS, BACKUP_DONE } from "./backup";
import { db } from "./db";
import { DEFAULT_SETTINGS, EDUCATIONS, PHOTO_CATEGORY, type Settings } from "./constants";
import { ageOf, startOfToday } from "./format";

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.setting.findMany();
  return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
});

export const logoUrl = (s: Settings) => (s.logoId ? `/api/files/${s.logoId}` : "/logo.png");

const AGE_GROUPS = [
  { label: "0–5 tahun", max: 5 },
  { label: "6–12 tahun", max: 12 },
  { label: "13–17 tahun", max: 17 },
  { label: "18–25 tahun", max: 25 },
  { label: "26–40 tahun", max: 40 },
  { label: "41–59 tahun", max: 59 },
  { label: "60 tahun ke atas", max: Infinity },
];

/** Kelompok warga: domisili, merantau, pendatang. Urutan ini dipakai di semua tabel rekap. */
export const GROUPS = ["Domisili di Margorejo", "Merantau", "Warga Luar / Pendatang"];
const groupOf = (r: { newcomer: boolean; domiciled: boolean }) => (r.newcomer ? 2 : r.domiciled ? 0 : 1);
export type GroupRow = { label: string; counts: number[] };

/** Hanya angka gabungan, aman untuk halaman publik. */
export async function getPopulation() {
  const [households, residents] = await Promise.all([
    db.household.count(),
    db.resident.findMany({ where: { archivedAt: null }, select: { gender: true, birthDate: true, domiciled: true, newcomer: true, education: true } }),
  ]);
  const row = (label: string): GroupRow => ({ label, counts: [0, 0, 0] });
  const ages = AGE_GROUPS.map((g) => row(g.label));
  const noAge = row("Belum diisi");
  const schools = new Map<string, GroupRow>();
  const groups = [0, 0, 0];
  let male = 0;
  for (const r of residents) {
    const g = groupOf(r);
    groups[g]++;
    if (r.gender === "L") male++;
    const age = ageOf(r.birthDate);
    (age === null ? noAge : ages[AGE_GROUPS.findIndex((a) => age <= a.max)]).counts[g]++;
    const school = r.education ?? "Belum diisi";
    if (!schools.has(school)) schools.set(school, row(school));
    schools.get(school)!.counts[g]++;
  }
  const rank = (l: string) => (l === "Belum diisi" ? 999 : (EDUCATIONS.indexOf(l) + 100) % 100);
  const total = residents.length;
  return {
    households,
    total,
    male,
    female: total - male,
    domiciledPct: total ? Math.floor((residents.filter((r) => r.domiciled).length / total) * 100) : 0,
    groups,
    ages: noAge.counts.some(Boolean) ? [...ages, noAge] : ages,
    educations: [...schools.values()].sort((a, b) => rank(a.label) - rank(b.label) || a.label.localeCompare(b.label, "id")),
  };
}

export async function getBalance() {
  const [rows, opening, pending] = await Promise.all([
    db.transaction.groupBy({ by: ["type"], where: { status: "APPROVED" }, _sum: { amount: true } }),
    db.openingBalance.findUnique({ where: { id: 1 } }),
    db.transaction.count({ where: { status: "PENDING" } }),
  ]);
  const sum = (t: string) => rows.find((r) => r.type === t)?._sum.amount ?? 0;
  const income = sum("MASUK"), expense = sum("KELUAR");
  return { opening, income, expense, pending, balance: (opening?.amount ?? 0) + income - expense };
}

/** Kapan cadangan lengkap terakhir diunduh, dan apakah sudah waktunya lagi. */
export async function getLastBackup() {
  const last = await db.activityLog.findFirst({ where: { action: BACKUP_DONE }, orderBy: { id: "desc" }, select: { createdAt: true } });
  return { at: last?.createdAt ?? null, due: !last || last.createdAt < new Date(Date.now() - BACKUP_DAYS * 864e5) };
}

export const upcomingWhere = () => ({ status: "PUBLISHED" as const, OR: [{ startsAt: { gte: startOfToday() } }, { endsAt: { gte: new Date() } }] });

/** Foto kegiatan yang boleh dilihat umum. */
export const publicPhotos = { category: PHOTO_CATEGORY, isPublic: true, status: "PUBLISHED" as const };
