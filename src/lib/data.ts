import "server-only";
import { cache } from "react";
import { db } from "./db";
import { DEFAULT_SETTINGS, type Settings } from "./constants";
import { ageOf, startOfToday } from "./format";

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.setting.findMany();
  return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
});

export const logoUrl = (s: Settings) => (s.logoId ? `/api/files/${s.logoId}` : "/logo.png");

const AGE_GROUPS = [
  { label: "Balita (0–4)", max: 4 },
  { label: "Anak (5–12)", max: 12 },
  { label: "Remaja (13–17)", max: 17 },
  { label: "Dewasa (18–59)", max: 59 },
  { label: "Lansia (60+)", max: Infinity },
];

/** Hanya angka gabungan, aman untuk halaman publik. */
export async function getPopulation() {
  const [households, residents] = await Promise.all([
    db.household.count(),
    db.resident.findMany({ select: { gender: true, birthDate: true, domiciled: true } }),
  ]);
  const ages = AGE_GROUPS.map((g) => ({ label: g.label, value: 0 }));
  let male = 0;
  let domiciled = 0;
  for (const r of residents) {
    if (r.gender === "L") male++;
    if (r.domiciled) domiciled++;
    const age = ageOf(r.birthDate);
    ages[AGE_GROUPS.findIndex((g) => age <= g.max)].value++;
  }
  const total = residents.length;
  return {
    households,
    total,
    male,
    female: total - male,
    domiciledPct: total ? Math.floor((domiciled / total) * 100) : 0,
    ages,
  };
}

export async function getBalance() {
  const rows = await db.transaction.groupBy({ by: ["type"], where: { status: "APPROVED" }, _sum: { amount: true } });
  const sum = (t: string) => rows.find((r) => r.type === t)?._sum.amount ?? 0;
  return { income: sum("MASUK"), expense: sum("KELUAR"), balance: sum("MASUK") - sum("KELUAR") };
}

export const upcomingWhere = () => ({ status: "APPROVED" as const, startsAt: { gte: startOfToday() } });
