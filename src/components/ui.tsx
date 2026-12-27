import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { POST_LABEL, PUBLISH_LABEL, REQUEST_LABEL, STATUS_LABEL } from "@/lib/constants";
import { fmtDD, fmtMon, fmtYear } from "@/lib/format";

export function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`grid content-start gap-1 text-sm font-medium ${wide ? "col-span-full" : ""}`}>
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-soft">{hint}</span>}
    </label>
  );
}

const TONE = {
  blue: "bg-[#d9e6ff] text-[#0a3fae]",
  green: "bg-[#d5f3da] text-[#0c5f20]",
  orange: "bg-[#ffe7c4] text-[#8a4300]",
  red: "bg-[#ffe0e0] text-[#a01212]",
  gray: "bg-[#e7ebf2] text-[#3d4a63]",
};
const tones: Record<string, keyof typeof TONE> = {
  PENGUMUMAN: "blue", INFORMASI: "green", KEGIATAN: "orange",
  PENDING: "orange", APPROVED: "green", REJECTED: "red",
  DRAFT: "orange", PUBLISHED: "green", CANCELLED: "red", ARCHIVED: "gray",
  BARU: "blue", PERLU_PERBAIKAN: "orange", DIPROSES: "orange", SELESAI: "green", DITOLAK: "red",
};
const labels: Record<string, string> = { ...POST_LABEL, ...STATUS_LABEL, ...PUBLISH_LABEL, ...REQUEST_LABEL };
export const Badge = ({ value }: { value: string }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE[tones[value]]}`}>{labels[value]}</span>
);

export const SeeAll = ({ href, className = "text-brand" }: { href: string; className?: string }) => (
  <Link href={href} className={`inline-flex shrink-0 items-center gap-1 text-sm font-medium hover:underline ${className}`}>
    Lihat Semua <ArrowRightIcon size={14} />
  </Link>
);

export const DateBox = ({ date }: { date: Date }) => (
  <div className="grid w-14 shrink-0 content-center rounded-lg bg-[#eaf1fd] py-2 text-center leading-tight font-semibold">
    <span className="text-xl font-bold">{fmtDD(date)}</span>
    <span className="text-xs">{fmtMon(date)}</span>
    <span className="text-xs">{fmtYear(date)}</span>
  </div>
);

const STAT = {
  blue: ["bg-[#d8e9ff]", "text-[#0b57e0]"],
  green: ["bg-[#dcf6de]", "text-[#12852c]"],
  orange: ["bg-[#ffecc9]", "text-[#e87a00]"],
  purple: ["bg-[#ecdfff]", "text-[#7a1fd0]"],
} as const;
export function Stat({ tone, icon, value, label, stacked }: {
  tone: keyof typeof STAT; icon: React.ReactNode; value: string; label: string; stacked?: boolean;
}) {
  return (
    <div className={`flex items-center justify-center rounded-xl p-3 shadow-sm ${STAT[tone][0]} ${stacked ? "flex-col py-4 text-center" : "gap-3 sm:gap-5"}`}>
      <span className={STAT[tone][1]}>{icon}</span>
      <div className={stacked ? "" : "text-center"}>
        <div className="text-xl font-bold sm:text-2xl">{value}</div>
        <div className="text-xs sm:text-sm">{label}</div>
      </div>
    </div>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="px-4 py-8 text-center text-sm text-soft">{children}</p>
);

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Halaman" className="flex items-center justify-center gap-3 p-4 text-sm">
      {page > 1 && <Link className="btn-light" href={href(page - 1)}>Sebelumnya</Link>}
      <span>Halaman {page} dari {pages}</span>
      {page < pages && <Link className="btn-light" href={href(page + 1)}>Berikutnya</Link>}
    </nav>
  );
}

export const pageNo = (v: unknown) => Math.max(1, Math.floor(Number(v)) || 1);
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
