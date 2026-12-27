"use client";
import { useState } from "react";

type Datum = { label: string; value: number };
const COLORS = ["#0b6fe8", "#e8467f"];
const R = 40;
const C = 2 * Math.PI * R;

export function PopulationChart({ male, female, ages: groups }: { male: number; female: number; ages: { label: string; counts: number[] }[] }) {
  const [tab, setTab] = useState<"gender" | "age">("gender");
  const [hover, setHover] = useState<number | null>(null);
  const ages: Datum[] = groups.map((g) => ({ label: g.label, value: g.counts.reduce((a, b) => a + b, 0) }));
  const total = male + female;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const genders = [{ label: "Laki-laki", value: male }, { label: "Perempuan", value: female }];
  const maxAge = Math.max(1, ...ages.map((a) => a.value));
  const shown = hover === null ? { label: "Warga", value: total } : genders[hover];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Grafik Penduduk</h2>
        <div className="flex rounded-lg border border-line bg-[#eaf1fd] p-0.5 text-xs">
          {([["gender", "Jenis Kelamin"], ["age", "Kelompok Usia"]] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
              className={`rounded-md px-2.5 py-1.5 font-medium ${tab === key ? "bg-brand text-white" : ""}`}>{label}</button>
          ))}
        </div>
      </div>
      {tab === "gender" ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
          <svg viewBox="0 0 100 100" className="w-40" role="img" aria-label={`Laki-laki ${male} orang, perempuan ${female} orang`}>
            {genders.map((g, i) => {
              const len = total ? (g.value / total) * C : 0;
              const gap = male && female ? 1.2 : 0;
              return (
                <circle key={g.label} cx="50" cy="50" r={R} fill="none" stroke={COLORS[i]} strokeWidth={hover === i ? 19 : 17}
                  strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={i ? -(male / total) * C : 0}
                  transform="rotate(-90 50 50)" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} />
              );
            })}
            <text x="50" y="51" textAnchor="middle" className="fill-ink text-[15px] font-bold">{shown.value}</text>
            <text x="50" y="61" textAnchor="middle" className="fill-ink text-[8px]">{shown.label}</text>
          </svg>
          <ul className="grid gap-4 text-sm">
            {genders.map((g, i) => (
              <li key={g.label} className="flex gap-2.5" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                <span className="mt-1 size-3.5 rounded-full" style={{ background: COLORS[i] }} />
                <span><strong className="block">{g.label} ({pct(g.value)}%)</strong>{g.value} orang</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3.5 text-sm">
          {ages.map((a) => (
            <li key={a.label} title={`${a.label}: ${a.value} orang (${pct(a.value)}%)`} className="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-2">
              <span>{a.label}</span>
              <span className="h-4 rounded-r bg-[#0b6fe8]" style={{ width: `${(a.value / maxAge) * 100}%` }} />
              <strong className="text-right">{a.value}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
